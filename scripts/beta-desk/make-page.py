"""Make the "Beta at a Glance" page from the beta record.

    python scripts/beta-desk/make-page.py [--today YYYY-MM-DD]

Reads   Other/Beta Testing/Beta Record.xlsx
Writes  Other/Beta Testing/Beta at a Glance.html

Both are private: Other/ is git-ignored and this repo is PUBLIC. Nothing about a
person may be written in this script; every name on the page comes from the record.
The page is never edited by hand, and it has no facts of its own, so a wrong line is
fixed in the record and the page is made again.

Ken opens it with "Open Beta at a Glance.cmd" (serve-page.py), where each item has a
"Done" box and a place for notes. The plain file this script writes is a copy to look at:
it shows what he wrote but cannot save.

It STOPS on anything it cannot read (a missing sheet or column, a date typed as text)
instead of leaving the line out: a page that quietly drops an overdue task is worse
than no page.
"""
import argparse, datetime as dt, html, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from answers import DESK, THOUGHTS, item_id, load, open_items, read_record

OUT = os.path.join(DESK, 'Beta at a Glance.html')

MAX_NEEDS = 5        # Ken's page shows five at most; the rest are counted
SOON_DAYS = 45       # how far ahead "Coming up" looks
# The milestones, as "How the beta record works.md" defines them (December 4, 2026).
# Change both together.
MILESTONES = [
    ('1 Welcomed', 'The welcome email was sent.', 'Offer setup help.'),
    ('2 Set up', 'The first weekly report arrives with their tester name.',
     'Suggest the button tour and a practice conversation.'),
    ('3 First real conversation', 'A report shows a conversation that isn’t practice or empty, '
     'with both people saying something.', 'Ask how it went.'),
    ('4 Getting used to it', 'About three real conversations.', 'First check-in.'),
    ('5 Finished', 'Six weeks after milestone 3, not counting any pause. '
     'For the paid group, the end of their six weeks.', 'Exit conversation.'),
]
DATES = {'By', 'Shelved until', 'Due', 'Needed by', 'Decided on', 'Date', 'Last heard from', 'Last weekly report',
         'Paid on', 'Claimed on', 'Repaid on', 'Receipt filed', 'Checked on'}
STALE_DAYS = 35      # a paid-services row older than this means the monthly check was missed

e = lambda v: html.escape('' if v is None else str(v))
EMAIL = re.compile(r'[\w.+-]+@[\w-]+(?:\.[\w-]+)+')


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


def rows(cells, data=''):
    return f'<tr {data}>' + ''.join(f'<td>{c}</td>' for c in cells) + '</tr>'


def grid(head, body, empty):
    if not body:
        return f'<p class="muted">{empty}</p>'
    return ('<div class="scroll"><table><thead><tr>' + ''.join(f'<th scope="col">{h}</th>' for h in head)
            + '</tr></thead><tbody>' + ''.join(body) + '</tbody></table></div>')


def when(iso):
    d = dt.datetime.fromisoformat(iso)
    return f'{d:%b} {d.day}, {d.hour % 12 or 12}:{d:%M} {"AM" if d.hour < 12 else "PM"}'


def thread(entry, live):
    """What Ken and Claude have written about one item."""
    out = []
    for n in (entry or {}).get('notes', []):
        if 'discussed' in n or 'deleted' in n:   # talked through, or deleted by Ken; kept in the file
            continue
        mine = n['who'] == 'Ken'
        state = '' if not mine else ('Claude has read this' if 'read' in n else 'Claude hasn\u2019t read this yet')
        if mine and 'edited' in n:
            state = 'edited &middot; ' + state
        # Ken can edit or delete any note of his, read or not (Ken, December 12 2026).
        take = (f' <button type="button" class="link" data-edit="{e(n["at"])}">Edit</button>'
                f' <button type="button" class="link" data-delete="{e(n["at"])}">Delete</button>'
                if mine and live else '')
        out.append(f'<li class="{"ken" if mine else "claude"}"><span class="by">{"You" if mine else "Claude"}, {when(n["at"])}'
                   f'{" &middot; " + state if state else ""}{take}</span><span class="said">{e(n["text"])}</span></li>')
    return ''.join(out)


def act(sheet, row, title, answers, live, done=True, word='Add a note', label='Note or question for Claude', i=None):
    """The Done box, the notes, and the place to write one, for one item."""
    i = i or item_id(sheet, row)
    entry = answers.get(i) or {}
    notes = f'<ul class="thread">{thread(entry, live)}</ul>'
    if not live:
        return notes
    box = (f'<label class="donebox"><input type="checkbox" data-done{" checked" if entry.get("done") else ""}> Done</label>'
           if done else '')
    return (f'<div class="act" data-id="{e(i)}" data-title="{e(title)}">{notes}'
            f'<div class="bar">{box}<button type="button" class="small" data-open>{word}</button>'
            f'<span class="state" role="status"></span></div>'
            f'<form hidden><label>{label}<textarea rows="3" maxlength="4000"></textarea></label>'
            f'<div class="bar"><button type="submit" class="small main">Save</button>'
            f'<button type="button" class="small" data-cancel>Cancel</button></div></form></div>')


def trouble(message):
    return (f'<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Beta at a Glance</title><style>{CSS}</style>'
            f'<main><h1>Beta at a Glance</h1><section><h2>The page couldn\u2019t be made</h2><p>{e(message)}</p>'
            f'<p>Nothing you saved is lost. Fix the spreadsheet and refresh, or tell Claude what this says.</p></section></main></html>')


def build(wb, today, answers=None, live=False):
    answers = answers or {}
    marked = lambda sheet, r: bool((answers.get(item_id(sheet, r)) or {}).get('done'))
    needs = [r for r in table(wb, 'Needs Ken', ['What', 'Why', 'By', 'Status', 'Who can help'])
             if r['Status'] not in ('Done', 'Dropped')]
    testers = table(wb, 'Testers', ['Name', 'Status', 'Device', 'Next step', 'Last heard from',
                                    'Last weekly report', 'Paid group', 'Funded by',
                                    'Welcomed on', 'Milestone', 'Reached on', 'Paused since',
                                    'Helper', 'Helper email', 'Copy helper'])
    tasks = table(wb, 'Grant tasks', ['Task', 'Phase', 'Who', 'Due', 'Status', 'Waiting on'])
    decisions = [r for r in table(wb, 'Decisions', ['Question', 'Needed by', 'Answer']) if not r['Answer']]
    pays = table(wb, 'Payments', ['Person', 'Funded by', 'Amount', 'Paid on', 'Claimed on', 'Repaid on'])
    log = table(wb, 'Log', ['What happened', 'Date', 'Who'])
    people = table(wb, 'Contacts', ['Name', 'Role', 'Email', 'Phone'])
    addresses = table(wb, 'Testers', ['Name', 'Status', 'Welcomed on', 'Email', 'Helper', 'Helper email'])
    # Paid services (Ken, December 11 2026): filled from the monthly provider review
    # (Reports/provider-review-*.md) at the first beta review after it.
    services = table(wb, 'Paid services', ['Service', 'Used for', 'How our connection stands', 'Price the app uses',
                                           'Published price', 'What it keeps of what is sent', 'Our recommendation',
                                           'Checked on'])

    far = dt.date.max
    # On the shelf (Ken, December 7 2026): a far-off item with a "Shelved until" date stays
    # off the page until that day, so the list holds only what is live. It is counted, never
    # silently dropped, and it comes back on its own: nobody has to remember to take it down.
    shelf = [r for r in needs if r.get('Shelved until') and r['Shelved until'] > today]
    needs = [r for r in needs if r not in shelf]
    needs.sort(key=lambda r: r['By'] or far)
    finished = [('Needs Ken', r, r['What']) for r in needs if marked('Needs Ken', r)]
    needs = [r for r in needs if not marked('Needs Ken', r)]
    def need(r):
        return (f'<li data-item><div class="what">{e(r["What"])}</div><div class="why">{e(r["Why"])}</div>'
                f'<div class="meta">By {due(r["By"], today)}'
                + (f' &middot; {e(r["Who can help"])}' if r['Who can help'] else '') + '</div>'
                + act('Needs Ken', r, r['What'], answers, live) + '</li>')
    needs_html = f'<ol>{"".join(map(need, needs[:MAX_NEEDS]))}</ol>' if needs else '<p>Nothing needs you right now.</p>'
    if shelf:
        # The sentence opens a list of what is shelved (Ken, December 20 2026: "Provide a way
        # for me to see what was shelved"). A click-to-open list, the same as "more, not as
        # soon" below, rather than a tooltip, which shows only while the pointer rests on it.
        # Read-only: an item gets its Done box and notes again when it comes back.
        shelf.sort(key=lambda r: r['Shelved until'])
        back = shelf[0]['Shelved until']
        def shelved(r):
            return (f'<li><div class="what">{e(r["What"])}</div><div class="why">{e(r["Why"])}</div>'
                    f'<div class="meta">Comes back {day(r["Shelved until"], today)} &middot; By {due(r["By"], today)}'
                    + (f' &middot; {e(r["Who can help"])}' if r['Who can help'] else '') + '</div></li>')
        needs_html += (f'<details class="shelf"><summary class="muted">{len(shelf)} on the shelf until nearer '
                       f'{"its" if len(shelf) == 1 else "their"} date. The next comes back {day(back, today)}.'
                       f' Show {"it" if len(shelf) == 1 else "them"}</summary>'
                       f'<ul>{"".join(map(shelved, shelf))}</ul></details>')
    more = len(needs) - MAX_NEEDS
    if more > 0:
        needs_html += (f'<details><summary>{more} more, not as soon</summary>'
                       f'<ol start="{MAX_NEEDS + 1}">{"".join(map(need, needs[MAX_NEEDS:]))}</ol></details>')

    order = ['Active', 'Quiet', 'Signed up', 'Interested', 'Not signed up', 'Waiting list', 'Finished', 'Left']
    testers.sort(key=lambda r: (order.index(r['Status']) if r['Status'] in order else 99, r['Name']))
    slug = lambda s: 'st-' + str(s or '').lower().replace(' ', '-')
    def milestone(r):
        if not r['Milestone']:
            return '<span class="muted">not started</span>'
        since = (f'paused since {day(r["Paused since"], today)}' if r['Paused since']
                 else f'since {day(r["Reached on"], today)}' if r['Reached on'] else '')
        return (f'<span class="one">{e(r["Milestone"])}</span>'
                + (f'<br><span class="muted one">{since}</span>' if since else ''))
    def helper(r):
        if not r['Helper'] or str(r['Helper']).lower().startswith('none'):
            return ''
        copied = 'copied on email' if str(r['Copy helper'] or '').lower() == 'yes' else 'not copied on email'
        return f'<div class="muted device">Helper: {e(r["Helper"])}, {copied}</div>'
    tbody = [rows([f'<strong>{e(r["Name"])}</strong><div class="muted device">{e(r["Device"])}</div>{helper(r)}',
                   f'<span class="chip {slug(r["Status"])}">{e(r["Status"])}</span>',
                   milestone(r),
                   day(r['Last weekly report'], today) or '<span class="muted">none</span>',
                   day(r['Last heard from'], today) or '<span class="muted">not recorded</span>',
                   (e(r['Next step']) or '<span class="muted">none</span>')
                   + act('Testers', r, r['Name'], answers, live, done=False)])
             for r in testers]
    active = sum(r['Status'] == 'Active' for r in testers)
    legend = ('<div class="legend"><h3>Milestones</h3>'
              + grid(['Milestone', 'Reached when', 'What to do then'],
                     [rows([f'<span class="one">{e(m)}</span>', e(w), e(t)]) for m, w, t in MILESTONES], '')
              + '<p class="muted">A paused tester’s clock stops until they’re back. Two weeks with no new '
                'milestone, no pause and no message: ask once what’s in the way.</p></div>')

    open_tasks = [r for r in tasks if r['Status'] not in ('Done', 'Dropped')]
    open_tasks.sort(key=lambda r: r['Due'] or far)
    finished += [('Grant tasks', r, r['Task']) for r in open_tasks if marked('Grant tasks', r)]
    open_tasks = [r for r in open_tasks if not marked('Grant tasks', r)]
    soon = [r for r in open_tasks if not r['Due'] or (r['Due'] - today).days <= SOON_DAYS]
    sbody = [rows([due(r['Due'], today), e(r['Task']) + act('Grant tasks', r, r['Task'], answers, live), e(r['Who']),
                   e(r['Waiting on']) or '<span class="muted">nothing</span>'], data='data-item') for r in soon]
    later = len(open_tasks) - len(soon)
    late = sum(1 for r in open_tasks if r['Due'] and r['Due'] < today)

    phases = []
    for p in sorted({r['Phase'] for r in tasks if r['Phase']}):
        mine = [r for r in tasks if r['Phase'] == p and r['Status'] != 'Dropped']
        done = sum(r['Status'] == 'Done' for r in mine)
        phases.append(f'<li><span>{e(p.split(" ", 1)[-1])}</span><span class="num">{done} of {len(mine)} done</span></li>')

    dbody = [rows([due(r['Needed by'], today), e(r['Question'])
                   + act('Decisions', r, r['Question'], answers, live, done=False, word='Answer or ask')])
             for r in sorted(decisions, key=lambda r: r['Needed by'] or far)]

    total = lambda who, col: sum(r['Amount'] or 0 for r in pays if r['Funded by'] == who and r[col])
    paid, claimed, repaid = total('Grant', 'Paid on'), total('Grant', 'Claimed on'), total('Grant', 'Repaid on')
    money = ''.join(f'<li><span>{a}</span><span class="num">${b:,.0f}</span></li>' for a, b in [
        ('Grant award', 4200), ('Paid to testers and co-authors', paid), ('Claimed from USSAAC', claimed),
        ('Repaid by USSAAC', repaid), ("Paid from Volksswitch's own funds", total('Volksswitch', 'Paid on'))])

    log.reverse()        # rows are added at the bottom, so this puts the newest first within a day too
    log.sort(key=lambda r: r['Date'] or dt.date.min, reverse=True)
    lbody = [rows([day(r['Date'], today), e(r['Who']), e(r['What happened'])]) for r in log[:8]]
    vbody = [rows([f'<strong>{e(r["Service"])}</strong><br><span class="muted">{e(r["Used for"])}</span>',
                   e(r['How our connection stands']),
                   e(r['Price the app uses']) or '<span class="muted">none</span>',
                   e(r['Published price']) or '<span class="muted">none</span>',
                   e(r['What it keeps of what is sent']) or '<span class="muted">none</span>',
                   e(r['Our recommendation'])]) for r in services]
    checked = [r['Checked on'] for r in services if r['Checked on']]
    if not checked:
        vnote = '<p class="late">No monthly check recorded yet.</p>'
    else:
        oldest = min(checked)
        late = (today - oldest).days > STALE_DAYS
        vnote = (f'<p class="{"late" if late else "muted"}">From the monthly provider review of {day(oldest, today)}'
                 + ('. That is more than a month old: the monthly check was missed or hasn’t been copied in.'
                    if late else '. Updated at the first beta review after each monthly review.') + '</p>')

    # Contact lists at the foot of the page (Ken, December 8 2026: the page is his main
    # management tool, so the addresses he needs are here, not only in the spreadsheet).
    blank = '<span class="muted">none</span>'
    # Every address becomes a link; any words beside it ("confirm", "ask Amy") stay as written.
    mail = lambda s: EMAIL.sub(lambda m: f'<a href="mailto:{m[0]}">{m[0]}</a>', e(s)) if s else blank
    addresses.sort(key=lambda r: (order.index(r['Status']) if r['Status'] in order else 99, r['Name']))
    def helped(r):
        if not r['Helper'] or str(r['Helper']).lower().startswith('none'):
            return blank
        return f'{e(r["Helper"])}<br>{mail(r["Helper email"])}'
    tcbody = [rows([f'<strong>{e(r["Name"])}</strong>', f'<span class="one">{e(r["Status"])}</span>',
                    f'<span class="one">{day(r["Welcomed on"], today)}</span>' if r['Welcomed on'] else blank,
                    mail(r['Email']), helped(r)]) for r in addresses]
    # USSAAC people are picked by what the record says about them, never by name: no person
    # is named in this script (the repo is public).
    org = lambda r: any(k in f'{r["Role"]} {r["Email"]}'.lower() for k in ('ussaac', 'speaker connection'))
    ucbody = [rows([f'<strong>{e(r["Name"])}</strong>', e(r['Role']), mail(r['Email']), e(r['Phone']) or '<span class="muted">not given</span>'])
              for r in people if org(r)]

    summary = (f'{len(needs)} {"thing needs" if len(needs) == 1 else "things need"} you. '
               f'{active} active {"tester" if active == 1 else "testers"}. '
               f'{late or "No"} grant {"task is" if late == 1 else "tasks are"} late.')

    done_html = ''
    if finished:
        done_html = ('<section><h2>You marked these done</h2><p class="muted">Claude puts them in the record at the next review. '
                     'Clear the box if one isn\u2019t done after all.</p><ul class="plain">'
                     + ''.join(f'<li data-item><div class="what">{e(t)}</div>{act(sh, r, t, answers, live)}</li>' for sh, r, t in finished)
                     + '</ul></section>')
    # Thoughts to discuss (Ken, December 9 2026): one standing item, K1, whose notes are
    # Ken's thoughts. They come up at the next review and leave the page once talked
    # through ("answers.py discussed K1"). A thought that leads somewhere goes in the record.
    pending = [n for n in (answers.get(THOUGHTS) or {}).get('notes', []) if 'discussed' not in n and 'deleted' not in n]
    thoughts_html = ('<section class="thoughts"><h2>Thoughts to discuss</h2>'
                     + ('' if pending else '<p class="muted">Nothing waiting. Jot down anything you want to talk over at the next review.</p>')
                     + act(None, None, 'Thoughts to discuss', answers, live, done=False, word='Add a thought',
                           label='A thought to talk over', i=THOUGHTS)
                     + '</section>')
    how = ('<p class="how">Check <strong>Done</strong> when you\u2019ve dealt with something. Use <strong>Add a note</strong> to say what '
           'you did or to ask a question. It saves right away. Claude reads it at the next review, or whenever you say '
           '\u201cread my notes\u201d.</p>' if live else
           '<p class="how warn">This copy can\u2019t save anything. To check things off or write notes, use '
           '\u201cOpen Beta at a Glance\u201d in the same folder.</p>')

    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Beta at a Glance</title>
<style>{CSS}</style></head><body><main>
<header><h1>Beta at a Glance</h1>
<p class="sum">{summary}</p>
<p class="muted">Made {today:%A}, {today:%B} {today.day}, {today.year}, from Beta Record.xlsx. Private: it names testers.</p>{how}</header>
<section class="needs"><h2>Needs you</h2>{needs_html}</section>
{thoughts_html}
{done_html}
<section><h2>Testers</h2>{grid(['Name', 'Status', 'Milestone', 'Last weekly report', 'Last heard from', 'Next step'], tbody, 'No testers in the record.')}{legend}</section>
<section><h2>Grant: late or due in the next {SOON_DAYS} days</h2>{grid(['Due', 'Task', 'Who', 'Waiting on'], sbody, 'Nothing due.')}
<p class="muted">{later} more grant {"task is" if later == 1 else "tasks are"} due after that. They are in the record.</p></section>
<div class="pair">
<section><h2>Decisions still open</h2>{grid(['Needed by', 'Question'], dbody, 'None.')}</section>
<div><section><h2>Grant progress</h2><ul class="kv">{''.join(phases)}</ul></section>
<section><h2>Money</h2><ul class="kv">{money}</ul></section></div></div>
<section><h2>Paid services</h2>{vnote}{grid(['Service', 'How our connection stands', 'Price the app uses', 'Published price', 'What it keeps', 'Our recommendation'], vbody, 'No services in the record.')}</section>
<section><h2>What was done lately</h2>{grid(['Date', 'Who', 'What'], lbody, 'Nothing logged yet.')}</section>
<section><h2>Tester contacts</h2>{grid(['Name', 'Status', 'Started', 'Email', 'Helper'], tcbody, 'No testers in the record.')}
<p class="muted">Started is the day the welcome email went out.</p></section>
<section><h2>USSAAC contacts</h2>{grid(['Name', 'Role', 'Email', 'Phone'], ucbody, 'No USSAAC contacts in the record.')}</section>
</main>{'<script>' + JS + '</script>' if live else ''}</body></html>'''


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
.needs,.thoughts{border-left:5px solid var(--head)}ol{margin:0;padding-left:24px}ol li{padding:8px 0}ol li+li{border-top:1px solid var(--line)}
.what{font-weight:600}.why{max-width:85ch}.meta,.more{font-size:14px;color:var(--mute)}.more{list-style:none;margin-left:-24px}
.late{color:var(--late);font-weight:700}.near{color:var(--near);font-weight:700}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:15px}
th{text-align:left;font-size:13px;color:var(--mute);font-weight:600;padding:4px 12px 6px 0;border-bottom:1px solid var(--line);white-space:nowrap}
td{padding:8px 12px 8px 0;border-bottom:1px solid var(--line);vertical-align:top}tr:last-child td{border-bottom:0}td:first-child{white-space:nowrap}
.one{white-space:nowrap}.device{white-space:normal;max-width:170px;font-size:13px}
.chip{display:inline-block;padding:1px 9px;border-radius:99px;font-size:13px;white-space:nowrap;background:var(--off);color:var(--offk)}
.st-active{background:var(--on);color:var(--onk)}.st-quiet,.st-signed-up,.st-not-signed-up,.st-interested{background:var(--wait);color:var(--waitk)}
.pair{display:grid;grid-template-columns:3fr 2fr;gap:0 18px}@media (max-width:760px){.pair{grid-template-columns:1fr}}
.legend{margin-top:18px;font-size:14px}.legend h3{font-size:15px;margin:0 0 6px}.legend p{margin:8px 0 0}
.kv{list-style:none;margin:0;padding:0}.kv li{display:flex;justify-content:space-between;gap:16px;padding:5px 0;border-bottom:1px solid var(--line)}.kv li:last-child{border:0}
.num{font-variant-numeric:tabular-nums;white-space:nowrap}
.how{margin:14px 0 0;max-width:85ch}.warn{border-left:4px solid var(--near);padding-left:12px}
.act{margin-top:6px;font-size:15px;white-space:normal}.bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}
.donebox{display:inline-flex;align-items:center;gap:7px;min-height:32px;cursor:pointer}.donebox input{width:19px;height:19px;margin:0;accent-color:var(--head)}
.small{font:inherit;font-size:14px;min-height:32px;padding:3px 12px;border:1px solid var(--mute);border-radius:6px;background:var(--card);color:var(--ink);cursor:pointer}
.small:hover{background:var(--off)}.main{background:var(--head);border-color:var(--head);color:var(--card)}.main:hover{background:var(--head)}
.link{font:inherit;background:none;border:0;padding:0;color:var(--head);text-decoration:underline;cursor:pointer}
:focus-visible{outline:3px solid var(--near);outline-offset:2px}
.act form{margin-top:8px;max-width:640px}.act form label{display:block;font-size:14px;color:var(--mute)}
textarea{display:block;width:100%;margin:4px 0 8px;padding:8px 10px;font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--mute);border-radius:6px}
.thread{list-style:none;margin:6px 0 0;padding:0;max-width:640px}.thread li{padding:6px 10px;margin-bottom:6px;border-radius:6px;background:var(--off);font-size:15px}
.thread .claude{background:var(--on)}.by{display:block;font-size:13px;color:var(--mute)}.claude .by{color:var(--onk)}.said{white-space:pre-wrap;overflow-wrap:anywhere}
.state{font-size:14px;color:var(--mute)}.state.bad{color:var(--late);font-weight:700}.isdone .what,.isdone .why{opacity:.55}.isdone .what{text-decoration:line-through}
.plain{list-style:none;margin:0;padding:0}.plain li{padding:8px 0}.plain li+li{border-top:1px solid var(--line)}
details{margin-top:8px}summary{cursor:pointer;color:var(--head);padding:6px 0}
@media print{.bar,.act form{display:none}body{background:#fff;font-size:12px}section{break-inside:avoid}}
'''

JS = r'''
const say = (act, text, bad) => { const s = act.querySelector('.state'); s.textContent = text; s.classList.toggle('bad', !!bad); };
async function send(act, body) {
  let r, j;
  try {
    r = await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Beta-Desk': '1' },
      body: JSON.stringify({ id: act.dataset.id, title: act.dataset.title, ...body }) });
    j = await r.json();
  } catch { throw new Error('Not saved. Open the page again with \u201cOpen Beta at a Glance\u201d, then try once more.'); }
  if (!r.ok) throw new Error('Not saved. ' + j.error);
  act.querySelector('.thread').innerHTML = j.thread;
  return j;
}
const draftKey = act => 'draft:' + act.dataset.id;
for (const act of document.querySelectorAll('.act')) {
  const form = act.querySelector('form'), box = act.querySelector('textarea'), open = act.querySelector('[data-open]');
  // What was being typed is kept in the browser until it is saved, in case the page is closed.
  box.value = localStorage.getItem(draftKey(act)) || '';
  if (box.value) { form.hidden = false; say(act, 'This note isn\u2019t saved yet.', true); }
  box.oninput = () => localStorage.setItem(draftKey(act), box.value);
  open.onclick = () => { form.hidden = false; box.focus(); };
  act.querySelector('[data-cancel]').onclick = () => {
    box.value = ''; localStorage.removeItem(draftKey(act)); form.hidden = true; say(act, ''); open.focus(); };
  form.onsubmit = async ev => {
    ev.preventDefault();
    if (!box.value.trim()) { box.focus(); return; }
    const b = form.querySelector('[type=submit]'); b.disabled = true; say(act, 'Saving\u2026');
    try {
      await send(act, { action: 'note', text: box.value });
      box.value = ''; localStorage.removeItem(draftKey(act)); form.hidden = true; say(act, 'Note saved.'); open.focus();
    } catch (err) { say(act, err.message, true); }
    b.disabled = false;
  };
  const done = act.querySelector('[data-done]');
  if (done) done.onchange = async () => {
    const want = done.checked; done.disabled = true; say(act, 'Saving\u2026');
    try {
      await send(act, { action: 'done', value: want });
      act.closest('[data-item]').classList.toggle('isdone', want);
      say(act, want ? 'Saved. Marked done.' : 'Saved. Not done.');
    } catch (err) { done.checked = !want; say(act, err.message, true); }
    done.disabled = false;
  };
  // Edit and Delete on each of Ken's notes (Ken, December 12 2026). Editing happens in
  // place, so the note keeps its spot in the conversation with Claude.
  act.addEventListener('click', async ev => {
    const d = ev.target.dataset || {};
    if (d.delete) {
      const text = ev.target.closest('li').querySelector('.said').textContent;
      const short = text.length > 80 ? text.slice(0, 80) + '…' : text;
      if (!confirm('Delete this note?\n\n“' + short + '”')) return;
      say(act, 'Deleting…');
      try { await send(act, { action: 'delete', at: d.delete }); say(act, 'Note deleted.'); }
      catch (err) { say(act, err.message, true); }
      return;
    }
    if (!d.edit) return;
    const li = ev.target.closest('li'), said = li.querySelector('.said');
    if (li.querySelector('.editing')) return;
    const f = document.createElement('form');
    f.className = 'editing';
    f.innerHTML = '<label>Change your note<textarea rows="4" maxlength="4000"></textarea></label>'
      + '<div class="bar"><button type="submit" class="small main">Save</button>'
      + '<button type="button" class="small" data-stop>Cancel</button></div>';
    const t = f.querySelector('textarea');
    t.value = said.textContent;
    said.hidden = true; li.appendChild(f); t.focus();
    f.querySelector('[data-stop]').onclick = () => { f.remove(); said.hidden = false; ev.target.focus(); };
    f.onsubmit = async e2 => {
      e2.preventDefault();
      if (!t.value.trim()) { say(act, 'The note is empty. Use Delete to take it away.', true); t.focus(); return; }
      const b = f.querySelector('[type=submit]'); b.disabled = true; say(act, 'Saving…');
      try { await send(act, { action: 'edit', at: d.edit, text: t.value }); say(act, 'Note changed.'); }
      catch (err) { say(act, err.message, true); b.disabled = false; }
    };
  });
}
'''

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--today', type=dt.date.fromisoformat, default=dt.date.today())
    a = ap.parse_args()
    said = load()
    page = build(read_record(), a.today, said)
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write(page)
    print('Wrote', OUT)
    if open_items(said):
        print('Ken has marked or written things Claude has not dealt with: run answers.py')
