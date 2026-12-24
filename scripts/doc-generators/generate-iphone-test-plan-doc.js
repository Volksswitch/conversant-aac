/* Generates docPath("Conversant AAC iPhone Test Plan.docx") - the tests that decide
 * whether the iPhone joins the supported devices, with a Result column to fill in.
 *
 * WHY THIS EXISTS. Ken, December 24 2026: "I'd like to add iPhone to our list of
 * supported devices", then "Write the full plan. All the tests, with steps and a place
 * to write each result". The history behind each part is in TODO.md, "iPhone: tapping a
 * response says nothing and records nothing".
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

            para("This plan tests whether Conversant works well enough on an iPhone to call it a supported device. Parts A to H must pass. Parts I to M find problems to fix or to describe in the instructions."),
            para("Parts B and C come early because paid speech services have failed on an iPhone before. If either one fails, send a problem report and stop. The fix could change how the app handles sound, and you’d have to repeat the later parts."),

            h1("1. What You Need"),
            bullet("An iPhone on iOS 26 or later. ", "Conversant can’t save files on older versions. Two phones are better than one, ideally a small one and a large one. Print a copy of this plan for each."),
            bullet("Conversant 0.15.48 or later. ", "Settings > About shows the version."),
            bullet("Your keys: ", "Anthropic, Azure Speech with its region, and Deepgram."),
            bullet("Another person ", "to be the conversation partner, and a second phone to call the test phone."),
            bullet("A Bluetooth speaker or earbuds, ", "for Part L only."),
            bullet("One night ", "for Part G."),
            para("Use a phone that doesn’t already have Conversant data you want to keep. Part H replaces what’s stored and Part M deletes it. Make up what you say, because a problem report can include the conversation."),

            h1("2. About This Phone"),
            table(["Item", "Write it here"], [
                ["iPhone model", ""],
                ["iOS version (Settings > General > About)", ""],
                ["Conversant version", ""],
                ["Tester name used in Conversant", ""],
                ["Date started", ""],
                ["Date finished", ""],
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
                ["Go to Settings > General. Copy your Anthropic key from an email or note, tap “Paste”, then “Test”.", "The key goes in and the test passes. Record how many tries “Paste” took."],
                ["Go to Settings > Speech > “Keys for paid services”. Add the Azure key and region, and the Deepgram key. Tap “Test” for each.", "Both tests pass."],
                ["Go to Settings > Troubleshooting and fill in “Tester name”.", "The name stays after you close and reopen Settings."],
                ["Go to Settings > Conversation > “Listening”. Check “Resume listening automatically after speaking a response”.", "The box is checked."],
                ["Close Settings and tap Listen.", "Listen turns red. Record whether the phone asked for the microphone."],
            ]),
            gap(),

            h1("Part B. Azure for Hearing and Speaking"),
            para("Azure is the service we recommend. Turn silent mode off and set the volume to a comfortable level before you start."),
            steps("B", [
                ["In Settings > Speech, choose “Azure transcription (paid)” and “Azure voice (paid)”. Tap “Test” beside the voice.", "You hear the voice clearly."],
                ["Close Settings and tap Listen. Wait for the tone.", "Listen turns red and you hear the tone. Record about how long it took."],
                ["Have your partner ask a question from about 3 feet away, after the tone.", "Their words appear, with the first words included. Four response options follow."],
                ["Tap a response option.", "You hear all of it, and it appears in the Conversation Pane."],
                ["Say nothing and look at Listen.", "It turns red again by itself."],
                ["Continue for at least 10 exchanges.", "Every reply is heard and shown. Write the number of exchanges and the number that went wrong."],
                ["Let your partner finish a question, then wait without tapping.", "The app says a holding phrase. Record whether it’s clear and as loud as the replies."],
                ["Have your partner speak again right after the holding phrase.", "Their words appear."],
                ["Tap a phrase on the Express Panel.", "You hear it and it’s shown."],
                ["Tap “Repeat what I said”, then “Ask them to repeat”.", "You hear both."],
                ["Turn off “Resume listening automatically after speaking a response”. Do 5 more exchanges, tapping Listen for each one.", "Listen turns red on the first tap every time, and your partner is heard every time."],
                ["Compare a reply spoken while Listen is off with the earlier ones.", "The same loudness and clearness."],
                ["Tap “End conversation” twice.", "Listen goes off and the screen clears."],
            ]),
            gap(),

            h1("Part C. Deepgram for Hearing and Speaking"),
            para("This is the setup that failed in November. In one test, tapped replies weren’t heard or recorded. In another, no sound went in or out."),
            steps("C", [
                ["Choose “Deepgram transcription (paid)” and “Deepgram voice (paid)”. Tap “Test” beside the voice.", "You hear the voice clearly."],
                ["Turn “Resume listening automatically after speaking a response” back on. Close Settings and tap Listen.", "Listen turns red and you hear the tone."],
                ["Have your partner ask a question, then tap a response option.", "You hear the reply and it’s shown. This is what failed on November 1."],
                ["Continue for at least 10 exchanges.", "Every reply is heard and shown. Write the number of exchanges and the number that went wrong."],
                ["Let your partner finish a question, then wait without tapping.", "You hear a holding phrase, and your partner is heard again afterwards."],
                ["Turn Listen off, then on. Have your partner speak. Do this 5 times.", "Your partner is heard all 5 times."],
                ["Close Conversant completely, reopen it, tap “Start”, and speak an Express Panel phrase before tapping Listen.", "You hear the phrase."],
            ]),
            gap(),

            h1("Part D. The iPhone’s Own Speech"),
            para("This is the free setup. If it does well, it could be what we recommend on an iPhone."),
            steps("D", [
                ["Choose “This browser’s own (free)” for hearing and “This device’s voices (free)” for speaking. Tap “Test” beside the voice.", "You hear the voice clearly."],
                ["Close Settings and tap Listen. Have your partner start talking after the tone.", "The first words are included. Record how long it took for words to appear."],
                ["Tap a response option.", "You hear all of it. The listening tone doesn’t play over it."],
                ["Continue for at least 10 exchanges.", "Every reply is heard and shown. Write the number of exchanges and the number that went wrong."],
                ["Have your partner talk for about 30 seconds without a long pause.", "The words keep appearing and Listen stays red."],
                ["Have your partner say nothing for 2 minutes, then speak.", "Listen is still red and the words appear."],
                ["Let your partner finish a question, then wait for a holding phrase. Tap a response option as soon as it ends.", "You hear the reply."],
                ["Compare what was heard with Parts B and C.", "Record which setup got the most words right."],
            ]),
            gap(),

            h1("Part E. A Paid Voice Only"),
            para("Someone who wants a better voice but doesn’t need paid hearing would use this setup."),
            steps("E", [
                ["Keep “This browser’s own (free)” for hearing. Choose “Azure voice (paid)”.", "“Test” beside the voice plays it."],
                ["Have a conversation of at least 10 exchanges.", "Every reply is heard and shown, and your partner is heard every time. Write both counts."],
                ["Compare a reply spoken just after Listen was on with one spoken after Listen has been off for a minute.", "The same loudness and clearness."],
                ["Switch to “Deepgram voice (paid)” and do 5 more exchanges.", "The same results."],
            ]),
            gap(),

            h1("Part F. Interruptions"),
            para("Do this part with Azure for hearing and speaking, then again with the iPhone’s own hearing and voice. Start each step with Listen red. After each one, come back to Conversant, have your partner ask a question, and tap a response option."),
            para("Write two results in each box, one for each setup. If you have to tap Listen or reopen the app to get going again, write that down."),
            steps("F", [
                ["Call the test phone and decline the call.", "Your partner is heard and the reply is spoken."],
                ["Call it again, answer, talk for 20 seconds, and hang up.", "The same."],
                ["Go to the Home Screen for 30 seconds, then come back.", "The same."],
                ["Lock the phone for one minute, then unlock it.", "The same."],
                ["Lock the phone for 10 minutes, then unlock it.", "The same."],
                ["Ask Siri a question, then come back.", "The same."],
                ["Let a one-minute timer go off while Conversant is showing, then stop it.", "The same."],
                ["Play a video with sound in another app, then come back.", "The same."],
                ["Leave the phone untouched with Listen on for longer than its screen timeout.", "Record whether the screen went dark, and what happened to listening."],
                ["Interrupt a reply: go to the Home Screen while it’s being spoken, then come back.", "Record what was heard and what’s shown. The next reply is spoken normally."],
            ]),
            gap(),

            h1("Part G. Left Open Overnight"),
            para("In November, an iPad left open overnight lost all sound, in and out. The app now looks for this and repairs it, but no device has confirmed the repair. Use Azure for hearing and speaking."),
            steps("G", [
                ["In the evening, do one exchange, then end the conversation. Leave Conversant on the screen and let the phone lock.", "The exchange works. Write down the time."],
                ["In the morning, unlock the phone. Don’t close or reload Conversant. Tap Listen and have your partner speak.", "Listen turns red, the tone plays, and the words appear. Write down the time."],
                ["Tap a response option.", "You hear the reply."],
                ["Send a problem report whether or not it worked.", "The report says which sound connections had stopped."],
                ["If it failed: tap Listen again. If that doesn’t help, end the conversation and wait one minute.", "Record what brought the sound back."],
            ]),
            gap(),

            h1("Part H. Saving, Backup and Restore"),
            steps("H", [
                ["Go to Settings > General and look under “Where Your Data Is Kept”. If you see “Ask the browser to keep my data”, tap it.", "It says your data is safe. Copy down the words if they say anything else."],
                ["In Settings > About Me, add your name, one person and one place.", "All three are there when you come back to About Me."],
                ["Close Conversant completely and reopen it.", "About Me, your keys and your settings are still there."],
                ["Open Settings > Conversation Review.", "Your earlier conversations are listed."],
                ["Go to Settings > General > “Settings backup” and tap “Backup settings”. Save the file to the Files app.", "The file is saved. Record each tap it took."],
                ["Change the person’s name in About Me and add a second place.", "Both changes are there."],
                ["Tap “Import settings…” and choose the file you saved.", "A card shows what the file holds and asks first. Then the app asks to restart."],
                ["Look at About Me and Conversation Review.", "The old name is back, the second place is gone, and your conversations are still there."],
                ["Restart the phone and open Conversant.", "Everything is still there."],
                ["Wait until a new version of Conversant is released, then open the app.", "It updates by itself and shows “What’s new”. Your data is still there."],
            ]),
            gap(),

            h1("Part I. Fitting the Screen"),
            para("Take a screenshot at each step. Check that nothing is cut off, covered by the camera cutout, or too close to the bar at the bottom to tap."),
            steps("I", [
                ["Hold the phone upright, with four response options showing.", "Every button can be read and tapped. Record any text that’s too small or cut off."],
                ["Turn the phone on its side, then back.", "The screen adjusts both ways, and the options and conversation are still there."],
                ["Sideways, turn it so the camera is on the left, then on the right.", "Nothing is hidden either way."],
                ["Upright, tap the outermost buttons on the Command Bar and in the bottom row of the Express Panel.", "Each does its own job, and the phone doesn’t leave the app."],
                ["In Settings > Screen Layout, tap “Use the suggested layout for this screen”, upright and then sideways.", "A layout that fits. Record which way up is easier to use."],
                ["In Settings > Express Panel and Keyboard, change “Bottom of the screen” to “Side of the screen”, then back.", "Record whether the side position is usable on a phone."],
                ["Try to zoom: pinch, then double-tap.", "The screen doesn’t change size."],
                ["Have someone who’d use Conversant, or a therapist, tap 10 different buttons.", "Write how many were hit on the first try."],
            ]),
            gap(),

            h1("Part J. Typing"),
            steps("J", [
                ["In Settings > Express Panel and Keyboard, choose “On-screen keyboard (app’s own)”. Close Settings and tap “In my own words”.", "Conversant’s keyboard appears and Apple’s doesn’t."],
                ["Type a sentence and tap “Speak”.", "Each tap types the right letter, and you hear the sentence. Record any letters you missed."],
                ["Have your partner ask a question. Open “In my own words”, type a few words, and tap “Reframe”.", "New response options use what you typed."],
                ["Choose “My physical keyboard” and tap “In my own words” again.", "Apple’s keyboard appears. Record whether it covers the box or the “Speak” button."],
                ["Close Apple’s keyboard and leave the window.", "The screen goes back to where it was, with nothing shifted."],
            ]),
            gap(),

            h1("Part K. Settings and About Me"),
            para("These screens were designed for a tablet, so expect them to be crowded."),
            steps("K", [
                ["Upright, open every tab in Settings, from General to About.", "You can reach every tab and read every heading. List any that don’t work."],
                ["Open each section on the Speech, Conversation, and Express Panel and Keyboard tabs.", "Every control can be reached and changed. Nothing overlaps."],
                ["Do the same two steps with the phone sideways.", "The same. Record which way is easier."],
                ["In About Me, answer three questions, including one with a list of choices and one you type.", "The answers are saved, and you can always see what you’re typing."],
                ["In Settings > Express Panel and Keyboard, change one button’s phrase.", "The new phrase shows on the panel and is spoken."],
                ["Tap the “?” at the top of Settings, then tap a control.", "You hear what the control does, and it doesn’t change."],
                ["In Settings > Practice, start a scenario and do 5 exchanges.", "The practice partner speaks, and your replies are spoken."],
            ]),
            gap(),

            h1("Part L. Silent Mode and Speakers"),
            steps("L", [
                ["Turn silent mode on. With “Azure voice (paid)”, tap an Express Panel phrase.", "Record whether you hear it."],
                ["Tap Listen, then tap a response option.", "Record whether you hear the tone and the reply."],
                ["Switch to “This device’s voices (free)” and tap a phrase.", "Record whether you hear it. Then turn silent mode off."],
                ["Use the phone’s volume buttons while a reply is being spoken, and again while Listen is red.", "Record whether both change the voice’s loudness."],
                ["Have your partner stand 6 feet away in a room with some noise.", "They can understand the replies. Record whether the phone heard them."],
                ["Connect a Bluetooth speaker or earbuds and do 5 exchanges.", "Record where the voice comes from, and whether your partner is still heard."],
                ["Turn the Bluetooth device off in the middle of the conversation.", "The voice comes from the phone, and listening still works."],
            ]),
            gap(),

            h1("Part M. Deleting Conversant"),
            para("Do this last. It deletes everything Conversant has stored on the phone."),
            steps("M", [
                ["In Settings > About, open “Delete Conversant from this device” and tap “Delete Conversant”.", "A red card says what will go and offers “Save a backup first”."],
                ["Tap “Save a backup first” and save the file.", "The file is saved and nothing has been deleted."],
                ["Tap “Delete Conversant” again, then “Continue”, then “Delete”.", "A page says what was deleted. Copy down anything it lists as left over."],
                ["Touch and hold the Conversant icon on the Home Screen and delete it.", "Record the exact words of the menu."],
                ["Open the phone’s Settings, then Apps > Safari > Advanced > Website Data, and look for volksswitch.org.", "Record whether it’s still listed."],
                ["Install Conversant again as in Part A, and import the backup.", "Everything comes back except your keys."],
            ]),
            gap(),

            h1("4. Summary"),
            para("Fill this in when you finish."),
            table(["Part", "Needed for support?", "Pass or fail", "Notes"], [
                ["A. Installing and setting up", "Yes", "", ""],
                ["B. Azure", "Yes", "", ""],
                ["C. Deepgram", "Yes", "", ""],
                ["D. The iPhone’s own speech", "Yes", "", ""],
                ["E. A paid voice only", "Yes", "", ""],
                ["F. Interruptions", "Yes", "", ""],
                ["G. Left open overnight", "Yes", "", ""],
                ["H. Saving, backup and restore", "Yes", "", ""],
                ["I. Fitting the screen", "Fix what’s unusable", "", ""],
                ["J. Typing", "Fix what’s unusable", "", ""],
                ["K. Settings and About Me", "Fix what’s unusable", "", ""],
                ["L. Silent mode and speakers", "Goes in the instructions", "", ""],
                ["M. Deleting Conversant", "Goes in the instructions", "", ""],
            ], [3160, 2200, 1500, 2500]),
            gap(),

            h1("5. What the Results Decide"),
            table(["Result", "What happens next"], [
                ["B or C fails", "We fix the app’s sound first. Then all of Parts B to G are repeated on the new version."],
                ["B and D pass, and C fails", "Your call: support the iPhone with Azure or the phone’s own speech, and say Deepgram doesn’t work there yet."],
                ["D does as well as B", "Your call: recommend the iPhone’s own hearing, so an iPhone user needs no speech account to hear the other person."],
                ["G fails", "The November repair isn’t enough. That matters for the iPad too."],
                ["I, J or K finds something unusable", "We fix it before announcing support, or say which way to hold the phone."],
                ["A to H pass on two phones", "The iPhone is ready to be listed as supported. The User Manuals and other documents are updated, including instructions for the iPhone."],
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
