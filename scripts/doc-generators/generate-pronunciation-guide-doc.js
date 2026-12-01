/* Generates docPath("Conversant AAC Pronunciation Guide.docx") - a short guide for users
 * and the people who help them: how to make Conversant say a word the way it should be
 * said, using the "How to say it" boxes and the "Words the voice gets wrong" list.
 *
 * WHY THIS EXISTS. Ken asked (November 30 2026) for a user-level document on using IPA to
 * fix pronunciations. Conversant does not send IPA to any voice yet (the IPA Pronunciation
 * Manual is a test of what the services would accept), so this guide covers RESPELLING,
 * which works on every voice today. A "sound key" that turns a simple respelling into IPA
 * is recorded in TODO.md; when it is built, this guide gains a section for it.
 *
 * ⚠ VOLKSSWITCH IS NOT AN EXAMPLE HERE. Ken says it with a V, not the German F, so the
 * "Folks-switch" respelling used in old probes is wrong for him.
 *
 * ⚠ EVERY SCREEN NAME WAS CHECKED AGAINST THE APP'S SOURCE (November 30 2026): the tab
 * names in index.html, the About Me rows and box placeholders in worldview-ui.js, the
 * Express Panel box in express-editor.js, and the word list in spoken-words-editor.js.
 * Check them again before changing a step.
 *
 * Run: node generate-pronunciation-guide-doc.js
 */
const { docPath } = require('./doc-paths');
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        Header, Footer, AlignmentType, LevelFormat,
        HeadingLevel, BorderStyle, WidthType, ShadingType,
        PageNumber } = require('docx');

const PAGE_W = 12240;
const MARGIN = 1440;
// Prose gets the curly apostrophe the house style uses; examples keep what you would type.
const curl = (t) => String(t).replace(/'/g, '’');

const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border,
                  insideHorizontal: border, insideVertical: border };
const cellMargins = { top: 80, bottom: 80, left: 120, right: 120 };

function heading1(text) {
    return new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, children: [new TextRun(curl(text))] });
}
function para(text) {
    return new Paragraph({ spacing: { before: 0, after: 160 }, children: [new TextRun(curl(text))] });
}
function bullet(label, text) {
    const children = text === undefined ? [new TextRun(curl(label))]
        : [new TextRun({ text: curl(label), bold: true }), new TextRun(curl(text))];
    return new Paragraph({ numbering: { reference: "bullets", level: 0 },
        spacing: { before: 0, after: 100 }, children });
}
function step(text) {
    return new Paragraph({ numbering: { reference: "steps", level: 0 },
        spacing: { before: 0, after: 100 }, children: [new TextRun(curl(text))] });
}
function emptyPara() { return new Paragraph({ children: [] }); }

function simpleTable(headers, rows, widths) {
    const headerCell = (text, w) => new TableCell({
        width: { size: w, type: WidthType.DXA },
        shading: { type: ShadingType.CLEAR, fill: "D5E8F0" }, margins: cellMargins,
        children: [new Paragraph({ spacing: { before: 0, after: 0 }, keepNext: true,
            children: [new TextRun({ text: curl(text), bold: true })] })] });
    const bodyCell = (cell, w) => {
        const isObj = typeof cell === 'object' && cell !== null;
        const text = isObj ? cell.text : cell;
        return new TableCell({ width: { size: w, type: WidthType.DXA }, margins: cellMargins,
            children: [new Paragraph({ spacing: { before: 0, after: 0 },
                children: [new TextRun({ text: isObj && cell.code ? text : curl(text), bold: isObj && !!cell.bold,
                    font: isObj && cell.code ? "Courier New" : undefined })] })] });
    };
    return new Table({ width: { size: 9360, type: WidthType.DXA }, borders,
        rows: [
            new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => headerCell(h, widths[i])) }),
            ...rows.map(r => new TableRow({ cantSplit: true, children: r.map((c, i) => bodyCell(c, widths[i])) })),
        ] });
}

const typed = (t) => ({ text: t, code: true });

const doc = new Document({
    styles: {
        default: { document: { run: { font: "Arial", size: 22 } } },
        paragraphStyles: [
            { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
                run: { size: 30, bold: true, font: "Arial", color: "1F4E79" },
                paragraph: { spacing: { before: 320, after: 180 }, outlineLevel: 0, keepNext: true } },
        ]
    },
    numbering: { config: [
        { reference: "bullets",
            levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
                style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
        { reference: "steps",
            levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
                style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ] },
    sections: [{
        properties: { page: { size: { width: PAGE_W, height: 15840 },
            margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN } } },
        headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: "Conversant AAC — Pronunciation Guide", italics: true, color: "808080", size: 18, font: "Arial" })] })] }) },
        footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
            children: [
                new TextRun({ text: "Volksswitch.org  |  November 2026  |  Page ", size: 18, font: "Arial", color: "808080" }),
                new TextRun({ children: [PageNumber.CURRENT], size: 18, font: "Arial", color: "808080" }),
                new TextRun({ text: " of ", size: 18, font: "Arial", color: "808080" }),
                new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, font: "Arial", color: "808080" }),
            ] })] }) },
        children: [
            new Paragraph({ spacing: { before: 0, after: 60 },
                children: [new TextRun({ text: "Conversant AAC", bold: true, size: 44, color: "1F4E79" })] }),
            new Paragraph({ spacing: { before: 0, after: 60 },
                children: [new TextRun({ text: "Pronunciation Guide", bold: true, size: 32, color: "444444" })] }),
            new Paragraph({ spacing: { before: 0, after: 80 },
                children: [new TextRun({ text: "How to make the voice say a word the way you say it", italics: true, size: 24, color: "555555" })] }),
            new Paragraph({ spacing: { before: 0, after: 320 },
                children: [new TextRun({ text: "Kenneth R. Hackbarth  |  Volksswitch.org  |  November 2026  |  Last updated November 30, 2026", size: 20, color: "808080" })] }),

            // ===== 1 =====
            heading1("1. What This Is For"),
            para("Conversant's voice works out how to say a word from its spelling. Most of the time it gets it right. When it doesn't, you can type the word the way it sounds, and the voice will say that instead. This is called respelling."),
            para("Respelling helps most with:"),
            bullet("Names. ", "Your own name, the people in your life, and their nicknames."),
            bullet("Places and brands. ", "A local town, a restaurant, a store with an unusual name."),
            bullet("Medical words and medicine names. ", "Words you need said clearly at the doctor's office."),
            bullet("Short forms. ", "“lol” said as letters, or “btw” heard as “by the way”."),
            para("The words on screen don't change. Only the voice uses the respelling, so the other person hears the word said right while the screen and your saved conversations keep the real spelling."),

            // ===== 2 =====
            heading1("2. Listen First"),
            para("Only respell a word the voice gets wrong. A respelling is a repair, and respelling a word the voice already says well can make it worse."),
            para("Every box where you type a respelling has a speaker button beside it. With the box empty, the button says the word as written. Tap it first and listen. If it sounds right, leave the box empty."),
            para("Different voices say words differently. If you change voices in Settings, listen to your respelled words again."),

            // ===== 3 =====
            heading1("3. Where to Type It"),
            para("Open Settings, then go to the place in this table. Names you fix in About Me are fixed everywhere the app says them, including in the suggestions the AI writes."),
            simpleTable(
                ["To fix", "Go to", "Type it in"],
                [
                    [{ text: "Your own name", bold: true }, "“About Me” tab, then “About You”", "The question “If the voice says your name wrong, how should it be said?”"],
                    [{ text: "A person's name or nickname", bold: true }, "“About Me” tab, then “People in Your Life”, then the person", "The box under their name, or under what you call them"],
                    [{ text: "A place", bold: true }, "“About Me” tab, then “My Places”, then the place", "The box under the place name"],
                    [{ text: "A topic", bold: true }, "“About Me” tab, then “My Topics”, then the topic", "The box under the topic name"],
                    [{ text: "An Express Panel phrase", bold: true }, "“Express Panel and Keyboard” tab. Tap the button in the Express Panel", "“How to say it (optional)”"],
                    [{ text: "Any other word", bold: true }, "“Speech” tab, “Words the voice gets wrong”. Tap “+ Add a word”", "Type the word in the first box and how to say it in the second"],
                ], [2200, 3460, 3700]),
            emptyPara(),
            para("A word on the “Words the voice gets wrong” list is said your way everywhere: in Express Panel phrases, Commands phrases, the AI's suggestions, and anything you type in “In my own words”."),

            // ===== 4 =====
            heading1("4. How to Respell a Word"),
            step("Split the word into its spoken parts, with a hyphen between them: “Shiv-awn”."),
            step("Spell each part like a common English word that sounds the same: “Wah-keen” for Joaquin."),
            step("If a whole word sounds like another word, just use that word: “Win” for one common way of saying Nguyen."),
            step("Put spaces between letters to have them said one by one: “L O L”."),
            step("Write out a short form in full to have the full words said: “by the way” for “btw”."),
            step("Tap the speaker button after every change. Small changes make a difference, so try a few spellings."),
            para("Ask the person how they say their own name. A name can be said more than one way, and their way is the right one."),

            // ===== 5 =====
            heading1("5. Examples"),
            para("These show the kind of thing to type. Use them only if your voice gets the word wrong, and listen to check."),
            simpleTable(
                ["Written", "Type this", "Why it helps"],
                [
                    [{ text: "Siobhan", bold: true }, typed("Shiv-awn"), "An Irish name spelled nothing like it sounds"],
                    [{ text: "Joaquin", bold: true }, typed("Wah-keen"), "A Spanish name. The voice may say the J"],
                    [{ text: "Nguyen", bold: true }, typed("Win"), "One common way to say it. Ask the person"],
                    [{ text: "Worcester", bold: true }, typed("Wuss-ter"), "A place name with silent letters"],
                    [{ text: "Hermès", bold: true }, typed("Air-mez"), "A brand with a French spelling"],
                    [{ text: "lol", bold: true }, typed("L O L"), "Said as three letters"],
                    [{ text: "btw", bold: true }, typed("by the way"), "The other person hears the full words. The screen still shows “btw”"],
                ], [2000, 2400, 4960]),
            emptyPara(),

            // ===== 6 =====
            heading1("6. Things to Watch For"),
            bullet("Words with two meanings. ", "The “Words the voice gets wrong” list changes a word everywhere. Don't add a word that's said two ways, like “read” or “live”, or you'll fix one and break the other."),
            bullet("Names that are also everyday words. ", "If a friend is called Bill or Rose, think twice before respelling their name. The respelling would also be used for “Bill” at the start of a sentence like “Bill me later.”"),
            bullet("Which part of a word is stressed. ", "Respelling fixes the sounds but can't always fix which part of the word gets the weight. If you can't get a word right, let us know through the contact page at volksswitch.org."),
            bullet("Changing voices. ", "A respelling that's perfect in one voice may need a small change in another."),
        ]
    }]
});

Packer.toBuffer(doc).then((buf) => {
    const out = docPath("Conversant AAC Pronunciation Guide.docx");
    fs.writeFileSync(out, buf);
    console.log("Wrote " + out);
});
