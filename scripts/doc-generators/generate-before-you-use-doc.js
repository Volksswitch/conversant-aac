/* Generates docPath("Conversant AAC Before You Use It (draft).docx") - the notes that apply
 * to everyone who uses Conversant, beta tester or not.
 *
 * WHY THIS EXISTS. Ken, December 7 2026: Conversant is on a public website, anyone can run
 * it, and Volksswitch will never gatekeep who uses it. So the cautions that apply to every
 * user (it comes as is, keep another way to communicate, you decide what is said, follow
 * the rules where you are) can't sensibly be something only beta testers sign. They were
 * split out of the beta tester agreement into this document, which nobody signs. The beta
 * tester agreement now covers only what is different about the beta, and points here.
 * This is also the starting point for the terms of use at public release.
 *
 * STATUS: a draft for a lawyer to review, alongside the agreement. Not published.
 *
 * READER: the user, so "you" is the user throughout.
 *
 * Run: node generate-before-you-use-doc.js
 */
const { docPath } = require('./doc-paths');
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Header, Footer, AlignmentType, LevelFormat,
        HeadingLevel, PageNumber } = require('docx');

const NAME = "Conversant AAC Before You Use It (draft).docx";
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
            children: [new TextRun({ text: "Conversant AAC: Before You Use It", italics: true, color: "808080", size: 18, font: "Arial" })],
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
                children: [new TextRun({ text: "Before You Use It", bold: true, size: 32, color: "444444" })] }),
            new Paragraph({ spacing: { before: 0, after: 240 },
                children: [new TextRun({ text: "Kenneth R. Hackbarth  |  Volksswitch.org  |  Last updated December 7, 2026", size: 20, color: "808080" })] }),

            para(new TextRun({ text: "Draft for review. A lawyer hasn’t reviewed this yet, and it isn’t published.", italics: true, color: "C00000" })),
            para("Conversant AAC is free, and anyone can use it. You don’t need to sign anything. Please read these notes first, though. They apply to everyone who uses Conversant."),

            h1("1. Conversant Comes As Is"),
            para("Volksswitch provides Conversant free of charge and “as is.” We don’t promise that it will work, that it will be available when you need it, or that its suggestions will be right. It changes often, and updates install themselves when you open it."),
            para("As far as the law allows, Volksswitch and the people who work on Conversant aren’t responsible for any loss or harm that comes from using Conversant, or from not being able to use it. The license that comes with Conversant, the Apache License 2.0, says the same."),
            para("Conversant isn’t a medical device, and no government agency has reviewed it."),

            h1("2. Keep Another Way to Communicate"),
            para("Don’t let Conversant be your only way to communicate. Keep your usual device or method with you and ready to use, especially for anything urgent, medical, or an emergency."),
            para("Conversant can stop working for reasons outside your control: no internet connection, a problem at the AI or speech company, a dead battery, or a fault in the app."),

            h1("3. You Decide What Is Said"),
            para("Conversant suggests replies, but nothing is said until you tap one. An AI writes the suggestions, and they can be wrong. A suggestion can get a fact about you wrong, misunderstand what the other person said, or say something you wouldn’t. Check each one before you tap it. You’re responsible for what you choose to say."),

            h1("4. The People You Talk With"),
            bullet("Tell them Conversant listens. ", "To suggest replies, it sends what they say to an online speech service. The “My device listens and speaks for me” button on the Express Panel tells them in one tap."),
            bullet("Follow the rules where you are. ", "Some schools, workplaces, care programs and clinics don’t allow a device that listens. Where it isn’t allowed, keep Listen off. You can still use your own phrases and type what you want to say."),
            bullet("Know the law where you are. ", "Laws about recording conversations differ from state to state. You’re responsible for using Conversant where and how the law allows."),

            h1("5. Your Information"),
            bullet("Saved on your device. ", "Your conversations, your About Me answers and your settings are saved on your device. Conversant never sends what you or anyone else said to Volksswitch, except in a problem report you choose to send."),
            bullet("Sent to the services you choose. ", "To work, Conversant sends the other person’s speech to a speech service, and the conversation to an AI company. Those accounts are yours, under the terms you accepted when you signed up. Check whether those terms suit medical appointments and other private conversations."),
            para("The full details are in “Your Security and Privacy”, on the Conversant documents page: " + DOCS_PAGE),

            h1("6. Who Conversant Is Designed For"),
            para("Conversant is designed for adults. It has no controls yet for younger users, such as limits on the topics the AI suggests."),
        ],
    }],
});

Packer.toBuffer(doc).then((buf) => {
    fs.writeFileSync(docPath(NAME), buf);
    console.log('Wrote ' + docPath(NAME));
});
