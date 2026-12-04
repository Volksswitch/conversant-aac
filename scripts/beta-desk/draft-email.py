"""Leave one of the beta emails in Outlook's Drafts, filled in for one person.

    python scripts/beta-desk/draft-email.py 0  --to a@b.com --name Ana
    python scripts/beta-desk/draft-email.py 1d --to a@b.com --name Ana --tester-name "Ana"
    python scripts/beta-desk/draft-email.py 6b --to a@b.com --name Ana

The wording comes from BETA-EMAILS.md, so a draft always matches the master. The helper is
looked up in the beta record by the tester's address, and copied if the tester asked for
that, so add the person to the record first.

(!) THE KEYS ARE NEVER FILLED IN HERE. Only Ken handles keys (December 4 2026): he pastes
them from the password manager into the draft of email 6. The draft says where in yellow,
and a reminder goes in "Needs Ken" on the beta page. This refuses a key if given one, and
refuses to leave any other blank unfilled.
"""
import argparse, copy, datetime as dt, importlib.util, json, os, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from answers import RECORD
from helper_of import helper_of, tester
spec = importlib.util.spec_from_file_location('beta_emails', os.path.join(ROOT, 'scripts', 'make-beta-emails.py'))
emails = importlib.util.module_from_spec(spec)
spec.loader.exec_module(emails)
KEY_LIKE = re.compile(r'sk-ant-|\b[0-9a-f]{40}\b')
ONLY_TO_THEM = ('2', '3', '4')      # the decline, the thank-you and the invitation


def remind(name):
    """A line in "Needs Ken": the keys are the one thing he has to add himself."""
    from openpyxl import load_workbook
    wb = load_workbook(RECORD)
    ws = wb['Needs Ken']
    head = [c.value for c in ws[1]]
    n = next(i for i in range(2, ws.max_row + 2) if ws.cell(i, 1).value is None)
    for k, v in {'What': f'Paste the keys into the draft for {name}, then send it',
                 'Why': 'The draft is called "Your Conversant keys". The yellow words show where each key goes. Copy them from '
                        'Google Password Manager (volksswitch@gmail.com, search for "conversant"), and replace the yellow words.',
                 'By': dt.datetime.combine(dt.date.today(), dt.time()), 'Status': 'Open', 'Who can help': 'Only you'}.items():
        c = ws.cell(n, head.index(k) + 1)
        c.value = v
        c._style = copy.copy(ws.cell(n - 1, c.column)._style)
    wb.save(RECORD)
    subprocess.run([sys.executable, os.path.join(HERE, 'answers.py'), 'ids'], check=True, stdout=subprocess.DEVNULL)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('template', help='the number in BETA-EMAILS.md: 0, 1a to 1e, 2, 3, 4, 6a or 6b')
    ap.add_argument('--to', required=True)
    ap.add_argument('--name', required=True, help='first name, for the greeting')
    ap.add_argument('--tester-name', help='the name to type into the app (the welcomes)')
    a = ap.parse_args()
    if any(KEY_LIKE.search(v) for v in vars(a).values() if v):
        sys.exit('That looks like a key. Ken pastes keys into the draft himself.')
    private = a.template in ONLY_TO_THEM
    if not private and not tester(a.to):
        sys.exit(f'{a.to} is not in the Testers sheet. Add them first, with their helper if they named one.')
    helper = None if private else helper_of(a.to)[0]

    text = open(emails.SRC, encoding='utf-8').read()
    sec = next((s for s in re.split(r'^## ', text, flags=re.M)[1:] if s.startswith(a.template + '. ')), None)
    if not sec or not re.search(r'^>', sec, re.M):
        sys.exit(f'BETA-EMAILS.md has no email {a.template}.')
    head, *lines = sec.splitlines()
    if '{helper}' in sec:
        lines = emails.variant(lines, bool(helper))
    m = emails.message(a.template, head, lines)
    for blank, value in (('[first name]', a.name), ('[tester name]', a.tester_name), ("[helper's name]", (helper or '').split(' ')[0])):
        for field in ('subject', 'html'):
            for form in (blank, blank.replace("'", '&#x27;')):
                if form in m[field]:
                    if not value:
                        sys.exit(f'This email needs {blank}.')
                    m[field] = m[field].replace(form, emails.html.escape(value) if field == 'html' else value)
    for blank, which in (('[AI key]', 'AI'), ('[Deepgram key]', 'DEEPGRAM')):
        m['html'] = m['html'].replace(blank, f'<span style="background:yellow">PASTE THE {which} KEY HERE, THEN SEND</span>')
    left = set(re.findall(r'\[[^\]<]+\]', m['subject'] + m['html']))
    if left:
        sys.exit(f'Still blank: {", ".join(sorted(left))}.')

    item = {'to': a.to, 'noCopy': private, 'subject': m['subject'], 'html': m['html'], 'attach': m['attach']}
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False, encoding='utf-8') as f:
        json.dump([item], f, ensure_ascii=False)
    try:
        r = subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
                            os.path.join(HERE, 'make-drafts.ps1'), '-Manifest', f.name], capture_output=True, text=True)
    finally:
        os.remove(f.name)
    print((r.stdout + r.stderr).strip())
    if r.returncode:
        sys.exit(r.returncode)
    if a.template.startswith('6') and 'Draft saved' in r.stdout:
        try:
            remind(a.name)
            print('Ken still has to paste in the keys. It is on his beta page.')
        except PermissionError:
            print('TELL KEN to paste in the keys: the reminder could not be added, because the record is open in Excel.')


if __name__ == '__main__':
    main()
