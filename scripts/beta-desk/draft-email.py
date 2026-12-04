"""Leave one of the beta emails in Outlook's Drafts, filled in for one person.

    python scripts/beta-desk/draft-email.py 0  --to a@b.com --name Ana
    python scripts/beta-desk/draft-email.py 1d --to a@b.com --name Ana --tester-name "Ana"
    python scripts/beta-desk/draft-email.py 6b --to a@b.com --name Ana
    ... --helper Sam --cc sam@b.com     when the tester asked for their helper to be copied

The wording comes from BETA-EMAILS.md, so a draft always matches the master.

(!) THE KEYS ARE NEVER FILLED IN HERE. Only Ken handles keys (December 4 2026): he pastes
them from the password manager into the draft of email 6. This refuses a key if given one,
and refuses to leave any other blank unfilled.
"""
import argparse, importlib.util, json, os, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
spec = importlib.util.spec_from_file_location('beta_emails', os.path.join(ROOT, 'scripts', 'make-beta-emails.py'))
emails = importlib.util.module_from_spec(spec)
spec.loader.exec_module(emails)
KEYS = {'[AI key]', '[Deepgram key]'}
KEY_LIKE = re.compile(r'sk-ant-|\b[0-9a-f]{40}\b')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('template', help='the number in BETA-EMAILS.md: 0, 1a to 1e, 2, 3, 4, 6a or 6b')
    ap.add_argument('--to', required=True)
    ap.add_argument('--name', required=True, help='first name, for the greeting')
    ap.add_argument('--tester-name', help='the name to type into the app (the welcomes)')
    ap.add_argument('--helper', help="the helper's name, if the tester asked for them to be copied")
    ap.add_argument('--cc', help="the helper's address")
    a = ap.parse_args()
    if any(KEY_LIKE.search(v) for v in vars(a).values() if v):
        sys.exit('That looks like a key. Ken pastes keys into the draft himself.')
    if a.helper and not a.cc:
        sys.exit('The email says the helper is copied, so it needs --cc.')

    text = open(emails.SRC, encoding='utf-8').read()
    sec = next((s for s in re.split(r'^## ', text, flags=re.M)[1:] if s.startswith(a.template + '. ')), None)
    if not sec or not re.search(r'^>', sec, re.M):
        sys.exit(f'BETA-EMAILS.md has no email {a.template}.')
    head, *lines = sec.splitlines()
    if '{helper}' in sec:
        lines = emails.variant(lines, bool(a.helper))
    m = emails.message(a.template, head, lines)
    for blank, value in (('[first name]', a.name), ('[tester name]', a.tester_name), ("[helper's name]", a.helper)):
        for field in ('subject', 'html'):
            for form in (blank, blank.replace("'", '&#x27;')):
                if form in m[field]:
                    if not value:
                        sys.exit(f'This email needs {blank}.')
                    m[field] = m[field].replace(form, emails.html.escape(value) if field == 'html' else value)
    left = set(re.findall(r'\[[^\]<]+\]', m['subject'] + m['html'])) - KEYS
    if left:
        sys.exit(f'Still blank: {", ".join(sorted(left))}.')

    item = {'to': a.to, 'cc': a.cc or '', 'subject': m['subject'], 'html': m['html'], 'attach': m['attach']}
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False, encoding='utf-8') as f:
        json.dump([item], f, ensure_ascii=False)
    try:
        r = subprocess.run(['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
                            os.path.join(HERE, 'make-drafts.ps1'), '-Manifest', f.name])
    finally:
        os.remove(f.name)
    if r.returncode:
        sys.exit(r.returncode)
    if a.template.startswith('6'):
        print('Ken still has to paste in the key.')


if __name__ == '__main__':
    main()
