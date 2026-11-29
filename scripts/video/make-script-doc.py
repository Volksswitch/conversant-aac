"""Make a video's script document from the video itself: every picture, in order,
with the time it appears, who speaks over it, and the words.

    python scripts/video/make-script-doc.py <steps.json> <out.docx> [--chapters <file>]
        [--title "..."] [--voices "..."]

<steps.json> is written beside the video by render-video.mjs, and points at the
pictures in the temporary work folder, so run this right after the render.
--chapters is a file of "m:ss  Title" lines (atia-chapters.txt); each heading goes
before the first picture that starts at or after its time.

Made for Ken's review of the ATIA video (November 29 2026): he comments in the
document, so it must match the video exactly, which is why it is built from what
the render recorded rather than from the video script's source.
"""
import argparse
import datetime
import io
import json
import re
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from PIL import Image

SPEAKERS = {'narrator': 'Narrator', 'user': 'Marc', 'barista': 'Barista', 'partner': 'Ramon'}
NAVY = RGBColor(0x1F, 0x3A, 0x5F)


def clock(seconds):
    s = int(seconds)
    return f'{s // 60}:{s % 60:02d}'


def field(run, code):
    """A Word field (PAGE, NUMPAGES) inside a run."""
    for kind, text in (('begin', None), (None, code), ('separate', None), (None, '1'), ('end', None)):
        if kind:
            el = OxmlElement('w:fldChar')
            el.set(qn('w:fldCharType'), kind)
        elif text == code:
            el = OxmlElement('w:instrText')
            el.set(qn('xml:space'), 'preserve')
            el.text = f' {code} '
        else:
            el = OxmlElement('w:t')
            el.text = text
        r = OxmlElement('w:r')
        r.append(el)
        run._r.getparent().append(r)


def picture_bytes(png):
    img = Image.open(png).convert('RGB')
    if img.width > 1280:
        img = img.resize((1280, round(img.height * 1280 / img.width)), Image.LANCZOS)
    out = io.BytesIO()
    img.save(out, 'JPEG', quality=82)
    out.seek(0)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('steps')
    ap.add_argument('out')
    ap.add_argument('--chapters')
    ap.add_argument('--title', default='Video Script')
    ap.add_argument('--voices', default='')
    a = ap.parse_args()

    data = json.loads(Path(a.steps).read_text(encoding='utf8'))
    steps = data['steps']
    chapters = []
    if a.chapters:
        for line in Path(a.chapters).read_text(encoding='utf8').splitlines():
            m = re.match(r'(\d+):(\d\d)\s+(.+?)(\s+\(ends [^)]*\))?\s*$', line)
            if m:
                chapters.append((int(m[1]) * 60 + int(m[2]), m[3]))

    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Inches(8.5), Inches(11)
    for side in ('left_margin', 'right_margin', 'top_margin', 'bottom_margin'):
        setattr(sec, side, Inches(1))
    normal = doc.styles['Normal']
    normal.font.name = 'Arial'
    normal.font.size = Pt(11)
    normal.element.rPr.rFonts.set(qn('w:eastAsia'), 'Arial')
    for name, size in (('Title', 26), ('Heading 1', 14)):
        st = doc.styles[name]
        st.font.name = 'Arial'
        st.font.size = Pt(size)
        st.font.color.rgb = NAVY
        # The built-in styles name a theme font, which outranks Arial; drop it.
        rf =st.element.rPr.find(qn('w:rFonts'))
        for k in ('w:asciiTheme', 'w:hAnsiTheme', 'w:eastAsiaTheme', 'w:cstheme'):
            if rf is not None and rf.get(qn(k)) is not None:
                del rf.attrib[qn(k)]

    today = datetime.date.today()
    month = today.strftime('%B %Y')
    footer = sec.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    lead = footer.add_run(f'Volksswitch.org | {month} | For internal use | Page ')
    lead.font.size = Pt(9)
    field(lead, 'PAGE')
    footer.add_run(' of ').font.size = Pt(9)
    field(lead, 'NUMPAGES')
    for r in footer._p.iter(qn('w:r')):
        rpr = r.find(qn('w:rPr'))
        if rpr is None:
            rpr = OxmlElement('w:rPr')
            r.insert(0, rpr)
            sz = OxmlElement('w:sz')
            sz.set(qn('w:val'), '18')
            rpr.append(sz)

    doc.add_paragraph(a.title, style='Title')
    by = doc.add_paragraph()
    by.add_run(f'Kenneth R. Hackbarth | Volksswitch.org | Last updated {today.strftime("%B")} {today.day}, {today.year}').font.size = Pt(10)
    intro = (f'This is every picture in the video "{Path(data["video"]).stem}", in order, with the words spoken '
             f'while it is on screen. The video runs {clock(round(data["seconds"]))}. Each entry gives the time the picture '
             'appears and who is speaking. Marc\'s voice also says his holding phrases, such as "I\'m thinking." '
             'The headings are the video\'s chapters.')
    doc.add_paragraph(intro)
    if a.voices:
        doc.add_paragraph(a.voices)

    pending = list(chapters)
    for n, s in enumerate(steps, 1):
        while pending and s['start'] + 0.001 >= pending[0][0]:
            doc.add_paragraph(pending.pop(0)[1], style='Heading 1').paragraph_format.keep_with_next = True
        who = SPEAKERS.get(s['speaker'], s['speaker']) if s['speaker'] else 'No speech'
        label = doc.add_paragraph()
        label.paragraph_format.space_after = Pt(2)
        label.paragraph_format.keep_with_next = True
        run = label.add_run(f'Picture {n}  |  {clock(s["start"])}  |  {who}')
        run.bold = True
        run.font.size = Pt(10)
        pic = doc.add_paragraph()
        pic.paragraph_format.space_after = Pt(2)
        pic.paragraph_format.keep_with_next = True
        pic.add_run().add_picture(picture_bytes(s['picture']), width=Inches(6.5))
        words = s['spoken'] or f'(Nothing is said. The picture stays on screen for {s["seconds"]:.1f} seconds.)'
        doc.add_paragraph(words).paragraph_format.space_after = Pt(6)
    if pending:
        raise SystemExit(f'STOPPING - no picture starts at or after chapter "{pending[0][1]}"')

    doc.save(a.out)
    print(f"{a.out}: {len(steps)} pictures, {clock(round(data['seconds']))}")


if __name__ == '__main__':
    main()
