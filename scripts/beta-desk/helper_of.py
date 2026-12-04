"""Who else to copy on an email to a tester: their helper, when they asked for that.

    python scripts/beta-desk/helper_of.py <the tester's address>

Prints the helper's address, or nothing. make-drafts.ps1 asks this for every draft, so a
helper is never left off because somebody forgot (Ken, December 4 2026). The answer is in
the beta record's Testers sheet: Helper, Helper email, Copy helper.
"""
import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from answers import read_record


def tester(address):
    it = read_record()['Testers'].iter_rows(values_only=True)
    head = list(next(it))
    for need in ('Email', 'Helper', 'Helper email', 'Copy helper'):
        if need not in head:
            sys.exit(f'The Testers sheet has no "{need}" column.')
    for row in it:
        r = dict(zip(head, row))
        if address.strip().lower() == str(r['Email'] or '').strip().lower():
            return r
    return None


def helper_of(address):
    """(name, address) of the helper to copy, or (None, None)."""
    r = tester(address)
    if not r or str(r['Copy helper'] or '').strip().lower() != 'yes':
        return None, None
    if not r['Helper email']:
        sys.exit(f'{r["Name"]} asked for a helper to be copied, but the record has no address for them.')
    return r['Helper'], str(r['Helper email']).strip()


if __name__ == '__main__':
    name, addr = helper_of(sys.argv[1])
    if addr and addr.lower() != sys.argv[1].strip().lower():
        print(addr)
