"""Sync of December 1 2026: the three User Manuals' keyguard sections.

Button spacing moved from the Screen Layout tab to the Keyguard Design tab ("Gaps
between buttons", after "Spacing"), is now set in millimeters from 0 to 5, and starts
at 2 mm on a new install or after a reset. The tab shows Ken's keyguard minimums.

Ken asked that the manuals describe making a keyguard as a procedure: set up the
screen, set the spacing and gaps to at least the minimums (larger gives more surface to
rest a hand on), tap "Save keyguard design", then send the file with the case
opening's height, width and corner radius to whoever designs and prints the keyguard,
plus a screenshot and a link to the case if possible.

Also from this cycle: the API key Test now says when the key is fine but the
connection was refused (usually a VPN).

Usage: python sync-2026-12-01-keyguard.py <manual.docx> [...]
"""
import copy
import sys

sys.stdout.reconfigure(encoding='utf-8')
import docx_safe as D
from docx.oxml.ns import qn

DATE = 'December 1, 2026'

OLD_INTRO = ('Use this tab when you’re having a keyguard made. Settle your layout first. '
             'Any change to these settings, to the button spacing or to the layout moves '
             'the button openings, so a keyguard made before the change won’t fit.')
NEW_INTRO = ('Use this tab when you’re having a keyguard made. Making one takes four '
             'steps, in this order. Any change to the layout or to these settings '
             'afterwards moves the button openings, so a keyguard made before the change '
             'won’t fit.')

STEPS = [
    ('Set up the screen.',
     ' Choose where the keyboard sits and which layout it uses (Express Panel and '
     'Keyboard tab, Section 7.3), then how the response options are arranged and how '
     'much of the screen each area gets (Screen Layout tab, Section 6.4). The keyguard '
     'is made to match this layout.'),
    ('Set the spacing.',
     ' On this tab, choose your tablet first, so each spacing setting shows millimeters. '
     'Then set the spacing and the gaps between buttons to at least these values, which '
     'the tab also shows: a screen edge margin that, added to the distance from the edge '
     'of the case opening to the edge of the screen, comes to at least 7 mm; keyboard '
     'separation of at least 2 mm; and button spacing of at least 2 mm. Larger values '
     'give the keyguard more surface to rest your hands on.'),
    ('Save the design.',
     ' Tap “Save keyguard design”. It saves a file for the keyguard designer, described '
     'below.'),
    ('Send it to your keyguard maker.',
     ' Send the file to the person who will design and 3D-print your keyguard, with the '
     'height, width and corner radius of the opening in your tablet’s case. A screenshot '
     'of Conversant running on your tablet and a link to where the case can be bought '
     'help too.'),
]

OLD_MM = ('Once your tablet is chosen, each spacing slider shows the distance it sets, in '
          'millimeters and in screen pixels, as you move it. “Button spacing” on the '
          'Screen Layout tab shows it too. Until then they show screen pixels only.')
NEW_MM = ('Once your tablet is chosen, each spacing slider shows the distance it sets, in '
          'millimeters and in screen pixels, as you move it. Until then they show screen '
          'pixels only, and button spacing, which is set in millimeters, is only '
          'approximate.')

EDGE_PREFIX = '“Screen edge margin” — insets the whole app'
BUTTON_SPACING = ('“Button spacing”, in the “Gaps between buttons” section — the gap '
                  'between buttons, and around the outside of the screen, from none to '
                  '5 mm. It’s also the width of the bars between the openings in a '
                  'keyguard. A new install starts at 2 mm, and “Reset spacing to default” '
                  'puts it back to 2 mm without touching the other settings on this tab.')

OLD_SAVE = 'When everything is set, tap “Save keyguard design”. It saves a file'
NEW_SAVE = '“Save keyguard design” saves a file'

KEYGUARD_USE = 'make sure your Settings → Express Panel and Keyboard layout matches the holes'
KEYGUARD_USE_ADD = ' To have a keyguard made, follow the four steps in Section 6.10.'

OLD_TEST = 'tells you whether the key is working or was rejected.'
NEW_TEST = ('tells you whether the key is working or was rejected. If the key is fine but '
            'Anthropic won’t accept the connection from where you are, it says so; this '
            'usually happens when a VPN is on.')


def para(doc, startswith):
    return D._one([p for p in D.body_paragraphs(doc) if p.text.strip().startswith(startswith)],
                  startswith[:50])


def add_step_after(anchor_el, template_el, lead, body):
    """A numbered step: the template's paragraph properties (its list), a bold lead, then
    plain text. fix-docx-lists.py gives the run of steps its own numbering afterwards."""
    new = anchor_el.makeelement(qn('w:p'), {})
    ppr = template_el.find(qn('w:pPr'))
    if ppr is not None:
        new.append(copy.deepcopy(ppr))
    for text, bold in ((lead, True), (body, False)):
        r = new.makeelement(qn('w:r'), {})
        if bold:
            rpr = r.makeelement(qn('w:rPr'), {})
            rpr.append(rpr.makeelement(qn('w:b'), {}))
            r.append(rpr)
        D._set_run_text(r, text)
        new.append(r)
    anchor_el.addnext(new)
    return new


def sync(path):
    doc = D.open_doc(path)
    D.delete_row(doc, 'Button spacing')
    intro = D.replace_text(doc, OLD_INTRO, NEW_INTRO)
    template = para(doc, 'Tap “Test”')._element   # a numbered step elsewhere in the manual
    anchor = intro._element
    for lead, body in STEPS:
        anchor = add_step_after(anchor, template, lead, body)
    D.replace_text(doc, OLD_MM, NEW_MM)
    edge = para(doc, EDGE_PREFIX)
    D.insert_para_after(doc, edge.text, BUTTON_SPACING)
    D.sub_in_run(doc, OLD_SAVE, NEW_SAVE)
    D.append_run(doc, KEYGUARD_USE, KEYGUARD_USE_ADD)
    D.sub_in_run(doc, OLD_TEST, NEW_TEST)
    D.set_last_updated(doc, DATE)
    D.save(doc, path)
    print('synced', path)


if __name__ == '__main__':
    for p in sys.argv[1:]:
        sync(p)
