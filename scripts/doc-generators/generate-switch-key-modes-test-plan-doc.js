/* Generates docPath("Conversant AAC Switch Control Key Modes Test Plan.docx") - discrete
 * steps for trying one switch interface with two sets of keys, one for iPad Switch
 * Control and one for Conversant, with Switch Control left on.
 *
 * WHY THIS EXISTS. Ken, December 4 2026: "write up a test plan/script to test these
 * questions", about his idea of changing the mode of an Adafruit TRRS Trinkey to move
 * between Switch Control and Conversant (TODO.md, "Apple Switch Control on the iPad",
 * items 8 and 9).
 *
 * WHAT IS KNOWN FROM THE BOARD'S OWN CODE (github.com/loretod/TRRS-Configurator, read
 * December 4 2026), and the steps rely on: it starts in mode 0 whenever it gets power;
 * a hold steps to the next of FOUR modes, so the plan fills them as Switch Control,
 * Conversant, Switch Control, Conversant and one hold always swaps; the held switch
 * sends its key when pressed, then the mode changes; with a two-socket splitter the
 * mode switch must be the one in the white socket.
 *
 * The .docx is the source of truth once the Result column is filled in. Re-running this
 * would discard the results; the overwrite guard in doc-paths.js refuses unless forced.
 *
 * Run: node generate-switch-key-modes-test-plan-doc.js
 */
const { docPath } = require('./doc-paths');
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        Header, Footer, AlignmentType, LevelFormat,
        HeadingLevel, BorderStyle, WidthType, ShadingType, PageNumber } = require('docx');

const NAME = "Conversant AAC Switch Control Key Modes Test Plan.docx";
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
const num = (ref, label, text) => new Paragraph({
    numbering: { reference: ref, level: 0 },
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

const numbered = (reference) => ({ reference,
    levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] });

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
            numbered("board"),
            numbered("ipad"),
        ],
    },
    sections: [{
        properties: { page: { size: { width: PAGE_W, height: 15840 },
            margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN } } },
        headers: { default: new Header({ children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: "Conversant AAC: Switch Control Key Modes Test Plan", italics: true, color: "808080", size: 18, font: "Arial" })],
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
                children: [new TextRun({ text: "Switch Control Key Modes Test Plan", bold: true, size: 32, color: "444444" })] }),
            new Paragraph({ spacing: { before: 0, after: 320 },
                children: [new TextRun({ text: "Kenneth R. Hackbarth  |  Volksswitch.org  |  Last updated December 4, 2026", size: 20, color: "808080" })] }),

            para("This plan tests one switch interface that can send two sets of keys on an iPad. One set works Apple’s Switch Control and the other works Conversant’s own scanning. Switch Control stays on the whole time, and the user changes sets by holding the Select switch."),
            para("Step B5, about 15 minutes in, decides whether the idea works. If it fails, skip to Part F, which tests something separate."),

            h1("1. What This Plan Answers"),
            table(["Question", "Checked in"], [
                ["With Switch Control on, do keys that aren’t assigned to it reach Conversant?", "Part B"],
                ["What does the long hold of Select do on the way in and on the way out?", "Parts B and C"],
                ["Does Switch Control’s highlight get in the way while Conversant is in use?", "Parts C and E"],
                ["Can the user get back to Switch Control and leave Conversant?", "Part C"],
                ["Does the board keep its mode when the iPad sleeps?", "Part C"],
                ["Can one extra key take the user out of Conversant?", "Part D"],
                ["Does this work with only one switch?", "Part E"],
                ["Can Switch Control carry on from the item just chosen, rather than start over?", "Part F"],
            ], [6960, 2400]),
            gap(),

            h1("2. What You Need"),
            bullet("An iPad with Conversant on its Home Screen. ", "Conversant 0.15.21 or later. Settings > About shows the version."),
            bullet("The TRRS Trinkey with two switches. ", "This plan calls them Select and Move."),
            bullet("A computer, ", "to set up the board."),
            bullet("A Bluetooth keyboard, ", "for Part D only."),
            bullet("About an hour. ", "Parts A and B take about 15 minutes of it."),
            para("Write down the iPad model and the iPadOS version before you start: Settings > General > About."),

            h1("3. Set Up the Board"),
            para("The board has four modes, and each hold moves to the next one. Filling them in pairs means one hold always changes sets."),
            table(["Mode", "Light", "Used for", "Select sends", "Move sends"], [
                ["Mode 0", "Blue", "Switch Control", "A", "B"],
                ["Mode 1", "Green", "Conversant", "TWO", "ONE"],
                ["Mode 2", "Magenta", "Switch Control", "A", "B"],
                ["Mode 3", "Yellow", "Conversant", "TWO", "ONE"],
            ], [1400, 1500, 2460, 2000, 2000]),
            gap(),
            para("If Switch Control already uses other keys on your iPad, keep those in place of A and B. They must not be 1 or 2, which are Conversant’s."),
            num("board", "Open the configurator ", "at loretod.github.io/TRRS-Configurator and pick your splitter."),
            num("board", "Make Select the Mode Switch. ", "Plug Move into the red socket and Select into the other one, which is black or white. With this kind of splitter, the configurator calls that one Switch 1 and always makes it the Mode Switch."),
            num("board", "Set the hold duration to 2 seconds. ", "That’s longer than an ordinary press."),
            num("board", "Fill in the four modes ", "from the table, with “Keyboard key(s)” as the action type. Remove any key that’s already there."),
            num("board", "Download config.py ", "and copy it to the board’s CIRCUITPY drive. The light turns blue."),

            h1("4. Set Up the iPad"),
            num("ipad", "Check that Full Keyboard Access is off: ", "Settings > Accessibility > Keyboards. It’s off unless you turned it on. It uses keys such as Tab and Space, not the ones in this plan, but with it off only Switch Control can be taking the keys."),
            num("ipad", "Set the shortcut: ", "Settings > Accessibility > Accessibility Shortcut, with only Switch Control checked. A triple-click of the top button (the Home button on older iPads) then turns Switch Control on and off."),
            num("ipad", "Plug in the board. ", "The light should be blue."),
            num("ipad", "Add the two switches: ", "Settings > Accessibility > Switch Control > Switches > Add New Switch > External. Press Select and give it “Select Item”. Do it again with Move and “Move to Next Item”. If the iPad refuses a key, write that down and try another letter."),
            num("ipad", "Set the scanning style ", "to “Manual Scanning”, and turn “Long Press” off if it’s on."),
            num("ipad", "Leave Switch Control off ", "for now."),
            para("If you get stuck at any point, triple-click to turn Switch Control off. Unplugging the board and plugging it back in always returns it to blue."),

            h1("5. Recording Results"),
            para("Write Pass, Fail or what happened in the Result column. A step marked “Record” has no right answer yet, so what you write there is the finding."),

            h1("Part A. The Board Without Switch Control"),
            para("This part checks the board and Conversant on their own, so a failure later can only come from Switch Control."),
            steps("A", [
                ["Open Conversant and tap “Start”. Tap “Settings”, then the Switch Access (in progress) tab. Make sure “Use switches” is unchecked, and open “Your switches”.", "“Last press: none yet”."],
                ["With the light blue, press Move, then Select.", "“Last press” shows “B: not one of your switches”, then the same for A."],
                ["Hold Select until the light changes.", "“Last press” shows A at once, and the light turns green about 2 seconds later. If holding Move is what changes the light, swap the two plugs and start this part again."],
                ["Press Move, then Select.", "“1: switch 1”, then “2: switch 2”."],
                ["Hold Select again.", "The light turns magenta."],
            ]),
            gap(),

            h1("Part B. The Main Question"),
            para("Stay on the same Settings screen, with “Use switches” still unchecked. The light should be blue or magenta."),
            steps("B", [
                ["Triple-click to turn Switch Control on.", "Switch Control’s highlight appears."],
                ["Press Move twice.", "Switch Control’s highlight moves. Record whether “Last press” changes too."],
                ["Hold Select until the light turns green or yellow.", "Record what Switch Control did with that press: chose the highlighted item, opened its menu, or nothing. If a menu opened, close it by touch."],
                ["Look at Switch Control’s highlight.", "It’s standing still."],
                ["Press Move, then Select.", "“1: switch 1”, then “2: switch 2”, and Switch Control does nothing. This is the main question."],
                ["Only if B5 showed nothing: touch the Settings screen once with a finger and repeat B5.", "Record whether the touch made a difference."],
                ["Only if B6 showed nothing: in the board’s green and yellow modes, change ONE and TWO to O and P and repeat B5.", "Record whether “Last press” names O and P."],
                ["Only if B7 showed nothing: open Conversant in a Safari tab and repeat B5 there.", "Record the result. If this fails too, go to Part F."],
            ]),
            gap(),
            para("If O and P are what worked, use “Set” beside Switch 1 and Switch 2 to give them to Conversant before you go on."),

            h1("Part C. Using Conversant and Getting Back"),
            para("Start with Switch Control on and the light green or yellow."),
            steps("C", [
                ["By touch, set “Number of switches” to “Two switches” and check “Use switches”. Close Settings.", "Conversant’s highlight appears on the conversation screen."],
                ["Press Move several times.", "Only Conversant’s highlight moves. Record where Switch Control’s highlight is, whether it goes away, and whether it makes Conversant’s hard to see."],
                ["Go to a phrase on the Express Panel and press Select.", "The phrase is spoken once."],
                ["Hold Move for about 3 seconds.", "Conversant’s highlight speeds up and stops when you let go."],
                ["Leave Conversant’s highlight on a phrase and hold Select until the light changes.", "The light turns blue or magenta. Record whether the phrase was spoken. The board sends Select as the hold begins, so it probably will be."],
                ["Press Move several times.", "Switch Control’s highlight moves and Conversant’s doesn’t. Record how many presses it took, and whether the highlight is on what’s really on the screen."],
                ["Use Switch Control’s own menu to go to the Home Screen.", "Record how many presses it took."],
                ["Use Switch Control to open Conversant again. Then hold Select until the light changes.", "Record what that first Select did on Conversant’s start screen."],
                ["Use Conversant’s scanning to start the app and speak a phrase. Press the iPad’s top button to put it to sleep, wait one minute, and wake it.", "Record the light’s color. Blue means the board lost its mode. Then press Move and record which highlight moves."],
                ["Put the board back in a Conversant mode if it changed. Repeat C9 with a wait of at least 15 minutes.", "Record the light’s color."],
            ]),
            gap(),

            h1("Part D. One Key to Leave Conversant"),
            para("The board’s code could be changed to send one more key when it goes back to Switch Control. This part uses a Bluetooth keyboard in place of that change. Skip it if you don’t have one handy."),
            steps("D", [
                ["Turn Switch Control off and pair the keyboard. Add its H key as a new switch, with the action “Home Button”.", "Switch Control lists three switches."],
                ["Turn Switch Control on, open Conversant, and put the board in a Conversant mode. Speak a phrase.", "Conversant’s scanning works as in Part C."],
                ["Press H on the keyboard.", "The iPad goes to the Home Screen. Record whether one press was enough."],
                ["Change the board’s mode and press Move.", "Switch Control moves around the Home Screen. Record whether it needed a full pass first."],
            ]),
            gap(),

            h1("Part E. One Switch Only"),
            para("Use only the Select switch here. Both scanners move by themselves in this part, because a user with one switch can’t step."),
            steps("E", [
                ["Turn Switch Control off. Open Conversant’s Switch Access tab and put the board in a Conversant mode. Tap “Set” beside Switch 1 and press Select.", "Switch 1 now shows 2, the key Select sends."],
                ["Set “Number of switches” to “One switch”, and confirm if a card appears. Check that “How the highlight moves” is “Automatic”, then close Settings.", "Conversant’s highlight moves by itself. Pressing Select chooses."],
                ["In the iPad’s Switch Control settings, set the scanning style to “Auto Scanning” and “Loops” to its lowest number.", "Record the lowest number it allows."],
                ["Open Conversant. Put the board in a Switch Control mode and turn Switch Control on. Press Select once if no highlight appears.", "Two highlights are moving."],
                ["Hold Select until the light changes, and start a stopwatch.", "Record how many seconds pass before Switch Control’s highlight goes away, or that it never does."],
                ["Use Conversant for 2 minutes, choosing several phrases.", "Record whether Switch Control’s highlight comes back."],
                ["Hold Select until the light changes, then press it once.", "Switch Control’s highlight comes back. Record how many presses it took, and whether anything was chosen by mistake."],
                ["Put things back. In Conversant, choose “Put back the starting switches” and set “Number of switches” to “Two switches”. In Switch Control, choose “Manual Scanning”.", "Both are as they were before this part."],
            ]),
            gap(),

            h1("Part F. Carrying On After a Choice"),
            para("In November, Switch Control’s highlight went back to the start of the page after every choice. Apple has a setting for where it goes next, and this part tries it. Conversant’s own scanning isn’t used here."),
            steps("F", [
                ["In Conversant, uncheck “Use switches” and close Settings. Put the board in a Switch Control mode.", "Conversant’s highlight is gone."],
                ["In the iPad’s Switch Control settings, find “Focused Item After Tap”. Record what it’s set to now.", "The choices are “First Item” and “Current Item”."],
                ["Set it to “First Item”. In Conversant, speak three Express Panel phrases that are next to each other. Count every press of either switch.", "Record the count, and where the highlight goes after each phrase."],
                ["Set it to “Current Item” and speak the same three phrases. Count again.", "Record the count, and where the highlight goes after each phrase."],
                ["Still on “Current Item”, start a practice conversation and choose a response option.", "Record where the highlight goes when the options change."],
                ["Open Conversant’s Settings with Switch Control.", "Record whether the highlight goes straight into Settings or goes around the old screen first."],
            ]),
            gap(),

            h1("What the Results Decide"),
            table(["Result", "What happens next"], [
                ["B5 passes", "The idea works. The board’s code is changed so a long hold doesn’t also send Select."],
                ["B5 fails every way", "Keys can’t be shared while Switch Control is on. A helper has to turn Switch Control off and on."],
                ["The light is blue after a sleep", "The instructions tell the user to hold Select after waking the iPad, or the board’s code is changed to remember its mode."],
                ["D3 passes", "The board’s code is also changed so one long hold leaves Conversant."],
                ["E5 never ends, or E6 fails", "One-switch users would see two moving highlights, so this isn’t recommended for them."],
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
