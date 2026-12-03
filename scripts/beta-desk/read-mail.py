"""Read the beta and grant messages in ken@volksswitch.org through Outlook.

    python scripts/beta-desk/read-mail.py --since YYYY-MM-DD --out <file.json>

Takes the addresses to look for from the beta record, so a tester added there is
covered at once, and hands them to read-mail.ps1, which says exactly what may be read.
Write the output to a temporary folder, never into this project: it holds people's
messages, and this repo is PUBLIC.

Needs classic Outlook on this computer.
"""
import argparse, datetime as dt, json, os, re, subprocess, sys, tempfile
from openpyxl import load_workbook

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.join(ROOT, 'Other', 'Beta Testing', 'Beta Record.xlsx')
EMAIL = re.compile(r'[\w.+-]+@[\w-]+(?:\.[\w-]+)+')


def addresses():
    wb = load_workbook(SRC, read_only=True, data_only=True)
    out = set()
    for sheet, cols in (('Testers', ('Email', 'Helper email')), ('Contacts', ('Email',))):
        it = wb[sheet].iter_rows(values_only=True)
        head = next(it)
        for c in cols:
            if c not in head:
                sys.exit(f'The "{sheet}" sheet has no "{c}" column.')
        at = [head.index(c) for c in cols]
        for row in it:
            for i in at:
                out.update(a.lower() for a in EMAIL.findall(str(row[i] or '')))
    return sorted(out)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', required=True, type=dt.date.fromisoformat)
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    out = os.path.abspath(a.out)
    if out.lower().startswith(ROOT.lower() + os.sep):
        sys.exit('Write the messages outside the project folder.')
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False, encoding='utf-8') as f:
        json.dump(addresses(), f)
    try:
        r = subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
                            os.path.join(HERE, 'read-mail.ps1'), '-Since', a.since.isoformat(),
                            '-AddressFile', f.name, '-Out', out])
    finally:
        os.unlink(f.name)
    sys.exit(r.returncode)
