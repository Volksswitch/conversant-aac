"""One-off document sync, November 27 2026 (0.15.31 to 0.15.33).

Spacing in millimeters ("Your tablet"), "Save keyguard design" replacing Screen
Openings and the Title Bar Height box, and the iPhone's Home Screen listening
measurement. Edits go through docx_safe, which refuses a file Word would reject.

Usage: python scripts/doc-generators/sync-2026-11-27-keyguard.py
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import docx_safe as ds

DOCS = os.path.join(os.path.dirname(__file__), '..', '..', 'Documents')
TODAY = 'November 27, 2026'


def path(name):
    return os.path.join(DOCS, 'Conversant AAC %s.docx' % name)


def para_starting(doc, start):
    hits = [p for p in ds.body_paragraphs(doc) if p.text.strip().startswith(start)]
    if len(hits) != 1:
        raise LookupError('%d paragraphs start with %r' % (len(hits), start[:60]))
    return hits[0]


def set_starting(doc, start, text):
    p = para_starting(doc, start)
    ds.set_para_text(p._element, text, format_from='plain')
    return p.text


def sub(doc, old, new):
    """Substring replace; inside one run when possible, else the whole paragraph."""
    try:
        ds.sub_in_run(doc, old, new)
    except ds.DocxIntegrityError:
        hits = [p for p in ds.body_paragraphs(doc) if old in p.text]
        if len(hits) != 1:
            raise
        ds.set_para_text(hits[0]._element, hits[0].text.replace(old, new), format_from='plain')


def insert_after_start(doc, start, text):
    p = para_starting(doc, start)
    return ds.insert_para_after(doc, p.text, text)


# --- shared manual text --------------------------------------------------------

INTRO = ('Use this tab when you’re having a keyguard made. Settle your layout first. Any '
         'change to these settings, to the button spacing or to the layout moves the button '
         'openings, so a keyguard made before the change won’t fit.')

TABLET = ('“Your tablet” — choose your tablet from the list. It’s the same list the '
          'Volksswitch keyguard designer uses. A line underneath then says whether this '
          'screen matches it. If your device isn’t listed, choose “My tablet isn’t listed '
          '(measure the screen)”. Hold a credit card against the screen, stretch the bar with '
          'the slider until it’s as long as the card’s short side, and tap “Save this '
          'measurement”.')
MEASURE_AGAIN = ' If you later change the size setting in your display settings, measure again.'

READINGS = ('Once your tablet is chosen, each spacing slider shows the distance it sets, in '
            'millimeters and in screen pixels, as you move it. “Button spacing” on the Screen '
            'Layout tab shows it too. Until then they show screen pixels only.')

EDGE_NOTE = (' It’s measured from the edge of the app’s window, so it’s the distance from '
             'the screen’s edge only when Conversant fills the screen.')

SAVE_COMMON = ('When everything is set, tap “Save keyguard design”. It saves a file that the '
               'Volksswitch keyguard designer opens directly, with your tablet, which way the '
               'screen is turned, and the position and size of every button already filled in. '
               'The file is named for your tablet and the date, such as “%s - Conversant '
               'keyguard - 2026-11-27.json”. %s The button stays grayed out until you’ve chosen '
               'your tablet and it matches this screen, or you’ve measured the screen.')

NESTED_OLD = 'on the Keyguard Design tab, Title Bar Height and “Generate Screen Openings” sit inside “Screen openings”.'
NESTED_NEW = 'on the Screen Layout tab, “Button spacing” sits inside “Gaps between buttons”.'

SPACING_NOTE = (' Once you’ve chosen your tablet on the Keyguard Design tab (Section 6.10), the '
                'slider also shows the gap in millimeters.')


def manual_common(doc, slider_cell_start, backup_old, backup_new):
    sub(doc, NESTED_OLD, NESTED_NEW)
    ds.append_run(doc, 'Sets the gap between buttons — and the padding around the outside',
                  SPACING_NOTE)
    sub(doc, backup_old, backup_new)


def keyguard_section(doc, measure_again, save_where, example, fill_screen):
    """Rewrite section 6.10 around the existing slider paragraphs."""
    set_starting(doc, 'Three sliders adjust spacing for a physical keyguard.', INTRO)
    ds.insert_para_after(doc, INTRO, READINGS)
    ds.insert_para_after(doc, INTRO, TABLET + (MEASURE_AGAIN if measure_again else ''))
    ds.append_run(doc, '“Screen edge margin” — insets the whole app', EDGE_NOTE)
    save = SAVE_COMMON % (example, save_where)
    set_starting(doc, 'For users with a physical keyguard', save)
    return save


def windows():
    doc = ds.open_doc(path('User Manual (Windows Chromebook Mac)'))
    manual_common(doc, None,
                  'how much of the screen each part gets, and how the response options are arranged. The app tells you which.',
                  'how much of the screen each part gets, how the response options are arranged, and which tablet you chose on the Keyguard Design tab. The app tells you which.')
    save = keyguard_section(doc, True,
                            'With a data folder chosen it goes into the folder; otherwise your browser saves it. Give it to whoever is making your keyguard.',
                            'Surface Pro 7', None)
    set_starting(doc, 'Before you take the screenshot, set the Windows taskbar',
                 'Conversant must fill the screen when you save the design, or every opening '
                 'lands in the wrong place. The app works out the space above it by assuming '
                 'nothing sits below it. Turn on “Use the whole screen” on the General tab. Or '
                 'maximize the window and set whatever sits at the bottom of the screen to hide '
                 'itself. On Windows that’s the taskbar (right-click the taskbar → Taskbar '
                 'settings → Automatically hide the taskbar). On a Mac it’s the Dock, and on a '
                 'Chromebook the shelf.')
    ds.set_last_updated(doc, TODAY)
    ds.save(doc, path('User Manual (Windows Chromebook Mac)'))


def ipad():
    doc = ds.open_doc(path('User Manual (iPad)'))
    manual_common(doc, None,
                  'how much of the screen each part gets, and how the response options are arranged. The app tells you which.',
                  'how much of the screen each part gets, how the response options are arranged, and which tablet you chose on the Keyguard Design tab. The app tells you which.')
    save = keyguard_section(doc, False,
                            'Choose “Save to Files” in the sheet that appears, then give the file to whoever is making your keyguard.',
                            'iPad 10th generation', None)
    ds.insert_para_after(doc, save,
                         'Run Conversant from your Home Screen when you save the design. In a '
                         'Safari tab, Safari’s own bars sit around the page and the openings '
                         'would land in the wrong place, so a keyguard can’t be designed for '
                         'Conversant in Safari.')
    sub(doc, 'and “Screen Openings.txt” from the Keyguard Design tab', 'and keyguard designs from the Keyguard Design tab')
    sub(doc, 'apart from the screen openings file.', 'apart from keyguard designs, whose names include “Conversant keyguard”.')
    ds.set_last_updated(doc, TODAY)
    ds.save(doc, path('User Manual (iPad)'))


def android():
    doc = ds.open_doc(path('User Manual (Android)'))
    manual_common(doc, None,
                  'how the response options are arranged, and the screen orientation. The app tells you which.',
                  'how the response options are arranged, the screen orientation, and which tablet you chose on the Keyguard Design tab. The app tells you which.')
    keyguard_section(doc, True,
                     'With a data folder chosen it goes into the folder; otherwise your browser saves it. Give it to whoever is making your keyguard.',
                     'Samsung Galaxy Tab S9', None)
    set_starting(doc, 'The app works out the screenshot size it expects',
                 'Turn on “Use the whole screen” on the General tab before you save the design, '
                 'or every opening lands in the wrong place. The app works out the space above '
                 'it by assuming nothing sits below it, and without it the row of Android '
                 'buttons at the bottom of the screen would be counted as if it were above the '
                 'app.')
    ds.set_last_updated(doc, TODAY)
    ds.save(doc, path('User Manual (Android)'))


def product_overview():
    doc = ds.open_doc(path('Product Overview'))
    ds.append_run(doc, 'A guiding principle of the design is spatial stability',
                  ' To help with having one made, the Keyguard Design tab shows each spacing '
                  'setting in millimeters for the user’s tablet, and saves a design file that '
                  'the Volksswitch keyguard designer opens directly.')
    ds.set_last_updated(doc, TODAY)
    ds.save(doc, path('Product Overview'))


def architecture():
    doc = ds.open_doc(path('Architecture Overview'))
    sub(doc, 'It was measured to deliver nothing at all in an iPad Home Screen app, and in Chrome and Edge on iPad.',
        'It was measured to deliver nothing at all in an iPad Home Screen app, and in Chrome and Edge on iPad. An iPhone’s Home Screen app does hear with it (iOS 27, November 2026), so only the iPad is warned there.')
    sub(doc, 'and mouse-extras.js (the right mouse button and the wheel press).',
        'mouse-extras.js (the right mouse button and the wheel press); and screen-measure.js, tablets.js, keyguard-design.js and keyguard-defaults.js (millimeters for the spacing settings, and the keyguard design file).')
    set_starting(doc, 'Keyguard Design: the screen-edge margin',
                 'Keyguard Design: “Your tablet”, chosen from the keyguard designer’s own list '
                 '(tablets.js, generated from the designer) or measured against a credit card, '
                 'so every spacing setting can show its distance in millimeters '
                 '(screen-measure.js). Below it, the screen-edge margin and the keyboard and '
                 'transcript separation controls open space around and between regions '
                 'without moving the dock. “Save keyguard design” writes a settings file the '
                 'keyguard designer opens directly (keyguard-design.js). The bar above the app '
                 'is worked out as the screen’s height less the app’s, so the design is right '
                 'only when Conversant fills the screen. What resizes the touch-target grid '
                 'itself is on the Screen Layout tab.')
    ds.set_last_updated(doc, TODAY)
    ds.save(doc, path('Architecture Overview'))


def backup_compatibility():
    doc = ds.open_doc(path('Backup Compatibility'))
    sub(doc, 'how the response options are arranged, and on an Android phone or tablet the screen orientation.',
        'how the response options are arranged, which tablet you chose on the Keyguard Design tab, and on an Android phone or tablet the screen orientation.')
    sub(doc, 'so generate the openings again on the device you are actually using.',
        'so choose your tablet and save a new keyguard design on the device you are actually using.')
    ds.set_last_updated(doc, TODAY)
    ds.save(doc, path('Backup Compatibility'))


def ipad_measurements():
    doc = ds.open_doc(path('iPad Platform Measurements'))
    p = para_starting(doc, 'A related fault on a borrowed iPhone in a Safari tab')
    ds.insert_para_after(doc, p.text,
                         'The device’s own hearing on an iPhone, November 26 2026. On iOS 27, in a '
                         'Home Screen app, it heard 42 pieces of speech in one conversation. An '
                         'iPad on the latest iPadOS still heard nothing in a Home Screen app. '
                         '[MEASURED] So an iPhone’s Home Screen app is no longer warned that '
                         'listening may not work, and the iPad keeps the warning.')
    ds.set_last_updated(doc, TODAY)
    ds.save(doc, path('iPad Platform Measurements'))


if __name__ == '__main__':
    for fn in (windows, ipad, android, product_overview, architecture,
               backup_compatibility, ipad_measurements):
        fn()
        print('done:', fn.__name__)
