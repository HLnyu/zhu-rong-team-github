"""Collect exact-name student/faculty coauthorship candidates for review."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import csv
import hashlib
import json
from pathlib import Path
import re
import time

import papers


def aliases(person):
    english = person['name']['en'].strip()
    parts = english.split()
    return list(dict.fromkeys([person['name']['zh'], english,
                              ' '.join(parts[-1:] + parts[:-1]) if parts else '']))


def within_period(person, year):
    start = str(person.get('teamEntry') or person.get('entryYear') or '')[:4]
    end = str(person.get('teamExit') or person.get('graduationYear') or '')[:4]
    if not year or not start.isdigit():
        return '在组时间待核验'
    if year < int(start) or (end.isdigit() and year > int(end)):
        return '发表年份超出已登记在组时间，需核对研究完成时间及后续合作'
    return '发表年份在已登记在组时间范围内'


def candidates(person, items, faculty):
    registry = {person['id']: {'姓名': person['name']['zh'], '英文署名与变体': ';'.join(aliases(person))}, **faculty}
    results = []
    for item in items:
        candidate = papers.crossref_candidate(item, registry)
        matches = {part.split(' / ', 1)[0] for part in candidate['检索线索'].split(' | ') if part}
        if person['id'] not in matches or not (matches & faculty.keys()):
            continue
        year = candidate['年份']
        candidate['检索线索'] += ' | ' + within_period(person, year)
        candidate['备注'] += '；成员及导师单位、研究主题、身份和在组期间需逐条核验。'
        results.append(candidate)
    return results


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--limit', type=int, default=200, choices=range(1,1001))
    parser.add_argument('--member', action='append', default=[])
    parser.add_argument('--retry-failed', action='store_true')
    parser.add_argument('--mentor-sweep', action='store_true', help='补查八位导师的论文并反向匹配成员')
    parser.add_argument('--workers', type=int, choices=(1,2,3), default=1)
    args = parser.parse_args()
    baseline = json.loads((papers.SITE/'cms-data.json').read_text(encoding='utf-8'))
    members = [person for group in ('students','alumni') for person in baseline[group] if not person.get('demo')]
    if args.member:
        members = [person for person in members if person['id'] in args.member]
    workbook = papers.load_workbook(papers.BOOK, read_only=True)
    try:
        faculty = papers.memberships(workbook['教师名录'])
    finally:
        workbook.close()
    cache = papers.LIBRARY/'检索缓存'
    cache.mkdir(exist_ok=True)

    def find(person):
        name = person['name']['en'] or person['name']['zh']
        queries = [name, person['name']['zh']]
        items, errors, sources = [], [], []
        for query in dict.fromkeys(queries):
            signature = hashlib.sha256(f'{query}|{args.limit}|v1'.encode()).hexdigest()[:20]
            target = cache/f'{person["id"]}-{signature}.json'
            if target.exists():
                payload = json.loads(target.read_text(encoding='utf-8'))
                if not payload.get('error') or not args.retry_failed:
                    items.extend(payload.get('items',[]))
                    if payload.get('error'):
                        errors.append(payload['error'])
                    sources.append(query)
                    continue
            try:
                result = papers.crossref('', {'query.author': query, 'query.bibliographic':'metallurgy steel Beijing', 'rows':args.limit})
                payload = {'query': query, 'total':result.get('total-results'), 'items':result['items']}
                items.extend(payload['items'])
            except (OSError, ValueError) as error:
                payload = {'query':query, 'error':str(error), 'items':[]}
                errors.append(str(error))
            target.write_text(json.dumps(payload,ensure_ascii=False),encoding='utf-8')
            sources.append(query)
            time.sleep(2)
        incoming = candidates(person,items,faculty)
        unique = {row['DOI'] or papers.key(row['题名']):row for row in incoming}
        report = {'成员ID':person['id'],'姓名':person['name']['zh'],'分组':person['group'],
                  '检索署名':'; '.join(sources),'扫描条目数':len(items),'共同署名候选数':len(unique),
                  '状态':'部分失败' if errors else '已完成本轮检索', '说明':' | '.join(errors) or '按署名检索前若干条；零候选及本轮完成均不代表无论文或完整收录'}
        if sum(other['name']['zh'] == person['name']['zh'] for other in members) > 1:
            report['说明'] += '；名录含同名成员，需按培养层次、单位及原文确认具体身份'
        print(f'{person["id"]} {person["name"]["zh"]}: {len(unique)} 候选；{report["状态"]}', flush=True)
        return report,list(unique.values())

    reports, incoming, mentor_matches = [], [], {}
    if args.mentor_sweep:
        mentor_items = []
        for person_id, row in faculty.items():
            target = cache/f'mentor-{person_id}-{args.limit}.json'
            if target.exists():
                payload = json.loads(target.read_text(encoding='utf-8'))
            else:
                try:
                    result = papers.crossref('', {'query.author':papers.split(row['英文署名与变体'])[0], 'rows':args.limit})
                    payload = {'items':result['items']}
                except (OSError, ValueError) as error:
                    payload = {'error':str(error),'items':[]}
                target.write_text(json.dumps(payload,ensure_ascii=False),encoding='utf-8')
            print(f'导师反向检索 {person_id}: {len(payload.get("items",[]))} 条 ' + payload.get('error',''),flush=True)
            mentor_items.extend(payload.get('items',[]))
            time.sleep(2)
        for person in members:
            mentor_matches[person['id']] = candidates(person,mentor_items,faculty)
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        for report, records in pool.map(find,members):
            records += mentor_matches.get(report['成员ID'],[])
            report['共同署名候选数'] = len({record['DOI'] or papers.key(record['题名']) for record in records})
            reports.append(report)
            incoming.extend(records)
    papers.update_workbook(papers.BOOK,incoming)
    progress = papers.LIBRARY/'学生毕业生检索进度.csv'
    if args.member and progress.exists():
        with progress.open(encoding='utf-8-sig',newline='') as stream:
            previous = {row['成员ID']:row for row in csv.DictReader(stream)}
        previous.update({row['成员ID']:row for row in reports})
        reports = list(previous.values())
    with progress.open('w',encoding='utf-8-sig',newline='') as stream:
        writer=csv.DictWriter(stream,fieldnames=list(reports[0]) if reports else ['成员ID'])
        writer.writeheader()
        writer.writerows(reports)
    print(f'本次处理 {len(members)} 人，进度表累计 {len(reports)} 人；产生 {len(incoming)} 条成员相关候选（跨成员按 DOI 去重后写入 Excel）。',flush=True)


if __name__ == '__main__':
    main()
