import argparse
import json
import os
import posixpath
import re
import tempfile
from copy import copy
from pathlib import Path
from xml.dom import minidom
from zipfile import ZipFile

SPREADSHEET = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
PACKAGE = 'http://schemas.openxmlformats.org/package/2006/relationships'
WORKBOOK = Path(__file__).resolve().parents[1] / 'content' / 'people' / '人员管理.xlsx'
SECTION_KEYS = {'bio','experience','records'}


def parse_draft(path):
    if path.suffix.lower() != '.json' or path.stat().st_size > 40000:
        raise ValueError('请选择下载的主页草稿 JSON 文件。')
    draft = json.loads(path.read_text(encoding='utf-8-sig'))
    if not isinstance(draft, dict) or set(draft) - {'version','personId','layout','sections','bio'} or type(draft.get('version')) is not int or draft['version'] != 1:
        raise ValueError('草稿格式或版本无效。')
    person = draft.get('personId')
    if not isinstance(person,str) or not re.fullmatch(r'[a-z][a-z0-9-]{0,63}',person) or person.startswith('demo-'):
        raise ValueError('人员编号无效。')
    if draft.get('layout') not in ('sidebar','stacked'):
        raise ValueError('版式须为 sidebar 或 stacked。')
    sections = draft.get('sections')
    if not isinstance(sections,list) or len(sections) != 3 or any(not isinstance(key,str) for key in sections) or set(sections) != SECTION_KEYS:
        raise ValueError('三个栏目均须出现一次。')
    updates = {'主页布局':draft['layout'],'主页栏目顺序':';'.join(sections)}
    if 'bio' in draft:
        bio = draft['bio']
        if not isinstance(bio,dict) or set(bio) != {'zh','en'}:
            raise ValueError('简介须包含中英文字段。')
        def clean(value):
            if not isinstance(value,str) or len(value)>1500 or any(ord(c)<32 and c not in '\r\n\t' for c in value):
                raise ValueError('简介格式无效，长度最多 1500 个字符。')
            return value.replace('\r\n','\n').replace('\r','\n').strip()
        zh,en = clean(bio['zh']),clean(bio['en'])
        if not zh and en:
            raise ValueError('填写英文介绍时也请填写中文。')
        updates.update({'简介中文':zh,'简介英文':en})
    return person,updates


def elements(node, name, namespace=SPREADSHEET):
    return node.getElementsByTagNameNS(namespace,name)


def content(node):
    return ''.join(c.data for c in node.childNodes if c.nodeType in (c.TEXT_NODE,c.CDATA_SECTION_NODE))


def apply_draft(workbook, person, updates, apply):
    before = workbook.stat()
    temp = None
    try:
        with ZipFile(workbook) as source:
            def parse(name):
                return minidom.parseString(source.read(name))
            target_sheet = next(sheet for sheet in elements(parse('xl/workbook.xml'),'sheet') if sheet.getAttribute('name')=='人员')
            attrs = elements(parse('xl/_rels/workbook.xml.rels'),'Relationship',PACKAGE)
            raw = next(rel.getAttribute('Target') for rel in attrs if rel.getAttribute('Id')==target_sheet.getAttributeNS(OFFICE,'id'))
            sheet_path = raw.lstrip('/') if raw.startswith('/') else posixpath.normpath('xl/'+raw)
            shared = []
            if 'xl/sharedStrings.xml' in source.namelist():
                shared = [''.join(content(t) for t in elements(si,'t')) for si in elements(parse('xl/sharedStrings.xml'),'si')]
            sheet = parse(sheet_path)
            rows = elements(sheet,'row')
            def value(cell):
                if cell is None:
                    return ''
                if cell.getAttribute('t')=='inlineStr':
                    return ''.join(content(t) for t in elements(cell,'t'))
                nodes = elements(cell,'v')
                raw = content(nodes[0]) if nodes else ''
                return shared[int(raw)] if raw and cell.getAttribute('t')=='s' else raw
            def cells(row):
                return {re.sub(r'[0-9]+$','',cell.getAttribute('r')):cell for cell in elements(row,'c')}
            header = next(row for row in rows if row.getAttribute('r')=='3')
            columns = {value(cell):col for col,cell in cells(header).items()}
            if set(updates)-columns.keys():
                raise ValueError('人员表缺少主页字段，请使用新版人员管理表。')
            matches = [row for row in rows if value(cells(row).get('A'))==person]
            if len(matches)!=1:
                raise ValueError('人员表中找不到唯一对应成员。')
            row = matches[0]
            row_cells = cells(row)
            print(f"成员：{value(row_cells.get(columns['姓名中文']))}（{person}）")
            if value(row_cells.get(columns['状态']))!='发布':
                raise ValueError('此成员当前未发布，请先检查人员表的状态。')
            print('拟更新字段：'+ '、'.join(updates))
            if not apply:
                return

            def new_element(tag):
                prefix = row.prefix
                return sheet.createElementNS(SPREADSHEET, f'{prefix}:{tag}' if prefix else tag)
            def col_number(col):
                number = 0
                for letter in col:
                    number=number*26+ord(letter)-64
                return number
            for key,new_text in updates.items():
                col = columns[key]
                cell = row_cells.get(col)
                if cell is None:
                    cell = new_element('c')
                    cell.setAttribute('r',col+row.getAttribute('r'))
                    following = next((c for column,c in row_cells.items() if col_number(column)>col_number(col)),None)
                    row.insertBefore(cell,following)
                    row_cells = cells(row)
                for child in list(cell.childNodes):
                    cell.removeChild(child)
                cell.setAttribute('t','inlineStr')
                inline = new_element('is')
                plain = new_element('t')
                plain.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve')
                plain.appendChild(sheet.createTextNode(new_text))
                inline.appendChild(plain)
                cell.appendChild(inline)
            with tempfile.NamedTemporaryFile(dir=workbook.parent,suffix='.tmp',delete=False) as f:
                temp=Path(f.name)
            with ZipFile(temp,'w') as out:
                for info in source.infolist():
                    raw = sheet.toxml(encoding='UTF-8') if info.filename==sheet_path else source.read(info.filename)
                    out.writestr(copy(info),raw)
        current = workbook.stat()
        if (before.st_mtime_ns,before.st_size)!=(current.st_mtime_ns,current.st_size):
            raise ValueError('人员表导入期间发生改动，请关闭 Excel 后重新导入。')
        os.replace(temp,workbook)
        print('已写入人员管理表。')
    finally:
        if temp is not None:
            temp.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description='审核并导入个人主页草稿。默认只预检。')
    parser.add_argument('draft',type=Path)
    parser.add_argument('--person',help='管理员确认的人员编号')
    parser.add_argument('--apply',action='store_true')
    parser.add_argument('--workbook',type=Path,default=WORKBOOK)
    args = parser.parse_args()
    try:
        person,updates = parse_draft(args.draft)
        if args.apply and not args.person:
            args.person = input(f'草稿中的编号为 {person}。请核对发件人后输入确认编号：').strip()
        if (args.person is not None and args.person != person) or (args.apply and args.person != person):
            raise ValueError('确认编号与草稿中的人员编号不一致。')
        apply_draft(args.workbook,person,updates,args.apply)
    except (ValueError,OSError,KeyError,EOFError,StopIteration) as error:
        parser.exit(1, f'导入失败：{error}\n')


if __name__ == '__main__':
    main()
