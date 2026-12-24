/* Generates docPath("Conversant AAC Switch Interface Follow-Up Test Plan.docx") - what was
 * still open after Ken ran the Switch Interface Test Plan on December 24 2026.
 *
 * WHY THIS EXISTS. Ken, December 24 2026: "write up a brief test plan for what remains".
 * The open items are TODO.md, "Switch interface test plan, Ken's results".
 *
 * The .docx is the source of truth once the Result column is filled in. Re-running this
 * would discard the results; the overwrite guard in doc-paths.js refuses unless forced.
 *
 * Run: node generate-switch-interface-followup-test-plan-doc.js
 */
const { docPath } = require('./doc-paths');
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        Header, Footer, AlignmentType, LevelFormat,
        HeadingLevel, BorderStyle, WidthType, ShadingType, PageNumber } = require('docx');

const NAME = "Conversant AAC Switch Interface Follow-Up Test Plan.docx";
const TITLE = "Switch Interface Follow-Up Test Plan";
const PAGE_W = 12240;
const MARGIN = 1440;

const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border,
                  insideHorizontal: border, insideVertical: border };
const cellMargins = { top: 80, bottom: 80, left: 120, right: 120 };

const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, children: [new TextRun(text)] });
const para = (text) => new Paragraph({ spacing: { before: 0, after: 160 }, children: [new TextRun(text)] });
// The line before a table stays on the same page as the table.
const lead = (text) => new Paragraph({ keepNext: true, spacing: { before: 0, after: 160 }, children: [new TextRun(text)] });
const bullet = (label, text) => new Paragraph({
    numbering: { reference: "bullets", level: 0 },
    spacing: { before: 0, after: 80 },
    children: [new TextRun({ text: label, bold: true }), new TextRun(text)],
});
const gap = () => new Paragraph({ spacing: { before: 0, after: 160 }, children: [] });

function table(headers, rows, widths) {
    const cell = (text, w, head) => new TableCell({
        width: { size: w, type: WidthType.DXA },
        margins: cellMargins,
        ...(head ? { shading: { type: ShadingType.CLEAR, fill: "D5E8F0" } } : {}),
        children: [new Paragraph({ spacing: { before: 0, after: 0 }, keepNext: !!head,
            children: [new TextRun({ text, bold: !!head })] })],
    });
    return new Table({
        width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
        columnWidths: widths,
        borders,
        rows: [
            new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((t, i) => cell(t, widths[i], true)) }),
            ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((t, i) => cell(t, widths[i], false)) })),
        ],
    });
}

const STEP_W = [860, 3540, 3160, 1800];
const steps = (prefix, rows) => table(["Step", "Do this", "You should see", "Result"],
    rows.map((r, i) => [prefix + (i + 1), r[0], r[1], ""]), STEP_W);

const grey = (text) => new TextRun({ text, size: 18, font: "Arial", color: "808080" });

const doc = new Document({
    styles: {
        default: { document: { run: { font: "Arial", size: 24 } } },
        paragraphStyles: [
            { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
                run: { size: 30, bold: true, font: "Arial", color: "1F4E79" },
                paragraph: { spacing: { before: 320, after: 180 }, keepNext: true, outlineLevel: 0 } },
        ],
    },
    numbering: {
        config: [
            { reference: "bullets",
                levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
                    style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
        ],
    },
    sections: [{
        properties: { page: { size: { width: PAGE_W, height: 15840 },
            margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN } } },
        headers: { default: new Header({ children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: "Conversant AAC: " + TITLE, italics: true, color: "808080", size: 18, font: "Arial" })],
        })] }) },
        footers: { default: new Footer({ children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
                grey("Volksswitch.org  |  December 2026  |  For internal use  |  Page "),
                new TextRun({ children: [PageNumber.CURRENT], size: 18, font: "Arial", color: "808080" }),
                grey(" of "),
                new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, font: "Arial", color: "808080" }),
            ],
        })] }) },
        children: [
            new Paragraph({ spacing: { before: 0, after: 60 },
                children: [new TextRun({ text: "Conversant AAC", bold: true, size: 44, color: "1F4E79" })] }),
            new Paragraph({ spacing: { before: 0, after: 80 },
                children: [new TextRun({ text: TITLE, bold: true, size: 32, color: "444444" })] }),
            new Paragraph({ spacing: { before: 0, after: 320 },
                children: [new TextRun({ text: "Kenneth R. Hackbarth  |  Volksswitch.org  |  Last updated December 24, 2026", size: 20, color: "808080" })] }),

            para("This plan covers what was still open after the December 24 test. It needs Conversant 0.15.51 or later. That version fixes one cause of the runaway highlight: pressing both switches at nearly the same time could make Conversant think Next was still held."),

            h1("Before You Start"),
            bullet("Setup: ", "the same iPad, board, switches and settings as last time."),
            bullet("Time: ", "about 40 minutes, plus the 15-minute sleep in Part D."),
            bullet("Order: ", "do Part A before Part B, because Part B changes an iPad setting."),
            bullet("Results: ", "write Pass, Fail or what happened. For a step marked “Record”, what you write is the finding."),
            para("On the board, blue is Switch Control and green is Conversant. Hold Select for two seconds to change between them."),

            h1("Part A. The Runaway Highlight"),
            lead("Start in green, with Switch Control on."),
            steps("A", [
                ["Check the version in Settings > About.", "0.15.51 or later."],
                ["Press Next. Before you let go of it, quickly press and let go of Select. Then let go of Next. Do this five times.", "Select may choose something. The highlight doesn’t keep moving after you let go."],
                ["Hold Next until the highlight moves quickly, then press and let go of Select while still holding Next.", "The highlight stops, and nothing is chosen."],
                ["Use Conversant with the switches for 15 minutes, with Listen on for part of it.", "Record how many times the highlight ran away."],
                ["If it runs away, press Select once.", "It stops, and nothing is chosen. Send a problem report right then."],
            ]),
            gap(),

            h1("Part B. The Lost Press"),
            lead("Last time, the first press after the pointer disappeared did nothing."),
            steps("B", [
                ["In green, wait until the pointer disappears, then press Next.", "Record whether the highlight moves on the first press."],
                ["In the iPad’s Settings > Accessibility > Pointer Control, turn off “Automatically Hide Pointer”.", "The pointer stays on the screen."],
                ["In Conversant, wait 30 seconds, then press Next.", "The highlight moves on the first press."],
                ["Touch the Listen button to turn listening off, then press Next.", "The highlight moves on the first press."],
                ["Open “In my own words” and type a short sentence with the switches.", "Each press of Select works the first time."],
                ["Look at the pointer while you use Conversant.", "Record whether it gets in the way."],
            ]),
            gap(),

            h1("Part C. An Ordinary Mouse"),
            lead("Do this part only if the highlight ran away in Part A. It shows whether the board or the iPad is the cause. Unplug the board, plug in a mouse, and put the pointer over Conversant."),
            steps("C", [
                ["Use the mouse’s middle button as Next and its right button as Select for 15 minutes. Hold Next now and then.", "Record how many times the highlight ran away."],
            ]),
            gap(),

            h1("Part D. A Long Sleep"),
            lead("Plug the board back in, and hold Select until the light is green."),
            steps("D", [
                ["Put the iPad to sleep with the top button. Wait at least 15 minutes, then wake and unlock it.", "Record the light’s color."],
                ["Press Next, then Select.", "Record whether Conversant’s highlight moves and chooses."],
            ]),
            gap(),

            h1("Part E. Switch Control"),
            lead("In Conversant, uncheck “Use switches”. Put the board in blue."),
            steps("E", [
                ["Set “Focused Item After Tap” to “First Item”. Open Conversant’s Settings with Switch Control.", "Record whether the highlight goes into Settings or goes around the old screen first."],
                ["Close Settings, change it to “Current Item”, and open Settings again.", "Record the same thing."],
                ["Open Switch Control’s own menu. If Select chooses an item right away, try pressing Select a second time, right after the first.", "Record how you opened it, what it covers, and whether its choices line up with the keyguard."],
                ["In the menu, look for Device and then Home. It may be behind the dots at the end of the menu.", "Record whether you reached the Home Screen, and how many presses it took."],
                ["Return to Conversant and check “Use switches” again.", "Conversant’s highlight is back."],
            ]),
            gap(),

            h1("What the Results Decide"),
            table(["Result", "What happens next"], [
                ["A2 or A3 fails", "The fix didn’t work on the iPad. Send a problem report."],
                ["It runs away in A4 with the board, but not in Part C", "The board’s code is the place to look."],
                ["It runs away with the mouse too", "The iPad is the likely cause. We work from the problem reports."],
                ["Part B passes", "Turning off “Automatically Hide Pointer” goes in the setup instructions."],
                ["Part B fails", "The board’s code is changed to nudge the pointer before each click."],
                ["The switches stop working after Part D", "The board’s code or the instructions change, depending on the light’s color."],
                ["E1 goes around the old screen and E2 doesn’t", "“Current Item” fixes the delay. We tell Apple, and it goes in the iPad instructions."],
                ["The menu in E3 covers buttons or misses the keyguard", "We look for a way Home that doesn’t use the menu."],
            ], [3960, 5400]),
        ],
    }],
});

Packer.toBuffer(doc).then((buffer) => {
    const out = docPath(NAME);
    fs.writeFileSync(out, buffer);
    console.log("Wrote " + out);
});
