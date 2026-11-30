import argparse
import csv
import hashlib
import html
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import time
import unicodedata
from urllib.parse import quote, urlencode, urlsplit
from urllib.request import Request, urlopen

from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT / 'dist'
LIBRARY = ROOT.parent / '团队论文库'
BOOK = LIBRARY / '团队论文库.xlsx'
CATALOG = ROOT / 'content' / 'verified-publications.json'
FIELDS = ['状态','论文ID','题名','英文题名','年份','作者','期刊或会议','DOI','核验链接','核验成员ID','署名单位证据','冶金主题证据','人工分类','建议分类','检索线索','备注']
FACULTY_FIELDS = ['成员ID','姓名','英文署名与变体','官方身份来源']
RULES = {
    'converter': r'转炉|basic oxygen furnace|\b(?:bof|k.obm|converter)\b',
    'eaf': r'电弧炉|电炉炼钢|electric arc furnace|\beaf\b',
    'process': r'能效|检测|预测|控制|光谱|烟气分析|energy efficiency|monitoring|spectroscop|prediction|process control|off.gas analysis|cost control',
    'carbon': r'二氧化碳|碳捕集|碳排放|低碳|脱碳|co2|carbon dioxide|carbon capture|carbon emission|decarboni[sz]',
    'resources': r'铝灰|赤泥|固废|钢渣|资源化|alumin(?:um|ium) dross|red mud|solid waste|steel slag|pickling sludge',
    'jets': r'喷枪|氧枪|喷吹|射流|底吹|复吹|炉外精炼|oxygen lance|coherent jet|bottom.blow|\binjection\b|ladle refining|\brh refining\b',
}
USTB = re.compile(r'北京科技大学(?!天津学院)|university of science (?:and|&) technology[, ]+beijing', re.I)
USTB_TIANJIN = re.compile(r'tianjin college.{0,16}university of science (?:and|&) technology[, ]+beijing', re.I)


def string(value):
    return str(value or '').strip()


def normalized(value):
    return unicodedata.normalize('NFKC', string(value)).casefold()


def key(value):
    return ''.join(char for char in normalized(value) if char.isalnum())


def doi(value):
    match = re.fullmatch(r'(?:https?://(?:dx\.)?doi\.org/|doi:\s*)?(10\.\d{4,9}/\S+)', normalized(value))
    return match[1] if match else ''


def split(value):
    return [part.strip() for part in re.split(r'[;；,，\n]+', string(value)) if part.strip()]


def has_ustb(value):
    return bool(USTB.search(USTB_TIANJIN.sub('',value)))


def http_url(value):
    try:
        url = urlsplit(value)
        return url.scheme in ('http', 'https') and bool(url.hostname) and not url.username and not url.password
    except ValueError:
        return False


def rows(sheet, fields):
    header = [cell.value for cell in sheet[1]][:len(fields)]
    if header != fields:
        raise ValueError(f'{sheet.title}的列名或列顺序已改变')
    for cells in sheet.iter_rows(min_row=2, max_col=len(fields)):
        if any(cell.data_type == 'f' for cell in cells):
            raise ValueError(f'{sheet.title}第 {cells[0].row} 行含公式，请使用文本或数值')
        if any(cell.value is not None for cell in cells):
            yield cells[0].row, dict(zip(fields, (string(cell.value) for cell in cells)))


def memberships(faculty):
    return {row['成员ID']: row for _, row in rows(faculty, FACULTY_FIELDS)}


def set_text(sheet, index, name, value):
    cell = sheet.cell(index, FIELDS.index(name) + 1)
    cell.value = value or None
    if isinstance(value, str) and value:
        cell.data_type = 's'


def suggestions(record):
    search = normalized(' '.join(record[field] for field in ('题名','英文题名','冶金主题证据')))
    return ';'.join(topic for topic, pattern in RULES.items() if re.search(pattern, search))


def update_workbook(book, incoming):
    original = book.stat().st_mtime_ns
    workbook = load_workbook(book)
    sheet = workbook['论文库']
    seen_dois, seen_titles = set(), set()
    by_doi, by_title = {}, {}
    for index, row in rows(sheet, FIELDS):
        if doi(row['DOI']):
            seen_dois.add(doi(row['DOI']))
            by_doi[doi(row['DOI'])] = (index,row)
        for field in ('题名','英文题名'):
            if row[field]:
                seen_titles.add(key(row[field]))
                by_title[key(row[field])] = (index,row)
    added = enriched = 0
    for record in incoming:
        for field in FIELDS:
            record.setdefault(field, '')
        title_key = key(record['题名'])
        identifier = doi(record['DOI'])
        existing = by_doi.get(identifier) or by_title.get(title_key)
        if existing:
            index,row = existing
            if record['检索线索']:
                clues = list(dict.fromkeys(part for text in (row['检索线索'], record['检索线索'])
                                           for part in text.split(' | ') if part))
                merged = ' | '.join(clues)
                if merged != row['检索线索']:
                    set_text(sheet,index,'检索线索',merged)
                    row['检索线索'] = merged
                    enriched += 1
            if row['状态'] in ('','待核验'):
                for name in ('DOI','年份','作者','期刊或会议','检索线索'):
                    if not row[name] and record[name]:
                        set_text(sheet,index,name,record[name])
                        row[name] = record[name]
                        enriched += 1
                if identifier and doi(row['DOI']) == identifier:
                    by_doi[identifier] = (index,row)
                    seen_dois.add(identifier)
        if not title_key or (identifier and identifier in seen_dois) or title_key in seen_titles:
            continue
        index = sheet.max_row + 1
        for name in FIELDS:
            set_text(sheet,index,name,record[name])
        seen_titles.add(title_key)
        by_title[title_key] = (index,record)
        if identifier:
            seen_dois.add(identifier)
            by_doi[identifier] = (index,record)
        added += 1
    classified = status_added = 0
    for index, row in rows(sheet, FIELDS):
        if not (row['题名'] or row['DOI']):
            continue
        if not row['状态']:
            set_text(sheet,index,'状态','待核验')
            status_added += 1
        tag = suggestions(row)
        if tag != row['建议分类']:
            set_text(sheet,index,'建议分类',tag)
            classified += 1
    required_ref = f'A1:{get_column_letter(len(FIELDS))}{sheet.max_row}'
    changed = added or enriched or classified or status_added or sheet.freeze_panes != 'C2' or any(table.ref != required_ref for table in sheet.tables.values())
    if not changed:
        print('Excel 已是最新状态。')
        return
    sheet.auto_filter.ref = None if sheet.tables else required_ref
    sheet.freeze_panes = 'C2'
    for table in sheet.tables.values():
        table.ref = required_ref
        if table.autoFilter:
            table.autoFilter.ref = table.ref
    temp = book.with_name(f'.{book.stem}.{os.getpid()}.xlsx')
    try:
        workbook.save(temp)
        if book.stat().st_mtime_ns != original:
            raise ValueError('Excel 在处理期间有新改动，已保留当前文件。请重试。')
        shutil.copyfile(book,book.with_name(f'{book.stem}.上次保存.bak'))
        temp.replace(book)
    finally:
        temp.unlink(missing_ok=True)
    print(f'写入候选 {added} 条，刷新分类 {classified} 条。')


def crossref(path, params):
    endpoint = f'https://api.crossref.org/works{path}' + ('?' + urlencode(params) if params else '')
    with urlopen(Request(endpoint,headers={'User-Agent':'USTB-Paper-Catalog/1.0'}),timeout=20) as response:
        return json.load(response)['message']


def crossref_candidate(item, faculty):
    title = html.unescape(re.sub(r'<[^>]+>', '', next(iter(item.get('title') or []),'')))
    author_rows = item.get('author') or []
    authors = [' '.join(filter(None,[a.get('given'),a.get('family')])) or a.get('name','') for a in author_rows]
    hints = []
    for person_id, row in faculty.items():
        aliases = {key(alias) for alias in [row['姓名'], *split(row['英文署名与变体'])]}
        for name, author in zip(authors, author_rows):
            if name and key(name) in aliases:
                units = [f.get('name','') for f in author.get('affiliation',[]) if f.get('name')]
                hints.append(f'{person_id} / {name} / ' + ('; '.join(units) or 'Crossref 未提供作者单位'))
    year = (item.get('published') or {}).get('date-parts', [[None]])[0][0]
    identifier = doi(item.get('DOI'))
    return {'状态':'待核验','题名':title,'年份':year,'作者':'; '.join(authors),'期刊或会议':next(iter(item.get('container-title') or []),''),'DOI':identifier,
            '检索线索':' | '.join(hints),'备注':f'Crossref 候选，逐人核对出版者页面。https://doi.org/{identifier}'}


def collect(args):
    workbook = load_workbook(args.excel,read_only=True)
    try:
        faculty = memberships(workbook['教师名录'])
    finally:
        workbook.close()
    incoming = []
    for source in args.csv:
        with source.open(encoding='utf-8-sig',newline='') as stream:
            reader = csv.DictReader(stream)
            if not reader.fieldnames or '题名' not in reader.fieldnames:
                raise ValueError(f'{source.name} 必须包含「题名」列')
            for row in reader:
                item = {name:row.get(name,'') for name in ('题名','英文题名','年份','作者','期刊或会议','DOI','检索线索','备注')}
                incoming.append({**item,'状态':'待核验'})
    for value in args.doi:
        identifier = doi(value)
        if not identifier:
            raise ValueError(f'无法识别 DOI {value}')
        incoming.append(crossref_candidate(crossref('/'+quote(identifier,safe='/'),{}),faculty))
    for person_id in (list(faculty) if 'all' in args.author else args.author):
        row = faculty[person_id]
        for alias in split(row['英文署名与变体']) or [row['姓名']]:
            result = crossref('',{'query.author':alias,'rows':args.limit,'filter':'type:journal-article'})
            for item in result['items']:
                candidate = crossref_candidate(item,faculty)
                if any(part.startswith(person_id+' / ') for part in candidate['检索线索'].split(' | ')):
                    incoming.append(candidate)
    update_workbook(args.excel,incoming)


def publication_rows(workbook, baseline):
    faculty = memberships(workbook['教师名录'])
    allowed_topics = {row['id'] for row in baseline['publicationCategories']}
    people = {person['id']: person for section in ('faculty','students','alumni','staff') for person in baseline[section]}
    existing = {record['id']:record for record in baseline['publications']}
    ids, dois, titles, results = set(), set(), set(), []
    for index, row in rows(workbook['论文库'], FIELDS):
        if row['状态'] not in ('','待核验','通过','用户确认','排除'):
            raise ValueError(f'论文库第 {index} 行状态无效')
        if row['状态'] not in ('通过','用户确认'):
            continue
        user_confirmed = row['状态'] == '用户确认'
        members = list(dict.fromkeys(split(row['核验成员ID'])))
        named = {key(re.sub(r'\s*\([^)]*\)\s*$', '', name)) for name in split(row['作者'])}
        matched_names = {}
        for member, person in people.items():
            if person.get('demo'):
                continue
            aliases = [*person['name'].values(), *split(faculty.get(member,{}).get('英文署名与变体',''))]
            for alias in {key(alias) for alias in aliases if alias} & named:
                matched_names.setdefault(alias, []).append(member)
        matches = {member for group in matched_names.values() for member in group}
        units = (part.partition('=') for part in re.split(r'[;；\n]+',row['署名单位证据']))
        verified_units = {member.strip() for member, _, affiliation in units if has_ustb(affiliation)}
        url = row['核验链接']
        valid = (row['题名'] and row['作者'] and row['期刊或会议'] and re.fullmatch(r'(?:18|19|20)\d\d',row['年份'])
                 and members and set(members) <= verified_units and set(members) <= matches and set(members) & faculty.keys()
                 and row['冶金主题证据'] and http_url(row['核验链接']))
        if user_confirmed:
            valid = (row['题名'] and row['作者'] and row['期刊或会议']
                     and re.fullmatch(r'(?:18|19|20)\d\d', row['年份'])
                     and (not url or http_url(url)) and set(members) <= people.keys())
            if not members:
                members = list(dict.fromkeys(group[0] for group in matched_names.values() if len(group) == 1))
        if not valid:
            raise ValueError(f'论文库第 {index} 行缺少核验条件。请核对题名、年份、作者、期刊、核验链接、成员ID、逐人单位和冶金主题。')
        identifier = doi(row['DOI'])
        if row['DOI'] and not identifier:
            raise ValueError(f'论文库第 {index} 行 DOI 无效')
        title_keys = {key(row[field]) for field in ('题名','英文题名') if row[field]}
        paper_id = row['论文ID'] or 'paper-xlsx-'+hashlib.sha256((identifier or key(row['题名'])).encode()).hexdigest()[:16]
        if paper_id in ids or (identifier and identifier in dois) or title_keys & titles or not re.fullmatch(r'[a-zA-Z0-9_-]+',paper_id):
            raise ValueError(f'论文库第 {index} 行有重复论文或无效 ID')
        topics = split(row['人工分类'] or suggestions(row))
        if set(topics) - allowed_topics:
            raise ValueError(f'论文库第 {index} 行分类无效，请使用方向代码')
        ids.add(paper_id); titles.update(title_keys)
        if identifier:
            dois.add(identifier)
        previous = existing.get(paper_id,{})
        if not url and identifier:
            url = 'https://doi.org/' + quote(identifier, safe='/;():-._')
        year = int(row['年份'])
        results.append(dict(id=paper_id, year=year, title={'zh':row['题名'],'en':row['英文题名'] or row['题名']},
            authors=row['作者'], journal=row['期刊或会议'], doi=identifier, categories=list(dict.fromkeys(topics)), personIds=members,
            citation=f"{row['作者']}. {row['题名']}. {row['期刊或会议']}, {year}." + (f' DOI: {identifier}' if identifier else ''),
            featured=previous.get('featured',False), cover=previous.get('cover',''), url=url,
            abstract={'zh':'','en':''}, _order=index))
        if user_confirmed:
            results[-1]['userConfirmed'] = True
    return results


def build(args):
    baseline = json.loads((args.site/'cms-data.json').read_text(encoding='utf-8-sig'))
    workbook = load_workbook(args.excel,read_only=True)
    try:
        publications = publication_rows(workbook,baseline)
        patents = []
        patent_fields = ['状态','专利号','题名','日期','年份','原始著录','成员ID','发明人ID','主题代码','来源']
        for index, row in rows(workbook['专利库'], patent_fields):
            if row['状态'] not in ('','待核验','排除','已收录'):
                raise ValueError(f'专利库第 {index} 行状态无效')
            if row['状态'] != '已收录':
                continue
            number, title = row['专利号'], row['题名']
            if not re.fullmatch(r'[a-zA-Z0-9.-]+', number) or not title or any(p['number'] == number for p in patents):
                raise ValueError(f'专利库第 {index} 行专利号或题名无效，或专利号重复')
            entry = row['原始著录'] or title
            patents.append(dict(number=number, title=title, date=row['日期'], year=row['年份'], entry={'zh':entry,'en':entry},
                                personIds=split(row['成员ID']), inventorIds=split(row['发明人ID']), categories=split(row['主题代码'])))
    finally:
        workbook.close()
    if not publications and not args.allow_empty:
        raise ValueError('没有通过核验的论文，官网数据未写入。')
    target = args.catalog
    temp = target.with_name(f'.{target.name}.{os.getpid()}.tmp')
    patent_target = target.with_name('archived-patents.json')
    patent_temp = patent_target.with_name(f'.{patent_target.name}.{os.getpid()}.tmp')
    try:
        temp.write_text(json.dumps(publications,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        patent_temp.write_text(json.dumps(patents,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        if target.resolve() == CATALOG.resolve():
            env = {**os.environ, 'SITE_PUBLICATIONS_FILE': str(temp.resolve()), 'SITE_PATENTS_FILE': str(patent_temp.resolve())}
            subprocess.run(['node', 'build-pages.cjs'], cwd=ROOT, env=env, check=True)
        temp.replace(target)
        patent_temp.replace(patent_target)
        if target.resolve() == CATALOG.resolve():
            LIBRARY.mkdir(exist_ok=True)
            snapshot = LIBRARY / '已发布论文.json'
            staging = snapshot.with_suffix('.tmp')
            shutil.copyfile(target, staging)
            staging.replace(snapshot)
            if ROOT.name == 'zhu-rong-team-site':
                subprocess.run(['node', 'export-github.cjs'], cwd=ROOT, check=True)
    finally:
        temp.unlink(missing_ok=True)
        patent_temp.unlink(missing_ok=True)
    print(f'官网数据已生成，共 {len(publications)} 篇收录论文。')


def refresh(args):
    if args.once:
        update_workbook(args.excel,[])
        return build(args)
    print('正在监听 Excel 保存。关闭 Excel 后自动更新官网预览。按 Ctrl+C 停止。',flush=True)
    processed = None
    while True:
        try:
            signature = args.excel.stat().st_mtime_ns
            lock = args.excel.with_name('~$'+args.excel.name)
            if signature != processed and not lock.exists():
                try:
                    update_workbook(args.excel,[])
                    build(args)
                except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
                    print(f'刷新未完成：{error}',flush=True)
                    if isinstance(error,PermissionError):
                        time.sleep(2)
                        continue
                processed = args.excel.stat().st_mtime_ns
            time.sleep(2)
        except KeyboardInterrupt:
            return


def main():
    parser = argparse.ArgumentParser(description='团队论文库 Excel 管理与官网生成')
    parser.add_argument('--excel',type=Path,default=BOOK)
    sub = parser.add_subparsers(dest='command',required=True)
    gather = sub.add_parser('collect')
    gather.add_argument('--doi',action='append',default=[])
    gather.add_argument('--author',action='append',default=[],help='成员 ID 或 all')
    gather.add_argument('--csv',type=Path,action='append',default=[])
    gather.add_argument('--limit',type=int,choices=range(1,1001),default=50,metavar='1–1000')
    site = sub.add_parser('build')
    site.add_argument('--site',type=Path,default=SITE)
    site.add_argument('--catalog',type=Path,default=CATALOG)
    site.add_argument('--allow-empty',action='store_true')
    workflow = sub.add_parser('refresh')
    workflow.add_argument('--once',action='store_true')
    workflow.add_argument('--site',type=Path,default=SITE)
    workflow.add_argument('--catalog',type=Path,default=CATALOG)
    workflow.add_argument('--allow-empty',action='store_true')
    args = parser.parse_args()
    try:
        {'collect':collect,'build':build,'refresh':refresh}[args.command](args)
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        parser.exit(1,f'操作失败：{error}\n')


if __name__ == '__main__':
    main()
