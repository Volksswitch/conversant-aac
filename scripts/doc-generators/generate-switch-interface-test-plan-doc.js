/* Generates docPath("Conversant AAC Switch Interface Test Plan.docx") - the tests left
 * after the changed TRRS Trinkey code (hardware/trrs-trinkey/) first worked on Ken's iPad,
 * plus the 0.15.40 touch fix.
 *
 * WHY THIS EXISTS. Ken, December 5 2026: "write up a test plan for the remaining tests -
 * including the touch change (I don't remember what that was about)". The remaining tests
 * are TODO.md, "Apple Switch Control on the iPad", item 8 ("Still to try") and item 9
 * (Part F of the Key Modes test plan, carried over here so one document holds everything).
 *
 * The .docx is the source of truth once the Result column is filled in. Re-running this
 * would discard the results; the overwrite guard in doc-paths.js refuses unless forced.
 *
 * Run: node generate-switch-interface-test-plan-doc.js
 */
const { docPath } = require('./doc-paths');
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        Header, Footer, AlignmentType, LevelFormat,
        HeadingLevel, BorderStyle, WidthType, ShadingType, PageNumber } = require('docx');

const NAME = "Conversant AAC Switch Interface Test Plan.docx";
const TITLE = "Switch Interface Test Plan";
const PAGE_W = 12240;
const MARGIN = 1440;

const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border,
                  insideHorizontal: border, insideVertical: border };
const cellMargins = { top: 80, bottom: 80, left: 120, right: 120 };

const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, children: [new TextRun(text)] });
const para = (text) => new Paragraph({ spacing: { before: 0, after: 160 }, children: [new TextRun(text)] });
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
                children: [new TextRun({ text: "Kenneth R. Hackbarth  |  Volksswitch.org  |  Last updated December 5, 2026", size: 20, color: "808080" })] }),

            para("On December 5 the changed switch interface worked for the first time. With Switch Control on, two switches moved and chose in Switch Control in one mode, and in Conversant’s own scanning in the other. This plan covers what is left to try."),
            para("It also covers a fix in Conversant 0.15.40. In 0.15.39, turning on “Use switches” could make an iPad ignore every finger tap, even on the start screen after reopening the app. Conversant was taking the taps for mouse clicks used as switches."),

            h1("1. What This Plan Answers"),
            table(["Question", "Checked in"], [
                ["Does touch work with “Use switches” on?", "Part A"],
                ["Can the user go back and forth between Switch Control and Conversant?", "Part B"],
                ["Does the pointer stay over Conversant through ordinary use?", "Part C"],
                ["What happens when the iPad sleeps, or you unplug the board?", "Part D"],
                ["With Conversant’s switch access off, can the board press anything by mistake?", "Part E"],
                ["Can Switch Control carry on from the item just chosen, rather than start over?", "Part F"],
            ], [6960, 2400]),
            gap(),
            para("This plan doesn’t cover a user with one switch or with three. We haven’t worked out either yet. Three switches need a third mouse button, and so far the board avoids the left one."),

            h1("2. What You Need"),
            bullet("An iPad with Conversant on its Home Screen. ", "Conversant 0.15.40 or later; Settings > About shows the version. If it shows 0.15.39, close Conversant and open it again."),
            bullet("The TRRS Trinkey with the changed code ", "from the hardware/trrs-trinkey folder, and both switches."),
            bullet("About 45 minutes, ", "plus two waits of 15 minutes for Part D."),
            para("The board has two modes. A two-second hold of Select changes between them."),
            table(["Light", "Mode", "Select sends", "Move sends"], [
                ["Blue (dimmer)", "Switch Control", "A", "B"],
                ["Green (brighter)", "Conversant", "right click", "middle click"],
            ], [2340, 2340, 2340, 2340]),
            gap(),

            h1("3. Settings to Check First"),
            bullet("Switch Control: ", "Select is “Select Item” and Move is “Move to Next Item”. Manual Scanning, with Long Press off."),
            bullet("Accessibility Shortcut: ", "Switch Control only, so a triple-click of the top button turns it on and off."),
            bullet("Conversant, Settings > Switch Access: ", "“Use switches” and “Mouse buttons also act as switches” checked, two switches. Switch 1 is the middle button and switch 2 the right button."),
            para("If you get stuck, triple-click to turn Switch Control off. Unplugging the board and plugging it back in returns it to blue."),

            h1("4. Recording Results"),
            para("Write Pass, Fail or what happened in the Result column. A step marked “Record” has no right answer yet, so what you write there is the finding."),

            h1("Part A. Touch With Switches On"),
            para("Turn Switch Control off and unplug the board for this part."),
            steps("A", [
                ["Open Conversant and check the version in Settings > About.", "0.15.40 or later."],
                ["Check that “Use switches” and “Mouse buttons also act as switches” are checked. Close Settings.", "Conversant’s highlight is on the conversation screen."],
                ["Tap an Express Panel phrase with a finger.", "The phrase is spoken, after one tap or two depending on your setting."],
                ["Tap the Settings button with a finger, then close Settings by touch.", "Settings opens and closes."],
                ["Close Conversant completely and open it again. Tap Start with a finger.", "The app starts. This is what failed in 0.15.39."],
                ["Plug in the board, hold Select until the light turns green, then press Move and Select.", "Conversant’s highlight moves and chooses. The clicks still act as switches."],
                ["Tap a phrase with a finger while the board is plugged in.", "The phrase is spoken. Touch and the switches work together."],
            ]),
            gap(),

            h1("Part B. Going Back and Forth"),
            para("Unplug the board and plug it back in, so the light is blue and the pointer starts in the top-left corner. Open Conversant and turn Switch Control on."),
            steps("B", [
                ["Press Move twice.", "Switch Control’s highlight moves."],
                ["Hold Select until the light turns green.", "The pointer moves from the top-left corner to about the middle of the screen. Record where it stopped."],
                ["Press Move several times, then Select on an Express Panel phrase.", "Conversant’s highlight moves and the phrase is spoken. Switch Control’s highlight stays where it was."],
                ["Leave Conversant’s highlight on a phrase and hold Select until the light turns blue.", "The light turns blue and nothing is spoken."],
                ["Press Move, then Select.", "Switch Control’s highlight moves and chooses."],
                ["Use Switch Control to go to the Home Screen, open another app, and come back to Conversant.", "Record how many presses it took."],
                ["Hold Select until the light turns green.", "The pointer doesn’t move this time."],
                ["Press Move, then Select.", "Conversant’s highlight moves and chooses."],
            ]),
            gap(),

            h1("Part C. The Pointer Staying Put"),
            para("Start in green, with Switch Control on."),
            steps("C", [
                ["Use Conversant with the switches for 10 minutes: a practice conversation, Express Panel phrases, and opening and closing Settings.", "Every press moves or chooses in Conversant. Record any press that did nothing or did something else."],
                ["Open “In my own words” and type a short sentence with the switches.", "The keyboard works, and the pointer doesn’t get in the way."],
                ["Turn the iPad to portrait, press Move and Select, then turn it back.", "Record whether the switches still work in each position."],
                ["Go to blue, use Switch Control for a minute, and come back to green.", "Conversant’s highlight still answers the switches."],
            ]),
            gap(),

            h1("Part D. Sleep and Unplugging"),
            para("Start in green, with Switch Control on and Conversant open."),
            steps("D", [
                ["Press the iPad’s top button to put it to sleep. Wait one minute, then wake it and unlock it.", "Record the light’s color."],
                ["Press Move, then Select.", "Record which highlight moves, and whether Conversant’s chooses. If the Lock Screen appears, the pointer went back to the corner; record it, then swipe up."],
                ["If the light was blue, hold Select until it turns green, then press Move.", "Record whether Conversant’s highlight moves."],
                ["Repeat D1 to D3 with a wait of at least 15 minutes.", "Record the same things."],
                ["Unplug the board, wait 10 seconds, and plug it back in.", "The light is blue."],
                ["Hold Select until the light turns green, then press Move and Select.", "The pointer moves to about the middle again, and Conversant’s highlight moves and chooses."],
            ]),
            gap(),

            h1("Part E. Nothing Pressed by Mistake"),
            para("This part checks that the board can’t press anything when Conversant isn’t listening to it as switches. Start in green, with Switch Control on."),
            steps("E", [
                ["In Conversant’s Settings, uncheck “Use switches” by touch. Close Settings.", "Conversant’s highlight is gone."],
                ["Press Select and Move several times each.", "Nothing is spoken, chosen or opened. Record anything that happened."],
                ["Tap “In my own words” with a finger, then press Select and Move.", "Nothing is typed or spoken. Record whether a menu appears."],
                ["Close the composer, and check “Use switches” again by touch.", "Conversant’s highlight is back."],
            ]),
            gap(),

            h1("Part F. Carrying On After a Choice"),
            para("In November, Switch Control’s highlight went back to the start of the page after every choice. Apple has a setting for where it goes next, and this part tries it. Conversant’s own scanning isn’t used here."),
            steps("F", [
                ["In Conversant, uncheck “Use switches” and close Settings. Put the board in blue.", "Conversant’s highlight is gone."],
                ["In the iPad’s Switch Control settings, find “Focused Item After Tap”. Record what it’s set to now.", "The choices are “First Item” and “Current Item”."],
                ["Set it to “First Item”. In Conversant, speak three Express Panel phrases that are next to each other. Count every press of either switch.", "Record the count, and where the highlight goes after each phrase."],
                ["Set it to “Current Item” and speak the same three phrases. Count again.", "Record the count, and where the highlight goes after each phrase."],
                ["Still on “Current Item”, start a practice conversation and choose a response option.", "Record where the highlight goes when the options change."],
                ["Open Conversant’s Settings with Switch Control.", "Record whether the highlight goes straight into Settings or goes around the old screen first."],
                ["Check “Use switches” again when you’re done.", "Conversant’s settings are as they were."],
            ]),
            gap(),

            h1("What the Results Decide"),
            table(["Result", "What happens next"], [
                ["Part A fails", "The touch fix didn’t work on the iPad. Send a problem report; it now lists finger presses."],
                ["B4 speaks the phrase", "The board’s code is checked again, since a hold shouldn’t send anything."],
                ["A press in Part C does nothing", "The pointer moved. Find out what moved it before going further."],
                ["The light is blue after a sleep", "The instructions tell the user to hold Select after waking the iPad."],
                ["Clicks stop working after a sleep", "The board’s code is changed to move the pointer again after the iPad wakes."],
                ["Anything happens in Part E", "The board’s clicks have to be changed before anyone else uses this."],
                ["F4 takes fewer presses than F3", "“Current Item” goes into the iPad instructions, and the press counts given to the therapists are redone."],
            ], [3360, 6000]),
        ],
    }],
});

Packer.toBuffer(doc).then((buffer) => {
    const out = docPath(NAME);
    fs.writeFileSync(out, buffer);
    console.log("Wrote " + out);
});
