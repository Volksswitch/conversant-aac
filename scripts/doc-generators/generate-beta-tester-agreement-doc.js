/* Generates docPath("Conversant AAC Beta Tester Agreement (draft).docx") - what each beta
 * tester accepts before testing.
 *
 * WHY THIS EXISTS. Ken, December 7 2026, after a care organization sent ten privacy and
 * legal questions about a tester: Volksswitch is a small company with no lawyers on staff,
 * and nothing a tester received said what the beta is or what Volksswitch does with them.
 *
 * IT IS NOT PERMISSION TO USE THE APP (Ken, December 7 2026). Conversant is on a public
 * website, anyone can run it, and Volksswitch will never gatekeep who uses it. So the notes
 * that apply to everyone (as is, keep another way to communicate, you decide what is said,
 * follow the rules where you are) moved to "Before You Use It", which nobody signs. This
 * agreement covers only what is DIFFERENT about the beta: the accounts Volksswitch owns and
 * pays for, the information collected about a named tester, the AI that helps read it,
 * pay, and leaving. Add a term here only if it is specific to the beta.
 *
 * ONE AGREEMENT, PAID OR NOT (Ken, December 7 2026: "Merge the two agreements"). The
 * USSAAC mini grant had planned its own "paid-tester agreement and consent" (grant task
 * T11). Its decided wording is here instead: the payment section, the income notice, and
 * that an AI assistant helps read what testers send.
 *
 * STATUS: a draft for a lawyer to review. Not in use. Once reviewed, the .docx becomes the
 * source of truth and this generator should be retired (the overwrite guard in doc-paths.js
 * refuses to replace an edited document unless forced).
 *
 * READER: the tester, so "you" is the tester throughout.
 *
 * Run: node generate-beta-tester-agreement-doc.js
 */
const { docPath } = require('./doc-paths');
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Header, Footer, AlignmentType, LevelFormat,
        HeadingLevel, PageNumber } = require('docx');

const NAME = "Conversant AAC Beta Tester Agreement (draft).docx";
const MARGIN = 1440;

const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, children: [new TextRun(text)] });
const para = (...runs) => new Paragraph({ spacing: { before: 0, after: 160 },
    children: runs.map((r) => typeof r === 'string' ? new TextRun(r) : r) });
const bullet = (label, text) => new Paragraph({
    numbering: { reference: "bullets", level: 0 },
    spacing: { before: 0, after: 80 },
    children: [new TextRun({ text: label, bold: true }), new TextRun(text)],
});
const grey = (text) => new TextRun({ text, size: 18, font: "Arial", color: "808080" });

const DOCS_PAGE = "https://volksswitch.org/index.php/conversant-documents/";

const doc = new Document({
    styles: {
        default: { document: { run: { font: "Arial", size: 24 } } },
        paragraphStyles: [
            { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
                run: { size: 28, bold: true, font: "Arial", color: "1F4E79" },
                paragraph: { spacing: { before: 280, after: 140 }, keepNext: true, outlineLevel: 0 } },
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
        properties: { page: { size: { width: 12240, height: 15840 },
            margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN } } },
        headers: { default: new Header({ children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: "Conversant AAC: Beta Tester Agreement", italics: true, color: "808080", size: 18, font: "Arial" })],
        })] }) },
        footers: { default: new Footer({ children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
                grey("Volksswitch.org  |  December 2026  |  Draft for review  |  Page "),
                new TextRun({ children: [PageNumber.CURRENT], size: 18, font: "Arial", color: "808080" }),
                grey(" of "),
                new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, font: "Arial", color: "808080" }),
            ],
        })] }) },
        children: [
            new Paragraph({ spacing: { before: 0, after: 60 },
                children: [new TextRun({ text: "Conversant AAC", bold: true, size: 44, color: "1F4E79" })] }),
            new Paragraph({ spacing: { before: 0, after: 80 },
                children: [new TextRun({ text: "Beta Tester Agreement", bold: true, size: 32, color: "444444" })] }),
            new Paragraph({ spacing: { before: 0, after: 240 },
                children: [new TextRun({ text: "Kenneth R. Hackbarth  |  Volksswitch.org  |  Last updated December 7, 2026", size: 20, color: "808080" })] }),

            para(new TextRun({ text: "Draft for review. A lawyer hasn’t reviewed this yet, and it isn’t in use.", italics: true, color: "C00000" })),
            para("Thank you for testing Conversant AAC. Anyone can use Conversant, and this agreement isn’t about that. It covers what’s different about the beta: the accounts we give you, what we collect about you, and pay. Please read it and tell us you accept it before you start."),
            para("Please also read “Before You Use It”, on the Conversant documents page. Its notes apply to everyone, including you: Conversant comes as is, keep another way to communicate, and you decide what is said. " + DOCS_PAGE),

            h1("1. Who Can Take Part"),
            para("You must be 18 or older and make your own legal decisions. That means no one, such as a guardian, has been appointed to make decisions for you."),
            para("Conversant works in English only for now, so you need to communicate in English."),
            para("A helper can read this with you and help you reply. The agreement is yours, though, and only you can accept it."),

            h1("2. A Beta Changes Often"),
            para("During the beta you’ll find problems we haven’t found yet, and the app will change often, sometimes every few days. A feature may work differently from one week to the next, or stop working until we fix it. We may change the beta or end it at any time."),

            h1("3. The Accounts We Give You"),
            bullet("They’re ours. ", "Volksswitch gives you the AI account and, if you need one, the speech account. We own them and pay for them. Use them only for Conversant, and don’t share the keys with anyone."),
            bullet("We see how much they’re used. ", "We can see how much each key is used, so we can keep costs in check."),
            bullet("No health privacy agreement. ", "Neither the AI company (Anthropic) nor the speech company has a health privacy agreement with Volksswitch for these accounts. Keep that in mind at medical appointments and in other private conversations."),
            bullet("We turn them off ", "when the beta ends or when you leave it."),

            h1("4. What We Collect About You"),
            bullet("Weekly reports. ", "About once a week, Conversant sends us counts and timings, with the tester name we give you, never what anyone said. You can turn this off in Settings > Troubleshooting, under “Weekly reports”."),
            bullet("Problem reports. ", "A problem report goes only when you send it, after you’ve read it, and it can include a conversation."),
            bullet("Talking with us. ", "We’ll ask to talk with you during the beta and at the end, and keep notes on what you tell us."),
            bullet("Help reading what you send. ", "Volksswitch uses an AI assistant (Claude, from Anthropic) to help read the reports and messages you send us, including any conversation in a problem report."),
            bullet("Deleted at the end. ", "We delete the weekly reports when the beta ends."),

            h1("5. Payment"),
            para("Some testers are paid for taking part. If you’re one of them, we’ll tell you before you start. The pay is for taking part, not for how much you use Conversant:"),
            bullet("$250 ", "if you set Conversant up, use it when a conversation comes up, and take part in the first check-in and the exit conversation."),
            bullet("$100 ", "if you set it up during the paid weeks and then stop, or try it and it won’t work for you."),
            bullet("Nothing ", "if you never start."),
            para("This pay is income. If you get SSI, SSDI, Medicaid or other benefits, you may need to report it, and it could lower a payment. Social Security’s Ticket to Work Help Line gives free advice at 1-866-968-7842."),

            h1("6. Leaving the Beta"),
            para("You can leave at any time, for any reason. Just tell us. Volksswitch can also end your part in the beta, and we’ll tell you if we do."),
            para("When you leave, we turn off the keys we gave you. You’re free to keep using Conversant with accounts of your own. What’s saved on your device stays yours. To remove it, use “Delete Conversant from this device” in Settings > About."),

            h1("7. How to Accept"),
            para("Reply to the email this came with and write “I agree”. Keep a copy of this agreement for yourself. If anything here is unclear, ask us before you reply: ken@volksswitch.org."),
        ],
    }],
});

Packer.toBuffer(doc).then((buf) => {
    fs.writeFileSync(docPath(NAME), buf);
    console.log('Wrote ' + docPath(NAME));
});
