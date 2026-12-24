/* Generates docPath("Conversant AAC iPhone Test Plan.docx") - the tests that decide
 * whether the iPhone joins the supported devices, with a Result column to fill in.
 *
 * WHY THIS EXISTS. Ken, December 24 2026: "I'd like to add iPhone to our list of
 * supported devices", then "Write the full plan. All the tests, with steps and a place
 * to write each result". The history behind each part is in TODO.md, "iPhone: tapping a
 * response says nothing and records nothing".
 *
 * ⚠ THE BAR IS THE ONE THE OTHER DEVICES MET, NOT A HIGHER ONE (Ken, the same day). The
 * first version asked for Bluetooth, phone calls, a second person, a second phone and an
 * overnight run, none of which any supported device had to pass. Add a step only for
 * ordinary use or for a fault an iPhone has shown.
 *
 * The .docx is the source of truth once the Result column is filled in. Re-running this
 * would discard the results; the overwrite guard in doc-paths.js refuses unless forced.
 *
 * Run: node generate-iphone-test-plan-doc.js, then apply-doc-style.py,
 * apply-table-style.py --from <a user manual> and fix-docx-lists.py on the result.
 */
const { docPath } = require('./doc-paths');
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        Header, Footer, AlignmentType, LevelFormat,
        HeadingLevel, BorderStyle, WidthType, ShadingType, PageNumber } = require('docx');

const NAME = "Conversant AAC iPhone Test Plan.docx";
const PAGE_W = 12240;
const MARGIN = 1440;

const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border,
                  insideHorizontal: border, insideVertical: border };
const cellMargins = { top: 80, bottom: 80, left: 120, right: 120 };

const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, children: [new TextRun(text)] });
const para = (text) => new Paragraph({ spacing: { before: 0, after: 160 }, children: [new TextRun(text)] });
const item = (reference) => (label, text) => new Paragraph({
    numbering: { reference, level: 0 },
    spacing: { before: 0, after: 80 },
    children: [new TextRun({ text: label, bold: true }), new TextRun(text)],
});
const bullet = item("bullets");
const report = item("report");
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

const steps = (prefix, rows) => table(["Step", "Do this", "You should see or hear", "Result"],
    rows.map((r, i) => [prefix + (i + 1), r[0], r[1], ""]), [860, 3340, 2960, 2200]);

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
            { reference: "report",
                levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
                    style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
        ],
    },
    sections: [{
        properties: { page: { size: { width: PAGE_W, height: 15840 },
            margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN } } },
        headers: { default: new Header({ children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: "Conversant AAC: iPhone Test Plan", italics: true, color: "808080", size: 18, font: "Arial" })],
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
                children: [new TextRun({ text: "iPhone Test Plan", bold: true, size: 32, color: "444444" })] }),
            new Paragraph({ spacing: { before: 0, after: 320 },
                children: [new TextRun({ text: "Kenneth R. Hackbarth  |  Volksswitch.org  |  Last updated December 24, 2026", size: 20, color: "808080" })] }),

            para("This plan tests whether Conversant works as well on an iPhone as on the devices we already support. One person with one phone can do all of it."),
            para("It covers ordinary use, plus the problems an iPhone has already shown. Parts B and C come early because paid speech services have failed on an iPhone before. If either one fails, send a problem report and stop, because a fix could change the later results."),

            h1("1. What You Need"),
            bullet("An iPhone on iOS 26 or later. ", "Conversant can’t save files on older versions."),
            bullet("Conversant 0.15.48 or later. ", "Settings > About shows the version."),
            bullet("Your keys: ", "Anthropic, Azure Speech with its region, and Deepgram."),
            para("You can play both sides of the conversation. Where a step says to ask a question, say it out loud yourself. Part G replaces what’s stored on the phone, so back up first if there’s anything you want to keep."),

            h1("2. About This Phone"),
            table(["Item", "Write it here"], [
                ["iPhone model", ""],
                ["iOS version (Settings > General > About)", ""],
                ["Conversant version", ""],
                ["Date", ""],
            ], [4360, 5000]),
            gap(),

            h1("3. Recording Results"),
            para("Write Pass, Fail or what happened in the Result column. A step marked “Record” has no right answer yet, so what you write there is the finding."),
            para("When a step fails, send a problem report before you change any setting or restart the app:"),
            report("Open Settings > Troubleshooting ", "and find “Report a problem”."),
            report("Type the step number and a few words, ", "such as “B4, reply not heard”."),
            report("Tap “Send”, ", "then confirm on the card that appears."),
            report("If Settings won’t open, ", "close and reopen Conversant. Tap “If something is wrong — send a report” on the start screen."),

            h1("Part A. Installing and Setting Up"),
            para("The first three steps follow the iPad instructions. Nobody has written down where these buttons are on an iPhone, so record anything that’s different."),
            steps("A", [
                ["In Safari, go to conversant.volksswitch.org. Don’t tap “Start”.", "The start screen, held upright, with nothing cut off."],
                ["Open Safari’s page settings menu, find Website Settings, and set Microphone to Allow.", "Record where the page settings button is and each tap it took."],
                ["Use Share, then Add to Home Screen, then Add.", "A Conversant AAC icon on the Home Screen. Record each tap it took."],
                ["Open Conversant from the icon and tap “Start”.", "It opens without Safari’s bars and shows no error."],
                ["Go to Settings > General. Copy your Anthropic key from an email or note, tap “Paste”, then “Test”.", "The key goes in and the test passes."],
                ["Go to Settings > Speech > “Keys for paid services”. Add the Azure key and region, and the Deepgram key. Tap “Test” for each.", "Both tests pass."],
                ["Close Settings and tap Listen.", "Listen turns red. Record whether the phone asked for the microphone."],
            ]),
            gap(),

            h1("Part B. Azure for Hearing and Speaking"),
            para("Azure is the service we recommend. Turn silent mode off before you start."),
            steps("B", [
                ["In Settings > Speech, choose “Azure transcription (paid)” and “Azure voice (paid)”. Tap “Test” beside the voice.", "You hear the voice clearly."],
                ["Close Settings and tap Listen.", "Listen turns red and you hear the tone."],
                ["Ask a question after the tone.", "Your words appear, with the first words included. Four response options follow."],
                ["Tap a response option.", "You hear all of it, and it appears in the Conversation Pane."],
                ["Tap Listen and ask another question. Continue for 10 exchanges.", "Listen turns red on the first tap, and every question and reply is heard and shown. Write how many went wrong."],
                ["Ask a question, then wait without tapping.", "The app says a holding phrase. Speak again after it, and your words appear."],
                ["Tap a phrase on the Express Panel, then “Repeat what I said”.", "You hear both, as loud and clear as the earlier replies."],
                ["In Settings > Conversation > “Listening”, check “Resume listening automatically after speaking a response”. Do 5 more exchanges.", "Listen turns red again by itself after each reply, and every question and reply is heard and shown."],
                ["Tap “End conversation” twice.", "Listen goes off and the screen clears."],
            ]),
            gap(),

            h1("Part C. Deepgram for Hearing and Speaking"),
            para("This is the setup that failed in November. In one test, tapped replies weren’t heard or recorded. In another, no sound went in or out."),
            steps("C", [
                ["Choose “Deepgram transcription (paid)” and “Deepgram voice (paid)”. Tap “Test” beside the voice.", "You hear the voice clearly."],
                ["Close Settings, tap Listen and ask a question. Tap a response option.", "You hear the reply and it’s shown. This is what failed on November 1."],
                ["Continue for 10 exchanges.", "Every question and reply is heard and shown. Write how many went wrong."],
                ["Turn Listen off, then on, and speak. Do this 5 times.", "Your words appear all 5 times."],
            ]),
            gap(),

            h1("Part D. The iPhone’s Own Speech"),
            para("This is the free setup. If it does well, it could be what we recommend on an iPhone."),
            steps("D", [
                ["Choose “This browser’s own (free)” for hearing and “This device’s voices (free)” for speaking. Tap “Test” beside the voice.", "You hear the voice clearly."],
                ["Close Settings, tap Listen and ask a question after the tone.", "Your words appear, with the first words included. Record about how long they took."],
                ["Tap a response option.", "You hear all of it. The listening tone doesn’t play over it."],
                ["Continue for 10 exchanges.", "Every question and reply is heard and shown. Write how many went wrong."],
                ["Ask a question and wait for a holding phrase. Tap a response option as soon as it ends.", "You hear the reply."],
            ]),
            gap(),

            h1("Part E. A Paid Voice Only"),
            para("This setup is for someone who wants a better voice but doesn’t need paid hearing."),
            steps("E", [
                ["Keep “This browser’s own (free)” for hearing. Choose “Azure voice (paid)”.", "“Test” beside the voice plays it."],
                ["Do 5 exchanges.", "Every question and reply is heard and shown, and the replies are as loud and clear as in Part B."],
            ]),
            gap(),

            h1("Part F. Leaving and Coming Back"),
            para("Start each step with Listen red. Do the part with Azure for hearing and speaking, then with the iPhone’s own, and write both results in the box."),
            steps("F", [
                ["Go to the Home Screen for 30 seconds, come back, and ask a question. Tap a response option.", "Your question and the reply are heard and shown. Record whether you had to tap Listen again."],
                ["Lock the phone for one minute, unlock it, and do another exchange.", "The same."],
                ["Close Conversant completely, reopen it, and do another exchange.", "The same, after tapping “Start” and Listen."],
            ]),
            gap(),

            h1("Part G. Saving and Restoring"),
            steps("G", [
                ["Go to Settings > General and look under “Where Your Data Is Kept”. If you see “Ask the browser to keep my data”, tap it.", "It says your data is safe. Copy down the words if they say anything else."],
                ["In Settings > About Me, add your name and one person. Close Conversant completely and reopen it.", "About Me, your keys and your settings are still there."],
                ["Open Settings > Conversation Review.", "Your earlier conversations are listed."],
                ["Go to Settings > General > “Settings backup” and tap “Backup settings”. Save the file to the Files app.", "The file is saved."],
                ["Change the person’s name in About Me. Then tap “Import settings…” and choose the file you saved.", "A card shows what the file holds and asks first. After the restart, the old name is back and your conversations are still there."],
            ]),
            gap(),

            h1("Part H. Fitting the Screen"),
            para("Check that nothing is cut off, covered by the camera cutout, or too close to the bar at the bottom to tap. Take a screenshot of anything that is."),
            steps("H", [
                ["Hold the phone upright, with four response options showing.", "Every button can be read and tapped."],
                ["Turn the phone on its side, both ways, then back.", "The screen adjusts, nothing is hidden, and the options and conversation are still there."],
                ["Upright, tap a button at each end of the Command Bar and of the bottom row of the Express Panel.", "Each does its own job, and the phone doesn’t leave the app."],
                ["Upright, open every tab in Settings, from General to About.", "You can reach every tab, and nothing overlaps. List any that don’t work."],
            ]),
            gap(),

            h1("Part I. Typing"),
            steps("I", [
                ["In Settings > Express Panel and Keyboard, choose “On-screen keyboard (app’s own)”. Close Settings and tap “In my own words”.", "Conversant’s keyboard appears and Apple’s doesn’t."],
                ["Type a sentence and tap “Speak”.", "Each tap types the right letter, and you hear the sentence."],
                ["Choose “My physical keyboard” and tap “In my own words” again.", "Apple’s keyboard appears. Record whether it covers the box or the “Speak” button."],
            ]),
            gap(),

            h1("Part J. Silent Mode"),
            para("Nothing here can fail. The results go in the iPhone instructions."),
            steps("J", [
                ["Turn silent mode on. With “Azure voice (paid)”, tap an Express Panel phrase.", "Record whether you hear it."],
                ["Switch to “This device’s voices (free)” and tap a phrase.", "Record whether you hear it. Then turn silent mode off."],
            ]),
            gap(),

            h1("4. What the Results Decide"),
            table(["Result", "What happens next"], [
                ["B or C fails", "We fix the app’s sound first. Then Parts B to F are repeated on the new version."],
                ["B and D pass, and C fails", "Your call: support the iPhone with Azure or the phone’s own speech, and say Deepgram doesn’t work there yet."],
                ["D does as well as B", "Your call: recommend the iPhone’s own hearing, so an iPhone user needs no speech account to hear the other person."],
                ["H or I finds something unusable", "We fix it before announcing support, or say which way to hold the phone."],
                ["Everything passes", "The iPhone is listed as supported. The User Manuals and other documents are updated, including instructions for the iPhone."],
            ], [3360, 6000]),
            gap(),
            para("Switch access and keyguards aren’t in this plan. Neither has been tried on an iPhone, so the first announcement shouldn’t include them."),
        ],
    }],
});

Packer.toBuffer(doc).then((buffer) => {
    const out = docPath(NAME);
    fs.writeFileSync(out, buffer);
    console.log("Wrote " + out);
});
