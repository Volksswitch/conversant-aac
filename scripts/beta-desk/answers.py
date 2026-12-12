"""What Ken marks and writes on the Beta at a Glance page, and Claude's replies.

    python scripts/beta-desk/answers.py                       what Claude has not dealt with yet
    python scripts/beta-desk/answers.py reply N7 "text"       answer Ken; also marks his notes read
    python scripts/beta-desk/answers.py read N7               mark his notes on N7 read, no reply
    python scripts/beta-desk/answers.py clear N7              take off his "done" mark, once the record says so
    python scripts/beta-desk/answers.py ids                   give every new row in the record an ID
    python scripts/beta-desk/answers.py discussed K1          take the discussed thoughts off the page

Ken can edit or delete any note of his on the page. An edited note Claude had read shows
as EDITED (with what it used to say), and a deleted one as DELETED, until the next reply
or `read` marks it read.

Kept in Other/Beta Testing/Beta answers.json, NOT in the spreadsheet: the page saves the
moment Ken clicks, and a spreadsheet he has open in Excel cannot be written to. Claude
moves what he said into the record at the next review (CLAUDE.md, "The beta record").

An item's ID is in the record's ID column (N needs, T grant tasks, D decisions, P people),
so rewording a row does not lose what Ken wrote about it. NEVER reuse an ID.

K1 is not a row: it is "Thoughts to discuss" near the top of the page (Ken, December 9
2026), where each of Ken's notes is one thought. Once they have been talked through,
`discussed K1` takes them off the page; they stay in this file.
"""
import datetime as dt, hashlib, json, os, re, sys, tempfile, threading

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# BETA_DESK_DIR points the whole thing at a copy, for testing.
DESK = os.environ.get('BETA_DESK_DIR') or os.path.join(ROOT, 'Other', 'Beta Testing')
RECORD = os.path.join(DESK, 'Beta Record.xlsx')
FILE = os.path.join(DESK, 'Beta answers.json')
SHEETS = {'Needs Ken': ('N', 'What'), 'Grant tasks': ('T', 'Task'), 'Decisions': ('D', 'Question'), 'Testers': ('P', 'Name')}
ID = re.compile(r'^[NTDP](\d+|-[0-9a-f]{8})$|^K1$')
THOUGHTS = 'K1'
MAX_TEXT = 4000
_lock = threading.Lock()


def read_record():
    """The spreadsheet as last saved, even while Ken has it open in Excel.

    Excel lets others read the file only if they ask to share it for deleting as well,
    which Python's open() does not, so it is refused. Windows is asked directly.
    """
    import io
    from openpyxl import load_workbook
    if os.name != 'nt':
        return load_workbook(RECORD, data_only=True)
    import ctypes, msvcrt
    from ctypes import wintypes
    k = ctypes.WinDLL('kernel32', use_last_error=True)
    k.CreateFileW.restype = wintypes.HANDLE
    k.CreateFileW.argtypes = [wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD, wintypes.LPVOID,
                              wintypes.DWORD, wintypes.DWORD, wintypes.HANDLE]
    h = k.CreateFileW(RECORD, 0x80000000, 1 | 2 | 4, None, 3, 0x80, None)   # read; share read, write, delete; existing
    if h == wintypes.HANDLE(-1).value:
        raise ctypes.WinError(ctypes.get_last_error())
    with os.fdopen(msvcrt.open_osfhandle(h, os.O_RDONLY | os.O_BINARY), 'rb') as f:
        return load_workbook(io.BytesIO(f.read()), data_only=True)


def item_id(sheet, row):
    """The row's ID, or one made from its text until `ids` gives it a real one."""
    letter, main = SHEETS[sheet]
    return str(row.get('ID') or '').strip() or f'{letter}-' + hashlib.sha1(str(row[main]).encode()).hexdigest()[:8]


def load():
    """Stops on a damaged file. Starting again from empty would erase what Ken wrote."""
    try:
        with open(FILE, encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return {}


def _save(data):
    fd, tmp = tempfile.mkstemp(dir=DESK, suffix='.tmp')
    with os.fdopen(fd, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    os.replace(tmp, FILE)


def change(item, fn, title=None):
    if not ID.match(item):
        raise ValueError(f'Not an item ID: {item!r}')
    with _lock:
        data = load()
        entry = data.setdefault(item, {'done': None, 'notes': []})
        if title:
            entry['title'] = title[:300]
        fn(entry)
        _save(data)
        return entry


def now():
    return dt.datetime.now().isoformat(timespec='seconds')


def set_done(item, done, title=None):
    return change(item, lambda e: e.update(done=now() if done else None), title)


def add_note(item, who, text, title=None):
    text = (text or '').strip()
    if not text:
        raise ValueError('The note is empty.')
    if len(text) > MAX_TEXT:
        raise ValueError(f'The note is too long (over {MAX_TEXT} characters).')
    def fn(e):
        e['notes'].append({'who': who, 'at': now(), 'text': text})
        if who == 'Claude':
            mark_read(e)
    return change(item, fn, title)


def mark_read(e):
    for n in e['notes']:
        if n['who'] == 'Ken':
            n.setdefault('read', now())
            n['seen'] = True


def _seen(n):
    """Claude has read this note at some point (an edit makes it unread again)."""
    return 'read' in n or n.get('seen')


def _ken_note(e, at):
    for n in e['notes']:
        if n['who'] == 'Ken' and n['at'] == at and 'deleted' not in n and 'discussed' not in n:
            return n
    raise ValueError('That note is not there any more.')


def edit_note(item, at, text):
    """Ken can change any of his notes, read or not (Ken, December 12 2026). The note keeps
    its place, the earlier wording is kept in the file, and it counts as unread again so
    Claude sees the change at the next reading."""
    text = (text or '').strip()
    if not text:
        raise ValueError('The note is empty. Use Delete to take it away.')
    if len(text) > MAX_TEXT:
        raise ValueError(f'The note is too long (over {MAX_TEXT} characters).')
    def fn(e):
        n = _ken_note(e, at)
        if n['text'] == text:
            return
        n.setdefault('earlier', []).append({'text': n['text'], 'until': now()})
        n['text'] = text
        n['edited'] = now()
        if 'read' in n:
            n['seen'] = True
        n.pop('read', None)
    return change(item, fn)


def delete_note(item, at):
    """Ken can delete any of his notes (Ken, December 12 2026). One Claude never read just
    goes. One Claude had read stays in the file marked deleted and unread, so the next
    reading says it was taken back; it is off the page either way."""
    def fn(e):
        n = _ken_note(e, at)
        if _seen(n):
            n['deleted'] = now()
            n.pop('read', None)
        else:
            e['notes'].remove(n)
    return change(item, fn)


remove_note = delete_note    # the name a page opened before this change still sends


def mark_discussed(e):
    """Takes the talked-through thoughts off the page. Only what Claude has already read
    goes: a thought Ken wrote after the last reading stays, so clearing can't swallow it
    (it did once, December 9 2026)."""
    for n in e['notes']:
        if n['who'] == 'Claude' or 'read' in n:
            n.setdefault('discussed', now())


def open_items(data):
    return {i: e for i, e in data.items()
            if e.get('done') or any(n['who'] == 'Ken' and 'read' not in n for n in e['notes'])}


def give_ids():
    from openpyxl import load_workbook
    from copy import copy
    wb = load_workbook(RECORD)
    data, moved, given = load(), 0, []
    for sheet, (letter, main) in SHEETS.items():
        ws = wb[sheet]
        head = {c.value: i for i, c in enumerate(ws[1], 1) if c.value}
        if 'ID' not in head:
            col = max(head.values()) + 1
            h = ws.cell(1, col, 'ID')
            for a in ('font', 'fill', 'alignment'):
                setattr(h, a, copy(getattr(ws.cell(1, 1), a)))
            head['ID'] = col
        used = [int(str(ws.cell(r, head['ID']).value)[1:]) for r in range(2, ws.max_row + 1) if ws.cell(r, head['ID']).value]
        # A deleted row's ID may still be in the answers file, so count those too.
        used += [int(k[1:]) for k in data if k[0] == letter and k[1:].isdigit()]
        nxt = max(used, default=0) + 1
        for r in range(2, ws.max_row + 1):
            text = ws.cell(r, head[main]).value
            if text in (None, '') or ws.cell(r, head['ID']).value:
                continue
            new = f'{letter}{nxt}'; nxt += 1
            old = item_id(sheet, {main: text})
            if old in data:
                data[new] = data.pop(old); moved += 1
            c = ws.cell(r, head['ID'], new)
            for a in ('font', 'alignment', 'border'):
                setattr(c, a, copy(getattr(ws.cell(r, 1), a)))
            given.append(new)
    wb.save(RECORD)                      # fails if the record is open in Excel, before the answers change
    if moved:
        _save(data)
    return given


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    a = sys.argv[1:]
    if a[:1] == ['reply'] and len(a) == 3:
        add_note(a[1], 'Claude', a[2]); print('Replied to', a[1])
    elif a[:1] == ['read'] and len(a) == 2:
        change(a[1], mark_read); print('Marked read:', a[1])
    elif a[:1] == ['clear'] and len(a) == 2:
        set_done(a[1], False); print('Cleared:', a[1])
    elif a[:1] == ['discussed'] and len(a) == 2:
        change(a[1], mark_discussed); print('Discussed:', a[1])
    elif a == ['ids']:
        g = give_ids(); print(f'{len(g)} new IDs', ', '.join(g))
    elif not a:
        todo = open_items(load())
        if not todo:
            print('Nothing new from Ken.')
        for i, e in todo.items():
            print(f'{i}  {e.get("title", "")}')
            if e.get('done'):
                print(f'    MARKED DONE {e["done"]}')
            for n in e['notes']:
                if 'discussed' in n or ('deleted' in n and 'read' in n):
                    continue
                flag = ''
                if n['who'] == 'Ken' and 'read' not in n:
                    flag = ('  DELETED' if 'deleted' in n else '  EDITED' if n.get('seen') and 'edited' in n else '  NEW')
                print(f'    {n["who"]} {n["at"]}{flag}: {n["text"]}')
                if flag == '  EDITED':
                    print(f'        (it used to say: {n["earlier"][-1]["text"]})')
    else:
        sys.exit(__doc__)
