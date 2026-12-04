"""Publish the user-facing documents to volksswitch.org - the last step of "sync docs".

    python scripts/wordpress/publish-documents.py            # show what would change
    python scripts/wordpress/publish-documents.py --apply    # do it, and delete the old PDFs
    python scripts/wordpress/publish-documents.py --apply --keep-old   # leave old PDFs
    python scripts/wordpress/publish-documents.py --apply --force   # ignore the dates
    python scripts/wordpress/publish-documents.py --apply --force --only "User Manual"
                                    # only documents whose file name contains the text

For every document in user-documents.json whose "Last updated" date differs from the
one already published (or that has never been published): export a fresh PDF through
Word, upload it into the "Conversant AAC > Documents" media folder, and point the page
at it. Then rebuild the page's two-column table (name linked to its PDF, date as it
appears in the document's byline) and save the page if it changed.

WHY CHANGE-DETECTION IS BY THE BYLINE DATE. The byline is updated on every sync, so an
unchanged date means an unchanged document. Re-uploading everything each time would
leave a new copy of every PDF in the media library per sync and change every link.

OLD PDFS ARE DELETED, LAST (Ken, November 8 2026: "These documents can always be
regenerated from their backup equivalents"). Once the page points at the new copies and
the list is saved, each replaced PDF is deleted through old_copies.py, which keeps any
file the list still uses or any page or post still links to. Deleting media is
permanent (the library has no bin), which is why it runs only after everything else
has succeeded, and only with --apply. --keep-old leaves the old copies in place.

FIXED ADDRESSES (Ken, December 4 2026). Every publish gives a PDF a new address, so
nothing outside the documents page may link straight to one: the Beta Test Plan page
the welcome emails link to was still the August text in December, and Known Issues was
still opening October's Guardrails. A document with "fixedPage" in user-documents.json
gets its own short page at that address, with a button that opens the current PDF, and
this script rewrites it whenever the PDF changes. LINK TO THAT PAGE, NEVER TO THE PDF.
To link to another document, add "fixedPage" and "fixedIntro" to its entry and run
this. Never change a fixedPage once something links to it. "check site links" reports
any link straight to a PDF.

ORDER MATTERS, and it is chosen so a failure can never leave the page half-updated:
every upload happens first; the pages are written at the end; the local list is
saved only after the page writes succeeded. The link check runs last of all, and ends
the run with an error if it finds a broken link or a link straight to a PDF.

Credentials: .wordpress-credentials at the project root (git-ignored).
"""
import datetime, html, importlib.util, json, os, re, subprocess, sys

from wp import ROOT, call
from old_copies import delete_old

LIST = os.path.join(os.path.dirname(__file__), 'user-documents.json')
DOCS = os.path.join(ROOT, 'Documents')
EXPORT = os.path.join(ROOT, 'scripts', 'doc-generators', 'export-pdf.ps1')

spec = importlib.util.spec_from_file_location('stamp', os.path.join(ROOT, 'scripts', 'doc-generators', 'stamp-doc-dates.py'))
stamp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stamp)

def long_date(d):
    return f'{d:%B} {d.day}, {d.year}'


def pdf_name(docx):
    stem = os.path.splitext(docx)[0]
    return re.sub(r'-+', '-', re.sub(r'[^A-Za-z0-9]+', '-', stem)).strip('-') + '.pdf'


def build_table(docs):
    rows = ''.join(
        f'<tr><td><a href="{html.escape(d["url"])}">{html.escape(d["title"])}</a></td>'
        f'<td>{long_date(datetime.date.fromisoformat(d["date"]))}</td></tr>'
        for d in docs if d.get('url'))   # a listed document not yet uploaded has no link
    return ('<!-- wp:paragraph -->\n<p>Looking for a quick answer? See the <a href="https://volksswitch.org/index.php/conversant-faq/">frequently asked questions</a>.</p>\n<!-- /wp:paragraph -->\n\n'
            '<!-- wp:paragraph -->\n<p>These Conversant AAC documents are available as downloadable PDF files:</p>\n<!-- /wp:paragraph -->\n\n'
            '<!-- wp:table -->\n<figure class="wp-block-table"><table><thead><tr><th>Document</th><th>Last updated</th></tr></thead>'
            f'<tbody>{rows}</tbody></table></figure>\n<!-- /wp:table -->')


def build_fixed_page(d):
    title = html.escape(d['title'])
    return (f'<!-- wp:paragraph -->\n<p>{html.escape(d["fixedIntro"])}</p>\n<!-- /wp:paragraph -->\n\n'
            '<!-- wp:buttons -->\n<div class="wp-block-buttons"><!-- wp:button -->\n'
            '<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" '
            f'href="{html.escape(d["url"])}">Open the {title} (PDF)</a></div>\n'
            '<!-- /wp:button --></div>\n<!-- /wp:buttons -->\n\n'
            f'<!-- wp:paragraph -->\n<p>Last updated {long_date(datetime.date.fromisoformat(d["date"]))}. '
            'This page always has the current version.</p>\n<!-- /wp:paragraph -->\n\n'
            '<!-- wp:paragraph -->\n<p>The manuals and other guides are on the '
            '<a href="https://volksswitch.org/index.php/conversant-documents/">Conversant Documents</a> page.</p>\n'
            '<!-- /wp:paragraph -->')


def update_fixed_pages(docs, apply):
    for d in docs:
        slug = d.get('fixedPage')
        if not slug or not d.get('url'):
            continue
        content = build_fixed_page(d)
        found = call('GET', f'/wp/v2/pages?slug={slug}&context=edit&status=publish,draft,private,pending,future')
        if found and found[0]['status'] == 'publish' and found[0]['content']['raw'].strip() == content.strip():
            print(f'  {slug}: already up to date.')
        elif not apply:
            print(f'  {slug}: would be {"rewritten" if found else "created"}. Run with --apply.')
        else:
            where = f'/wp/v2/pages/{found[0]["id"]}' if found else '/wp/v2/pages'
            p = call('POST', where, {'title': d['title'], 'slug': slug, 'status': 'publish', 'content': content})
            if p['slug'] != slug:
                raise SystemExit(f'WordPress gave the page the address "{p["slug"]}", not "{slug}". '
                                 'Something else has that address; fix it before anything links there.')
            print(f'  FIXED PAGE {"UPDATED" if found else "CREATED"} {p["link"]}')


def main():
    apply = '--apply' in sys.argv
    force = '--force' in sys.argv
    # --only <text>: limit to documents whose file name contains the text. A sync of
    # some documents must not publish others that were edited the same day and
    # deliberately left unpublished (October 6 2026).
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
    cfg = json.load(open(LIST, encoding='utf-8'))
    docs = cfg['documents']
    replaced, plan = [], []

    for d in docs:
        if only and only.lower() not in d['file'].lower():
            continue
        path = os.path.join(DOCS, d['file'])
        # A document marked noByline has no date printed on it on purpose (the Partner
        # Card: a date would print on the card itself), so its file date stands in.
        said = (datetime.date.fromtimestamp(os.path.getmtime(path)) if d.get('noByline')
                else stamp.byline_date(path))
        if said is None:
            raise SystemExit(f'No "Last updated" date found in {d["file"]} - fix the byline first.')
        # ⚠ THE DATE CANNOT SEE A SECOND CHANGE ON THE SAME DAY. The byline is the
        # change signal, so a document edited twice in one day looks unchanged after the
        # first publish - which is exactly what happened on September 25 2026, when a
        # later pass touched all 13 after they had already gone out. --force republishes
        # the whole list regardless.
        if not force and d.get('mediaId') and d.get('date') == said.isoformat():
            continue
        plan.append((d, said, path))

    for d, said, _ in plan:
        print(f'  {"NEW" if not d.get("mediaId") else "UPDATE"}  {d["title"]}: {d.get("date")} -> {said}')

    if apply:
        for d, said, path in plan:
            r = subprocess.run(['powershell', '-ExecutionPolicy', 'Bypass', '-File', EXPORT, path], capture_output=True, text=True)
            print(r.stdout.rstrip())
            if r.returncode != 0:
                raise SystemExit(f'PDF export failed for {d["file"]}; nothing has been published.')
            pdf = os.path.splitext(path)[0] + '.pdf'
            # ⚠ A FORM UPLOAD, NOT A RAW BODY. The host's firewall answers 406 to a raw
            # upload with a Content-Disposition header (measured Sep 14 2026, with every
            # User-Agent and filename form tried) and lets multipart/form-data through.
            boundary = 'ConversantBoundary7f3a9c'
            with open(pdf, 'rb') as f:
                body = (f'--{boundary}\r\nContent-Disposition: form-data; name="file"; '
                        f'filename="{pdf_name(d["file"])}"\r\nContent-Type: application/pdf\r\n\r\n'
                        ).encode() + f.read() + f'\r\n--{boundary}--\r\n'.encode()
            media = call('POST', '/wp/v2/media', body,
                         {'Content-Type': f'multipart/form-data; boundary={boundary}'})
            call('POST', f'/wp/v2/media/{media["id"]}', {
                'title': 'Conversant AAC ' + d['title'], 'media_folder': [cfg['mediaFolder']]})
            if d.get('mediaId'):
                replaced.append((d['title'], d['mediaId'], d['url']))
            d.update(date=said.isoformat(), mediaId=media['id'], url=media['source_url'])
            print(f'  UPLOADED {media["source_url"]}')

    page = call('GET', f'/wp/v2/pages?slug={cfg["page"]}&context=edit')[0]
    content = build_table(docs) if apply or not plan else None
    if content is None:
        print('Page not rebuilt in a dry run while documents are waiting to upload.')
    elif page['content']['raw'].strip() == content.strip():
        print('Page already up to date.')
    elif apply:
        call('POST', f'/wp/v2/pages/{page["id"]}', {'content': content})
        print(f'  PAGE UPDATED {page["link"]}')
    else:
        print('Page table would be rewritten. Run with --apply.')
    if content is not None:
        update_fixed_pages(docs, apply)

    if apply:
        with open(LIST, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(cfg, f, indent=2, ensure_ascii=False)
            f.write('\n')
    if replaced and apply and '--keep-old' not in sys.argv:
        delete_old([mid for _, mid, _ in replaced], apply=True)
    else:
        for title, mid, url in replaced:
            print(f'  OLD COPY LEFT IN MEDIA LIBRARY: {title} (id {mid}) {url}')
    if not plan:
        print('No documents changed.')
    if apply:
        # Part of publishing, not a step somebody has to remember (Ken, December 4 2026):
        # this is the moment PDF addresses change and old copies go.
        print('\nChecking the links on the Conversant pages, in the documents and in the beta emails...', flush=True)
        r = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'check-site-links.py'), '--conversant'])
        if r.returncode:
            raise SystemExit('\nThe documents are published, but the link check above found something to fix.')


main()
