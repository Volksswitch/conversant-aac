/* Generates docPath("Conversant AAC Questions for a Lawyer and an Insurance Agent.docx").
 *
 * WHY THIS EXISTS. Ken, December 7 2026: the beta tester agreement and the notes for every
 * user ("Before You Use It") need one review by a small-business lawyer, and Volksswitch's
 * insurance needs checking against the beta. This is the list of questions he brings to
 * each, with enough background that neither meeting is spent on explanation.
 *
 * ⚠ THIS SOURCE IS IN A PUBLIC REPOSITORY: no tester names, no care organization's name.
 * The .docx itself is git-ignored.
 *
 * READER: Ken, who asks the questions. The questions are in his voice ("my policy").
 *
 * Run: node generate-legal-insurance-questions-doc.js
 */
const { docPath } = require('./doc-paths');
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Header, Footer, AlignmentType, LevelFormat,
        HeadingLevel, PageNumber } = require('docx');

const NAME = "Conversant AAC Questions for a Lawyer and an Insurance Agent.docx";
const MARGIN = 1440;

const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, children: [new TextRun(text)] });
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, children: [new TextRun(text)] });
const para = (...runs) => new Paragraph({ spacing: { before: 0, after: 160 },
    children: runs.map((r) => typeof r === 'string' ? new TextRun(r) : r) });
const bullet = (text) => new Paragraph({
    numbering: { reference: "bullets", level: 0 },
    spacing: { before: 0, after: 80 },
    children: [new TextRun(text)],
});
const q = (text) => new Paragraph({
    numbering: { reference: "questions", level: 0 },
    spacing: { before: 0, after: 120 },
    children: [new TextRun(text)],
});
const grey = (text) => new TextRun({ text, size: 18, font: "Arial", color: "808080" });

const doc = new Document({
    styles: {
        default: { document: { run: { font: "Arial", size: 24 } } },
        paragraphStyles: [
            { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
                run: { size: 28, bold: true, font: "Arial", color: "1F4E79" },
                paragraph: { spacing: { before: 280, after: 140 }, keepNext: true, outlineLevel: 0 } },
            { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
                run: { size: 24, bold: true, font: "Arial", color: "1F4E79" },
                paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 1 } },
        ],
    },
    numbering: {
        config: [
            { reference: "bullets",
                levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
                    style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
            { reference: "questions",
                levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
                    style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
        ],
    },
    sections: [{
        properties: { page: { size: { width: 12240, height: 15840 },
            margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN } } },
        headers: { default: new Header({ children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: "Conversant AAC: Questions for a Lawyer and an Insurance Agent", italics: true, color: "808080", size: 18, font: "Arial" })],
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
                children: [new TextRun({ text: "Questions for a Lawyer and an Insurance Agent", bold: true, size: 32, color: "444444" })] }),
            new Paragraph({ spacing: { before: 0, after: 240 },
                children: [new TextRun({ text: "Kenneth R. Hackbarth  |  Volksswitch.org  |  Last updated December 7, 2026", size: 20, color: "808080" })] }),

            para("These are the questions to bring to an insurance agent and to a small-business lawyer about the Conversant AAC beta test. Each part starts with the background that person needs. Ask the insurance agent first, because the lawyer will want to know what your insurance covers."),

            h1("1. Background"),
            bullet("Volksswitch is a Colorado LLC, not a nonprofit. It carries professional liability insurance with State Farm."),
            bullet("Conversant AAC is free, open-source software (Apache License 2.0) for people who can’t speak. It listens to the other person, uses AI to suggest replies, and speaks the one the user picks. Anyone can use it from a public website, and Volksswitch doesn’t control who does."),
            bullet("Conversant sends the other person’s speech to a speech-to-text company and the conversation text to an AI company (Anthropic). It keeps no sound. Conversations are saved as text on the user’s own device."),
            bullet("A beta test runs now with a few unpaid testers, and from about February to August 2027 with up to 15 paid testers. A USSAAC mini grant pays them: $250 each, at least $100 for one who stops early, and $150 each to up to three who help write the report. The grant pays only these stipends, not legal or insurance costs."),
            bullet("Testers must be adults who make their own legal decisions, and they live in several states. Volksswitch takes each tester’s word that they meet these requirements and makes no effort to check. It knows nothing about members of the public who use Conversant. Anyone who downloads and runs it is invisible to Volksswitch, so it can’t know their age, whether they have a guardian, or anything else about them."),
            bullet("Volksswitch gives each one an AI account and, if needed, a speech account, which Volksswitch owns and pays for. About once a week the app sends Volksswitch a report of counts and timings with the tester’s name, never words. An AI assistant helps Volksswitch read testers’ reports and messages."),
            bullet("A care organization in Illinois, where one tester gets therapy, sent ten privacy and legal questions. Volksswitch answered them, declined to sign a business associate agreement (BAA), and promised to delete the weekly reports when the beta ends."),
            bullet("Two drafts are attached: “Before You Use It”, notes for every user that nobody signs, and the “Beta Tester Agreement”, which covers only what is different about the beta."),

            h1("2. Questions for the Insurance Agent"),
            h2("What I have now"),
            q("What exactly does my professional liability policy cover? Is the insured Volksswitch LLC, me personally, or both?"),
            q("Does it cover software Volksswitch writes and gives away free, or only paid professional services?"),
            q("Does it exclude bodily injury? Conversant is a communication device, so the most serious claim would be that someone couldn’t call for help when it failed."),
            q("What are the limits, the deductible, and the retroactive date? Is it claims-made? Do defense costs come out of the limit?"),
            q("Do I have general liability or cyber liability coverage today? If not, what would each cost to add?"),
            h2("The beta test"),
            q("Does my coverage apply to a beta test with up to 15 paid testers in several states, all adults with disabilities?"),
            q("Would a claim from a tester’s conversation partner be covered? For example, someone who says they were recorded without agreeing to it. I’ve read that recording and privacy claims are often excluded."),
            q("Would a data breach be covered? Volksswitch holds tester names and emails, the reports, and the testers’ account keys. Would notification costs be covered?"),
            q("Does it matter that testers may use Conversant at medical appointments, at school, or in therapy?"),
            q("Does coverage depend on testers signing an agreement that limits Volksswitch’s liability? Does anything in the attached drafts work against my coverage?"),
            q("A care organization may ask for a certificate of insurance, or ask Volksswitch to accept responsibility for its losses. Can you issue a certificate, and would accepting that responsibility be covered?"),
            q("What do I need to tell you about this project now, so that a later claim isn’t refused because I didn’t mention it?"),
            q("Does the coverage change when Conversant is publicly released and anyone can download it?"),
            q("Can you give me your answers in writing?"),

            h1("3. Questions for the Lawyer"),
            h2("The two documents"),
            q("Do beta testers need to accept an agreement, or is a clear written notice enough? If they need to accept, is replying “I agree” to an email good enough?"),
            q("Is it right to split the documents: notes for every user that nobody signs, and an agreement only for what is specific to the beta?"),
            q("Please review both drafts for anything missing, wrong, or unenforceable. They’re in plain language on purpose, because many readers have disabilities. Does plain wording still do the job?"),
            q("The app will show the notes once at start-up, until the user taps “I understand”. Is that wording useful, and does showing it add any protection?"),
            h2("Who accepts"),
            q("Testers must be 18 or older and make their own legal decisions. Can someone who uses supported decision-making accept the agreement themselves? What if a tester has a guardian or conservator?"),
            q("Volksswitch takes testers at their word that they’re adults who make their own legal decisions, and doesn’t check. Is that enough? What is Volksswitch’s exposure if a tester turns out not to meet the requirements?"),
            q("Volksswitch has no way to know who in the public uses Conversant. What is its exposure if a minor, or someone with a guardian, downloads and uses it? Should the notes for every user say anything about it?"),
            q("What may a helper do? Read the agreement with the tester, type the reply for them?"),
            q("Does anyone else need to sign alongside the tester?"),
            h2("Liability"),
            q("Do the “as is” and no-liability terms in the Apache License 2.0 protect Volksswitch when someone only uses the app, rather than copies the code? Do I need separate terms of use?"),
            q("Does paying testers change how much responsibility Volksswitch can disclaim?"),
            q("Does the LLC protect me personally? My name is on the documents and the emails."),
            q("The drafts say “Conversant isn’t a medical device, and no government agency has reviewed it.” The FDA regulates some speech-generating devices. Is that sentence accurate, and is it the right thing to say?"),
            h2("Recording and privacy"),
            q("Conversant sends the other person’s speech to a transcription service and saves the text, but keeps no sound. Testers live in several states, and some, such as Illinois, require everyone’s consent to record. Is telling users to inform the people they talk with and follow local law enough on Volksswitch’s side?"),
            q("Volksswitch isn’t a health care provider and declined to sign a BAA. Is that right? Does anything change if a tester uses Conversant at medical appointments, or a care organization uses it in therapy?"),
            q("Do the Colorado Privacy Act or Colorado’s artificial intelligence law (SB 24-205) apply to Volksswitch or Conversant?"),
            q("Volksswitch promised a care organization in writing to delete the weekly reports when the beta ends. It also uses an AI assistant to read testers’ reports and messages. Is there anything else I must disclose or do?"),
            q("Care organizations may ask for written assurances about privacy and security. What can I safely put in writing, and what shouldn’t I promise?"),
            h2("Paying testers"),
            q("Are the stipends payments to independent contractors, or something else? Which tax forms do I need, and from whom?"),
            q("Is the income notice for testers on SSI, SSDI or Medicaid enough? It’s in section 5 of the agreement."),
            q("The grant’s final report describes what testers found. What permission do I need to quote testers, with or without their names?"),
            h2("Public release"),
            q("What should terms of use for the public say? How should a user accept them in an app that has no user accounts?"),
            q("Is there anything else I should do about the open-source license, or the names Conversant and Volksswitch?"),
            h2("Cost"),
            q("Can you do this review for a flat fee? What would it be?"),
        ],
    }],
});

Packer.toBuffer(doc).then((buf) => {
    fs.writeFileSync(docPath(NAME), buf);
    console.log('Wrote ' + docPath(NAME));
});
