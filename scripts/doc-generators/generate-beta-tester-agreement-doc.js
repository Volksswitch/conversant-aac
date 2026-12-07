/* Generates docPath("Conversant AAC Beta Tester Agreement (draft).docx") - the one-page
 * agreement each beta tester accepts before testing.
 *
 * WHY THIS EXISTS. Ken, December 7 2026, after a care organization sent ten privacy and
 * legal questions about a tester: Volksswitch is a small company with no lawyers on staff,
 * the beta will surface problems that get patched, and nothing a tester received said what
 * the beta is, what Volksswitch can’t promise, or that a tester should keep another way to
 * communicate. The beta is limited to adults with legal capacity precisely so that each
 * tester can accept something like this themselves.
 *
 * ONE AGREEMENT, PAID OR NOT (Ken, December 7 2026: "Merge the two agreements"). The
 * USSAAC mini grant had planned its own "paid-tester agreement and consent" (grant task
 * T11). Its decided wording is here instead: the payment section, the income notice, and
 * that an AI assistant helps read what testers send. A tester accepts one document and a
 * lawyer reviews one document.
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
            para("Thank you for testing Conversant AAC. Before you start, please read this agreement and tell us you accept it. It says what the beta is, what we ask of you, and what Volksswitch can and can’t promise."),

            h1("1. Who Can Take Part"),
            para("You must be 18 or older and make your own legal decisions. That means no one, such as a guardian, has been appointed to make decisions for you."),
            para("Conversant works in English only for now, so you need to communicate in English."),
            para("A helper can read this with you and help you reply. The agreement is yours, though, and only you can accept it."),

            h1("2. Conversant Is Test Software"),
            para("Conversant is still being built. During the beta you’ll find problems we haven’t found yet, and the app will change often, sometimes every few days. A feature may work differently from one week to the next, or stop working until we fix it."),
            para("Conversant isn’t a medical device, and no government agency has reviewed it."),

            h1("3. Keep Another Way to Communicate"),
            para("Don’t let Conversant be your only way to communicate. Keep your usual device or method with you and ready to use, especially for anything urgent, medical, or an emergency."),
            para("Conversant can stop working for reasons outside your control: no internet connection, a problem at the AI or speech company, a dead battery, or a fault in the app."),

            h1("4. You Decide What Is Said"),
            para("Conversant suggests replies, but nothing is said until you tap one. An AI writes the suggestions, and they can be wrong. A suggestion can get a fact about you wrong, misunderstand what the other person said, or say something you wouldn’t. Check each one before you tap it. You’re responsible for what you choose to say."),

            h1("5. The People You Talk With"),
            bullet("Tell them Conversant listens. ", "To suggest replies, it sends what they say to an online speech service. The “My device listens and speaks for me” button on the Express Panel tells them in one tap."),
            bullet("Follow the rules where you are. ", "Some schools, workplaces, care programs and clinics don’t allow a device that listens. Where it isn’t allowed, keep Listen off. You can still use your own phrases and type what you want to say."),
            bullet("Know the law where you are. ", "Laws about recording conversations differ from state to state. You’re responsible for using Conversant where and how the law allows."),

            h1("6. Your Information"),
            bullet("Saved on your device. ", "Your conversations, your About Me answers and your settings are saved on your device. Conversant never sends your conversations to Volksswitch, except in a problem report you choose to send."),
            bullet("Sent to other companies. ", "To work, Conversant sends the other person’s speech to a speech company, and the conversation to an AI company (Anthropic). Neither has a health privacy agreement with Volksswitch. Keep that in mind when you use Conversant at medical appointments or for other private conversations."),
            bullet("Your accounts during the beta. ", "Volksswitch provides the AI account and, if you need one, the speech account. We turn those keys off when the beta ends or when you leave it."),
            bullet("Reports to Volksswitch. ", "About once a week, Conversant sends us counts and timings, never words. You can turn this off in Settings > Troubleshooting, under “Weekly reports”. We delete these reports when the beta ends. A problem report goes only when you send it, after you’ve read it, and it can include a conversation."),
            bullet("Help reading what you send. ", "Volksswitch uses an AI assistant (Claude, from Anthropic) to help read the reports and messages you send us, including any conversation in a problem report."),
            para("The full details are in “Your Security and Privacy”, on the Conversant documents page: " + DOCS_PAGE),

            h1("7. What Volksswitch Can’t Promise"),
            para("Volksswitch provides Conversant “as is.” We don’t promise that it will work, that it will be available when you need it, or that its suggestions will be right. We may change the beta or end it at any time."),
            para("As far as the law allows, Volksswitch and the people who work on Conversant aren’t responsible for any loss or harm that comes from using Conversant, or from not being able to use it."),

            h1("8. Payment"),
            para("Some testers are paid for taking part. If you’re one of them, we’ll tell you before you start. The pay is for taking part, not for how much you use Conversant:"),
            bullet("$250 ", "if you set Conversant up, use it when a conversation comes up, and take part in the first check-in and the exit conversation."),
            bullet("$100 ", "if you set it up during the paid weeks and then stop, or try it and it won’t work for you."),
            bullet("Nothing ", "if you never start."),
            para("This pay is income. If you get SSI, SSDI, Medicaid or other benefits, you may need to report it, and it could lower a payment. Social Security’s Ticket to Work Help Line gives free advice at 1-866-968-7842."),

            h1("9. Leaving the Beta"),
            para("You can leave at any time, for any reason. Just tell us. Volksswitch can also end your part in the beta, and we’ll tell you if we do."),
            para("When you leave or the beta ends, we turn off the keys we gave you. What’s saved on your device stays yours. To remove it, use “Delete Conversant from this device” in Settings > About."),

            h1("10. How to Accept"),
            para("Reply to the email this came with and write “I agree”. Keep a copy of this agreement for yourself. If anything here is unclear, ask us before you reply: ken@volksswitch.org."),
        ],
    }],
});

Packer.toBuffer(doc).then((buf) => {
    fs.writeFileSync(docPath(NAME), buf);
    console.log('Wrote ' + docPath(NAME));
});
