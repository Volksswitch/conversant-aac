"""Make the "Beta at a Glance" page from the beta record.

    python scripts/beta-desk/make-page.py [--today YYYY-MM-DD]

Reads   Other/Beta Testing/Beta Record.xlsx
Writes  Other/Beta Testing/Beta at a Glance.html

Both are private: Other/ is git-ignored and this repo is PUBLIC. Nothing about a
person may be written in this script; every name on the page comes from the record.
The page is never edited by hand, and it has no facts of its own, so a wrong line is
fixed in the record and the page is made again.

It STOPS on anything it cannot read (a missing sheet or column, a date typed as text)
instead of leaving the line out: a page that quietly drops an overdue task is worse
than no page.
"""
import argparse, datetime as dt, html, os, sys
from openpyxl import load_workbook

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DESK = os.path.join(ROOT, 'Other', 'Beta Testing')
SRC = os.path.join(DESK, 'Beta Record.xlsx')
OUT = os.path.join(DESK, 'Beta at a Glance.html')

MAX_NEEDS = 5        # Ken's page shows five at most; the rest are counted
SOON_DAYS = 45       # how far ahead "Coming up" looks
DATES = {'By', 'Due', 'Needed by', 'Decided on', 'Date', 'Last heard from', 'Last weekly report',
         'Paid on', 'Claimed on', 'Repaid on', 'Receipt filed'}

e = lambda v: html.escape('' if v is None else str(v))


def table(wb, name, need):
    if name not in wb.sheetnames:
        sys.exit(f'The record has no "{name}" sheet.')
    ws = wb[name]
    head = [c.value for c in ws[1]]
    missing = [c for c in need if c not in head]
    if missing:
        sys.exit(f'The "{name}" sheet has no column {missing}.')
    out = []
    for n, row in enumerate(ws.iter_rows(min_row=2, values_only=True), 2):
        rec = {h: v for h, v in zip(head, row) if h}
        if rec.get(need[0]) in (None, ''):
            # A row that has details but not its main entry would vanish from the page.
            if any(rec.get(c) not in (None, '') for c in need):
                sys.exit(f'"{name}" row {n} has no "{need[0]}".')
            continue
        for c in DATES & rec.keys():
            v = rec[c]
            if isinstance(v, dt.datetime):
                rec[c] = v.date()
            elif v not in (None, '') and not isinstance(v, dt.date):
                sys.exit(f'"{name}" row {n}: "{c}" is not a date: {v!r}')
        out.append(rec)
    return out


def day(d, today):
    if not d:
        return ''
    s = f'{d:%b} {d.day}'
    return s if d.year == today.year else f'{s}, {d.year}'


def due(d, today):
    """The date, plus words when it is late or close. Never color alone."""
    if not d:
        return '<span class="muted">no date</span>'
    n = (d - today).days
    s = day(d, today)
    if n < 0:
        return f'<span class="late">{s} (late)</span>'
    if n == 0:
        return f'<span class="late">{s} (today)</span>'
    if n <= 7:
        return f'<span class="near">{s}</span>'
    return s


def rows(cells, cls=''):
    return f'<tr class="{cls}">' + ''.join(f'<td>{c}</td>' for c in cells) + '</tr>'


def grid(head, body, empty):
    if not body:
        return f'<p class="muted">{empty}</p>'
    return ('<div class="scroll"><table><thead><tr>' + ''.join(f'<th scope="col">{h}</th>' for h in head)
            + '</tr></thead><tbody>' + ''.join(body) + '</tbody></table></div>')


def build(wb, today):
    needs = [r for r in table(wb, 'Needs Ken', ['What', 'Why', 'By', 'Status', 'Who can help'])
             if r['Status'] not in ('Done', 'Dropped')]
    testers = table(wb, 'Testers', ['Name', 'Status', 'Device', 'Next step', 'Last heard from',
                                    'Last weekly report', 'Paid group', 'Funded by'])
    tasks = table(wb, 'Grant tasks', ['Task', 'Phase', 'Who', 'Due', 'Status', 'Waiting on'])
    decisions = [r for r in table(wb, 'Decisions', ['Question', 'Needed by', 'Answer']) if not r['Answer']]
    pays = table(wb, 'Payments', ['Person', 'Funded by', 'Amount', 'Paid on', 'Claimed on', 'Repaid on'])
    log = table(wb, 'Log', ['What happened', 'Date', 'Who'])

    far = dt.date.max
    needs.sort(key=lambda r: r['By'] or far)
    items = ''.join(
        f'<li><div class="what">{e(r["What"])}</div><div class="why">{e(r["Why"])}</div>'
        f'<div class="meta">By {due(r["By"], today)}'
        + (f' &middot; {e(r["Who can help"])}' if r['Who can help'] else '') + '</div></li>'
        for r in needs[:MAX_NEEDS])
    more = len(needs) - MAX_NEEDS
    if more > 0:
        rest = '; '.join(e(r['What']) for r in needs[MAX_NEEDS:])
        items += f'<li class="more">After these: {rest}.</li>'
    needs_html = f'<ol>{items}</ol>' if needs else '<p>Nothing needs you right now.</p>'

    order = ['Active', 'Quiet', 'Signed up', 'Interested', 'Not signed up', 'Waiting list', 'Finished', 'Left']
    testers.sort(key=lambda r: (order.index(r['Status']) if r['Status'] in order else 99, r['Name']))
    slug = lambda s: 'st-' + str(s or '').lower().replace(' ', '-')
    tbody = [rows([f'<strong>{e(r["Name"])}</strong>',
                   f'<span class="chip {slug(r["Status"])}">{e(r["Status"])}</span>',
                   e(r['Device']),
                   day(r['Last weekly report'], today) or '<span class="muted">not read yet</span>',
                   day(r['Last heard from'], today) or '<span class="muted">not recorded</span>',
                   e(r['Next step']) or '<span class="muted">none</span>'])
             for r in testers]
    active = sum(r['Status'] == 'Active' for r in testers)

    open_tasks = [r for r in tasks if r['Status'] not in ('Done', 'Dropped')]
    open_tasks.sort(key=lambda r: r['Due'] or far)
    soon = [r for r in open_tasks if not r['Due'] or (r['Due'] - today).days <= SOON_DAYS]
    sbody = [rows([due(r['Due'], today), e(r['Task']), e(r['Who']),
                   e(r['Waiting on']) or '<span class="muted">nothing</span>']) for r in soon]
    later = len(open_tasks) - len(soon)
    late = sum(1 for r in open_tasks if r['Due'] and r['Due'] < today)

    phases = []
    for p in sorted({r['Phase'] for r in tasks if r['Phase']}):
        mine = [r for r in tasks if r['Phase'] == p and r['Status'] != 'Dropped']
        done = sum(r['Status'] == 'Done' for r in mine)
        phases.append(f'<li><span>{e(p.split(" ", 1)[-1])}</span><span class="num">{done} of {len(mine)} done</span></li>')

    dbody = [rows([due(r['Needed by'], today), e(r['Question'])])
             for r in sorted(decisions, key=lambda r: r['Needed by'] or far)]

    total = lambda who, col: sum(r['Amount'] or 0 for r in pays if r['Funded by'] == who and r[col])
    paid, claimed, repaid = total('Grant', 'Paid on'), total('Grant', 'Claimed on'), total('Grant', 'Repaid on')
    money = ''.join(f'<li><span>{a}</span><span class="num">${b:,.0f}</span></li>' for a, b in [
        ('Grant award', 4200), ('Paid to testers and co-authors', paid), ('Claimed from USSAAC', claimed),
        ('Repaid by USSAAC', repaid), ("Paid from Volksswitch's own funds", total('Volksswitch', 'Paid on'))])

    log.reverse()        # rows are added at the bottom, so this puts the newest first within a day too
    log.sort(key=lambda r: r['Date'] or dt.date.min, reverse=True)
    lbody = [rows([day(r['Date'], today), e(r['Who']), e(r['What happened'])]) for r in log[:8]]

    summary = (f'{len(needs)} {"thing needs" if len(needs) == 1 else "things need"} you. '
               f'{active} active {"tester" if active == 1 else "testers"}. '
               f'{late or "No"} grant {"task is" if late == 1 else "tasks are"} late.')

    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Beta at a Glance</title>
<style>{CSS}</style></head><body><main>
<header><h1>Beta at a Glance</h1>
<p class="sum">{summary}</p>
<p class="muted">Made {today:%A}, {today:%B} {today.day}, {today.year}, from Beta Record.xlsx. Private: it names testers.</p></header>
<section class="needs"><h2>Needs you</h2>{needs_html}</section>
<section><h2>Testers</h2>{grid(['Name', 'Status', 'Device', 'Last weekly report', 'Last heard from', 'Next step'], tbody, 'No testers in the record.')}</section>
<section><h2>Grant: late or due in the next {SOON_DAYS} days</h2>{grid(['Due', 'Task', 'Who', 'Waiting on'], sbody, 'Nothing due.')}
<p class="muted">{later} more grant {"task is" if later == 1 else "tasks are"} due after that. They are in the record.</p></section>
<div class="pair">
<section><h2>Decisions still open</h2>{grid(['Needed by', 'Question'], dbody, 'None.')}</section>
<div><section><h2>Grant progress</h2><ul class="kv">{''.join(phases)}</ul></section>
<section><h2>Money</h2><ul class="kv">{money}</ul></section></div></div>
<section><h2>What was done lately</h2>{grid(['Date', 'Who', 'What'], lbody, 'Nothing logged yet.')}</section>
</main></body></html>'''


CSS = '''
:root{color-scheme:light dark;--bg:#f5f6f8;--card:#fff;--ink:#1b2430;--mute:#5a6675;--line:#d9dee5;--head:#1f3a5f;--late:#a3201b;--near:#7a4b00;
--on:#dcefe2;--onk:#17532c;--wait:#fdecc8;--waitk:#6b4300;--off:#e6e9ee;--offk:#465160}
@media (prefers-color-scheme:dark){:root{--bg:#12161c;--card:#1b212a;--ink:#e8ecf1;--mute:#a4afbd;--line:#343d4a;--head:#a9c7f0;--late:#ff9c95;--near:#f2c372;
--on:#1d4329;--onk:#bfe9cb;--wait:#4d3a12;--waitk:#fbdc9c;--off:#2d3541;--offk:#c3ccd8}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 "Segoe UI",Arial,sans-serif}
main{max-width:1120px;margin:0 auto;padding:28px 20px 48px}
h1{font-size:28px;line-height:1.2;margin:0 0 4px;color:var(--head)}h2{font-size:18px;margin:0 0 10px;color:var(--head)}
.sum{font-size:18px;margin:0}.muted{color:var(--mute)}header .muted{margin:4px 0 0;font-size:14px}
section{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:16px 18px;margin-top:18px}
.needs{border-left:5px solid var(--head)}ol{margin:0;padding-left:24px}ol li{padding:8px 0}ol li+li{border-top:1px solid var(--line)}
.what{font-weight:600}.why{max-width:85ch}.meta,.more{font-size:14px;color:var(--mute)}.more{list-style:none;margin-left:-24px}
.late{color:var(--late);font-weight:700}.near{color:var(--near);font-weight:700}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:15px}
th{text-align:left;font-size:13px;color:var(--mute);font-weight:600;padding:4px 12px 6px 0;border-bottom:1px solid var(--line);white-space:nowrap}
td{padding:8px 12px 8px 0;border-bottom:1px solid var(--line);vertical-align:top}tr:last-child td{border-bottom:0}td:first-child{white-space:nowrap}
.chip{display:inline-block;padding:1px 9px;border-radius:99px;font-size:13px;white-space:nowrap;background:var(--off);color:var(--offk)}
.st-active{background:var(--on);color:var(--onk)}.st-quiet,.st-signed-up,.st-not-signed-up,.st-interested{background:var(--wait);color:var(--waitk)}
.pair{display:grid;grid-template-columns:3fr 2fr;gap:0 18px}@media (max-width:760px){.pair{grid-template-columns:1fr}}
.kv{list-style:none;margin:0;padding:0}.kv li{display:flex;justify-content:space-between;gap:16px;padding:5px 0;border-bottom:1px solid var(--line)}.kv li:last-child{border:0}
.num{font-variant-numeric:tabular-nums;white-space:nowrap}
@media print{body{background:#fff;font-size:12px}section{break-inside:avoid}}
'''

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--today', type=dt.date.fromisoformat, default=dt.date.today())
    a = ap.parse_args()
    page = build(load_workbook(SRC, data_only=True), a.today)
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write(page)
    print('Wrote', OUT)
