"""Sync of December 1 2026: the design records and the remaining reader-facing documents.

The change window since the November 27 sync (6d4d34a) holds four app changes:
  0.15.34  the API key Test tells a rejected key (401) from a refused connection (403,
           usually a VPN)
  0.15.35  a replacement audio context that never starts counts as stopped, so the app
           reloads when idle; suggestions name the letters when spelling is the point
  0.15.36  button spacing moved to Keyguard Design, set in millimeters 0-5, 2 mm default

Only three documents describe any of those; the rest were reviewed against the window
and get only the byline date. The User Manuals are done by sync-2026-12-01-keyguard.py.

Usage: python sync-2026-12-01-design.py <Documents folder>
"""
import os
import sys

sys.stdout.reconfigure(encoding='utf-8')
import docx_safe as D

DATE = 'December 1, 2026'

EDITS = {
    'Conversant AAC Architecture Overview.docx': [
        ('sub', 'and draws no conclusion.',
         'and draws no conclusion. It tells a rejected key (a 401 answer) from a refused '
         'connection (a 403, usually a VPN; 0.15.34), so the user is not told to re-copy a '
         'key that works.'),
        ('sub', 'to resize them, plus the one button-spacing control.',
         'to resize them. The button-spacing control moved to the Keyguard Design tab in '
         '0.15.36.'),
        ('sub', 'open space around and between regions without moving the dock.',
         'open space around and between regions without moving the dock. After them, '
         '“Gaps between buttons” holds button spacing (0.15.36), stored in millimeters, 0 '
         'to 5 in tenths (buttonGapMm), so it means the same distance on every screen; a '
         'new install or a reset gets 2 mm. A value saved on the old slider (buttonGapPos, '
         'a position on a 0 to 1.4rem scale) is not converted, because converting needs the '
         'screen and any error would move every keyguard opening; it keeps its old size '
         'until the slider is moved. A settings bundle written before 0.15.36 with no '
         'spacing is pinned to the old flush gap (gapDefaultMm marks a bundle written under '
         'the new rule). The tab shows the keyguard minimums: screen edge margin plus the '
         'case gap at least 7 mm, keyboard separation and button spacing at least 2 mm.'),
        ('append', 'Audio that says it is running but isn’t (0.15.28)',
         ' Since 0.15.35 a replacement context that reads “running” while its clock is '
         'still at zero five seconds after it was first seen counts as stopped, so a '
         'replacement that never starts also leads to the reload.'),
    ],
    'Conversant AAC Response Option Guardrails.docx': [
        ('append', 'Response options are written the way words are said',
         ' The listener can’t see spelling either, so a difference only in spelling is '
         'said out loud: “Marc, with a C”, never “Everybody writes Mark” (0.15.35).'),
    ],
    'Conversant AAC Conversation Engine Design.docx': [
        ('sub', 'Everything must be sayable by a speech synthesizer;',
         'Everything must be sayable by a speech synthesizer, and a difference only in '
         'spelling is said out loud (“Marc, with a C”);'),
    ],
}

# Reviewed against the window: nothing in their scope changed. Byline date only.
REVIEWED = [
    'Conversant AAC Product Overview.docx',
    'Conversant AAC Backup Compatibility.docx',
    'Conversant AAC Beta Test Plan.docx',
    'Conversant AAC Beta Tester Responsibilities.docx',
    'Conversant AAC How Conversant Works.docx',
    'Conversant AAC Conversation Engine Overview.docx',
    'Conversant AAC Conversation Goals.docx',
    'Conversant AAC Conversation Review.docx',
    'Conversant AAC Express Panel Design.docx',
    'Conversant AAC Switch Access Design.docx',
    'Conversant AAC Switch Access Proposal.docx',
    'Conversant AAC Question Sessions Design.docx',
    'Conversant AAC Language Support Design.docx',
    'Conversant AAC Configuration Model.docx',
    'Conversant AAC UI-Design.docx',
    'Conversant AAC Continuous Partner Capture.docx',
    'Conversant AAC Keyboard Layout Options.docx',
    'Conversant AAC Layout Suggestions.docx',
    'Conversant AAC Security Review.docx',
    'Conversant AAC iPad Platform Measurements.docx',
    'Conversant AAC Practice Mode.docx',
    'Conversant AAC Conversation Flow.docx',
    'Conversant AAC Weekly Report Handling.docx',
    'Conversant AAC Color Schemes.docx',
    'Conversant AAC The Suggestion Layer.docx',
    'Conversant AAC Pragmatics.docx',
]


def run(folder):
    for name in list(EDITS) + REVIEWED:
        path = os.path.join(folder, name)
        doc = D.open_doc(path)
        for kind, a, b in EDITS.get(name, []):
            if kind == 'sub':
                D.sub_in_run(doc, a, b)
            else:
                D.append_run(doc, a, b)
        try:
            D.set_last_updated(doc, DATE)
        except LookupError as e:
            print('  no byline in', name, '-', e)
        D.save(doc, path)
        print('synced', name)


if __name__ == '__main__':
    run(sys.argv[1])
