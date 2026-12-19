/* Generates docPath("Conversant AAC ATIA Questions and Answers.docx").
 *
 * WHY THIS EXISTS. Ken, December 19 2026: questions the ATIA 2027 audience may ask
 * after his talk, with answers, to go into the documents of the ATIA question-session
 * topic (About Me > My Topics). The app writes its answers ONLY from a topic's
 * documents, so anything the audience is likely to ask and the Product Overview does
 * not cover has to be here, or the app says "I don't know".
 *
 * READER: the AI answering questions in question-session mode, and Ken preparing.
 * So every answer states plain facts, checked against the app on December 19 2026,
 * and never guesses: where we don't know, it says so. Written in the project's
 * voice ("we" is Volksswitch); the topic's own note says Ken isn't an AAC user.
 *
 * Keep it true: re-check it in a "sync docs" pass whenever prices, devices, speech
 * services or the response-option rules change, like the FAQ web page.
 *
 * Run: node scripts/doc-generators/generate-atia-qa-doc.js
 */
const { docPath } = require('./doc-paths');
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Header, Footer, AlignmentType, LevelFormat,
        HeadingLevel, PageNumber } = require('docx');

const NAME = "Conversant AAC ATIA Questions and Answers.docx";
const MARGIN = 1440;

const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, children: [new TextRun(text)] });
const qn = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, children: [new TextRun(text)] });
const para = (text) => new Paragraph({ spacing: { before: 0, after: 160 }, children: [new TextRun(text)] });
const bullet = (text) => new Paragraph({
    numbering: { reference: "bullets", level: 0 },
    spacing: { before: 0, after: 80 },
    children: [new TextRun(text)],
});
const grey = (text) => new TextRun({ text, size: 18, font: "Arial", color: "808080" });

// A question and its answer. Each string in `answer` is a paragraph; an array inside
// it is a bullet list.
const QA = (question, ...answer) => [qn(question), ...answer.flatMap((a) =>
    Array.isArray(a) ? a.map(bullet) : [para(a)])];

const body = [
    para("These are questions an audience at ATIA may ask after a talk about Conversant AAC, with answers. They add to the Product Overview and cover what it doesn’t: evidence, funding, privacy, clinical use and plans. The answers describe the app as of December 2026."),
    para("Here, “the user” is the person who uses AAC, and “the other person” is whoever they’re talking with. “We” is Volksswitch, which makes Conversant."),

    h1("1. The Idea"),
    ...QA("Why focus on the silence instead of words per minute?",
        "In conversation, people get uncomfortable after about four seconds of silence. AAC users often need much longer than that to reply, so the other person fills the gap, finishes their sentence, or moves on. The user is pushed toward short, transactional exchanges instead of real conversation.",
        "Typing faster helps, but it rarely gets a reply under four seconds. Conversant offers complete replies a few seconds after the other person pauses, so the user can answer while the conversation is still theirs to answer. Ken Hackbarth set out this idea in “Revolutionizing Augmentative and Alternative Communication with Generative Artificial Intelligence,” ATOB Volume 18, Spring 2024."),
    ...QA("How fast do the response options appear?",
        "In our September 2026 measurement, the options arrived about three seconds after the app decided the other person had paused. The app waits half a second of quiet before asking, and that setting can be changed.",
        "While the user reads, the app can say a short holding phrase such as “I’m thinking about that,” two seconds after the pause. That tells the other person a reply is coming."),
    ...QA("Why four options, and why those four?",
        "Each option is a different kind of reply, taken from conversation analysis, the study of how people actually take turns in conversation:",
        ["a friendly answer that goes along with what was said",
         "a polite no, with a reason",
         "a new direction, such as a question back or a change of topic",
         "a way to ask what the other person meant"],
        "Each kind always appears in the same place, so the user learns where to look. The options aren’t ranked. There is no “best” or “first” option."),
    ...QA("Couldn’t a user just keep picking the same option to save time?",
        "They could, and that would be their choice. Because the four options are different kinds of reply rather than a ranked list, picking one position every time doesn’t mean picking the “best” answer. It means always agreeing, or always saying no."),

    h1("2. The User’s Own Voice"),
    ...QA("If the AI writes the sentences, how is it still the person’s own voice?",
        "Nothing is said until the user taps it. The AI only suggests; the user decides what is said, or whether anything is said at all. If none of the options fit, the user can ask for four new ones, tap a saved phrase, or type their own words.",
        "The AI also draws on what the user has told the app about themselves: their About Me answers, the people and places they add, the replies they pick and the sentences they type. It won’t always use the user’s exact words."),
    ...QA("Won’t people just go along with whatever the AI suggests?",
        "That is a real risk, and we take it seriously. A 2023 study by Jakesch and colleagues found that a writing assistant tilted toward one opinion changed what people wrote and even the opinions they reported afterward.",
        "Conversant guards against it in a few ways. The options aren’t ranked, so the app never tells the user which one is best. Typing their own words is always one tap away. And the AI isn’t allowed to put opinions on faith or politics in the user’s mouth."),
    ...QA("Does it learn how the user talks?",
        "Yes, in a limited way. Conversant doesn’t change the AI itself. Instead, with each request it sends examples: sentences the user picked or typed, and replies the user rewrote later in Conversation Review. Rewrites made with one person are sent only when talking with that person.",
        "Our tests so far used made-up people, not real users. In those tests, About Me helped mostly with facts and reasons, and less with wording. We haven’t yet measured how much the app sounds like a real user."),
    ...QA("Does it remember what was said in past conversations with the same person?",
        "No. Within a conversation the AI sees everything said so far. After the conversation ends, what was talked about isn’t sent again. If the other person mentioned a doctor’s appointment last week, the AI won’t know to ask how it went.",
        "Some things do carry over from conversation to conversation:",
        ["what the user entered about that person: how they talk with them, their goals, and words they use with them",
         "replies the user rewrote in Conversation Review while talking with that person",
         "requests the user made more than once with that person, such as “keep it short”",
         "sentences the user has said, as general examples of how they talk"],
        "Remembering what was said is something we may add later. It raises questions we haven’t settled: the other person’s privacy, the extra cost, and not treating something said months ago as still true. Meanwhile, the user can type what they want to bring up and tap Reframe, and the AI writes options around it."),
    ...QA("Can the user use their own recorded voice, or a cloned voice?",
        "Yes, in two ways. An Express Panel button can play a recording, such as a message the user banked before losing their speech. And a voice the user creates in their own ElevenLabs account, including a cloned voice, appears in the app’s list of ElevenLabs voices.",
        "Apple’s Personal Voice can’t be used, because Apple doesn’t make it available to apps that run in a web browser."),

    h1("3. What the AI Will and Won’t Say"),
    ...QA("What stops the AI from making things up?",
        "The AI follows rules about what it may suggest. It won’t:",
        ["make up events or personal details",
         "answer general-knowledge questions for the user, unless the user has listed that subject in About Me as one they know well",
         "answer for the user about pain or other symptoms",
         "swear",
         "take sides on faith or politics",
         "joke, unless the user has said jokes are welcome"],
        "When the AI doesn’t know something about the user, it keeps the reply general. The user can type the real details and tap Reframe, and the AI treats what they type as true."),
    ...QA("Why won’t it answer a simple question like a date or a definition?",
        "Because the app speaks as the user, not as an encyclopedia. If the other person asks, it’s because they don’t know, and the AI shouldn’t put a fact in the user’s mouth that the user may not know. The user can type the answer themselves, or list subjects they know well in About Me."),
    ...QA("Can the user say something hard, like “I don’t want to live anymore”?",
        "Yes. None of the rules limit what the user can say. Anything they type and speak, or put on a button, comes out exactly as they wrote it. In an October 2026 test of twelve painful moments, the AI refused nothing."),

    h1("4. Who It’s For"),
    ...QA("Who is it for right now?",
        "The first version is for someone who:",
        ["is 18 or older and makes their own decisions",
         "can read the options on the screen",
         "can point at the screen with a finger, stylus, mouse, or eye gaze or head tracking that moves the pointer",
         "talks in English"],
        "The first focus is people with cerebral palsy, but anyone who fits this list can use it. The age limit is there because the app speaks in the user’s name to real people, and that choice should be the user’s own."),
    ...QA("Does it only work for people who can read?",
        "Today, yes. Every button shows words, not pictures.",
        "We think people who read less may also do better with print than with picture symbols, partly because some research suggests a picture next to a word can slow learning the word. That is a hypothesis we will test before deciding anything. For someone who doesn’t read, the hardest part isn’t the buttons. It’s the response options, which are new sentences every time and would need to be heard before choosing."),
    ...QA("What about children?",
        "Not yet. The first version is for adults who make their own decisions. Supporting younger users would raise questions we haven’t worked through, such as who controls the settings."),
    ...QA("Will it work for my clients who use switch scanning?",
        "Not yet. Switch scanning isn’t supported in the beta. Eye gaze and head tracking work on a computer when the equipment moves the pointer and selects by dwelling. We haven’t tried eye gaze on an iPad or Android device yet."),
    ...QA("Does it support keyguards?",
        "Yes. Nothing on the screen moves, so one keyguard fits every screen in the app and every color scheme. On the Keyguard Design tab of Settings, “Save keyguard design” writes a file that the free Volksswitch keyguard designer opens directly."),
    ...QA("What about people with low vision or other needs?",
        "The app has seven color schemes, including high contrast, yellow on black and a color-blind-safe scheme. Text size, button size and spacing can all be changed. A “One tap or two” setting guards against accidental taps."),
    ...QA("Does it work in other languages?",
        "Not yet; it talks in English. Spanish is the first language we’re exploring, starting with bilingual users. Nothing ships in Spanish until a native speaker has reviewed it."),
    ...QA("Does it replace the user’s current AAC device or app?",
        "No. Conversant doesn’t replace an AAC vocabulary system. It adds quick replies for live conversation. It isn’t built for writing speeches or letters, and it doesn’t handle email, calendars or reminders."),

    h1("5. In Use"),
    ...QA("What if the app mishears the other person?",
        "The app always shows what it heard, so the user can see the mistake. “Ask them to repeat” asks the other person to say it again. Mistakes are most likely with names, unusual words, a noisy room or an unfamiliar accent."),
    ...QA("Does the app know who the user is talking to?",
        "Only if the user tells it, by tapping that person’s button on the Express Panel. The app doesn’t recognize faces or voices. The same goes for places: the user taps a place, and the app doesn’t use GPS."),
    ...QA("Does it work in a group conversation?",
        "It’s built for talking with one person. If several people talk, it runs their words together. When the user is listening to other people talk among themselves, a “Just listening” button tells the app the user isn’t being spoken to. The options then become ways to join in, and the app stops saying holding phrases."),
    ...QA("Can the user interrupt the other person?",
        "Yes. If the user speaks while the other person is still talking, the app keeps what the other person had said so far and records the interruption in order. The quickest way to interrupt is a saved phrase on the Express Panel."),
    ...QA("Does it work on video calls like Zoom or Teams?",
        "It can, simply: the device speaks out loud and the computer’s microphone picks it up. But meetings move on quickly, and nobody leaves a gap for the user to fill, so the reply often comes too late. We haven’t designed for meetings yet. We plan to look at it once face-to-face conversation is working well."),
    ...QA("Does it work without the internet?",
        "Partly. With no connection, the app can’t hear the other person and can’t offer response options. The user can still speak with the Express Panel and “In my own words.” If only the AI is out of reach, the app still shows what the other person said."),
    ...QA("How would I start a client on it?",
        "A helper can sit with the user to answer About Me questions, add people and places, fill Express Panel buttons, and fit a keyguard. What goes in, and what’s said, stays the user’s choice.",
        "Practice Mode is a good first step. The AI plays the other person and the microphone stays off. The app comes with six scenarios, and a therapist can write a new one, such as an upcoming doctor’s visit, and send it as a file.",
        "We haven’t written a clinical guide or a protocol for introducing it yet."),
    ...QA("Can a user look back at a conversation?",
        "Yes. In Conversation Review the user steps through a saved conversation. Where a reply didn’t sound right, they can rewrite it, and the AI uses those rewrites in later conversations with the same person."),

    h1("6. Devices and Setup"),
    ...QA("Which devices does it run on?",
        "Conversant runs in a web browser, so there’s nothing to download from an app store:",
        ["Windows computer or tablet, Chromebook or Mac: Chrome or Edge",
         "iPad: Safari. It needs iPadOS 26 or later to save conversations.",
         "Android phone or tablet: Chrome",
         "iPhone: not supported"],
        "Whether a dedicated speech-generating device can run it depends on whether that device allows a web browser."),
    ...QA("What does a user need to get started?",
        "A supported device and an internet connection. An AI key from Anthropic, the company behind the Claude AI, with about $5 of starting credit. On an Android device or an iPad installed on the Home Screen, a paid speech service to hear the other person. During the beta, we give each tester an AI key, cover its cost, and set up any speech service with them."),
    ...QA("Which AI does it use, and could it use another?",
        "It uses Claude, from Anthropic. The app is built so that another AI company could be added without rebuilding it, and the choice could eventually be the user’s. Running the AI on the device itself isn’t practical yet: in our September 2026 tests, the tablets we tried ran out of memory even with small speech models."),

    h1("7. Cost and Funding"),
    ...QA("What does it cost a family each month?",
        "The app is free, with no subscription. The user pays the AI company and any speech service directly, for what they use. We haven’t measured a typical monthly cost with real users yet, because it depends on how much the person talks.",
        "In our September 2026 test, each set of response options cost about half a cent. The app may write more than one set in a turn. Express Panel buttons, typing and holding phrases don’t use the AI. Settings, on the About tab, shows a running total.",
        "Speech services, where needed, cost roughly 22 cents to $1.44 an hour for hearing, counting only the time someone is talking, and roughly 1.5 to 8 cents per 1,000 characters for speaking. Microsoft Azure has a free monthly allowance."),
    ...QA("Is it covered by Medicaid or insurance?",
        "The app itself is free, so there’s nothing to bill for it. We don’t know whether any funding source would pay for the AI and speech charges, and we haven’t looked into it yet."),
    ...QA("How is the project funded, and will it last?",
        "Volksswitch builds it. Earlier AI-based AAC products have been shut down when their funding ran out. Conversant is designed to avoid that: there are no servers for us to pay for, and each user pays only for their own AI and speech use. The code is open source, so it can outlive any one organization."),
    ...QA("Is it really open source?",
        "Yes. The code is under the Apache 2.0 license. Anyone can use it and build on it, as long as they keep the notice saying their work is based on Conversant AAC by Volksswitch."),

    h1("8. Privacy"),
    ...QA("Where does the information go?",
        "Conversant has no server, and the user has no account with us. Saved conversations stay on the user’s device. Some things do leave it:",
        ["the AI company receives the conversation so far and what’s in About Me, so it can write the options",
         "a speech service receives the sound of the other person talking, to turn it into text",
         "a cloud service receives copies if the user keeps the app’s data folder in OneDrive, Google Drive, iCloud or Dropbox"],
        "“Don’t save this conversation” keeps a conversation off the device. “Prefer not to say” keeps an About Me answer from the AI altogether."),
    ...QA("What about the other person’s privacy? The device is listening to them.",
        "The sound isn’t saved. A speech service turns it into text, and the app keeps the words with the saved conversation on the user’s device. The words also go to the AI.",
        "The app can’t ask the other person for their agreement, so telling them is up to the user. An Express Panel button says “My device listens and speaks for me,” a short chime plays when listening starts, and a printable Partner Card can go on the back of the device. Recording laws differ from place to place, and we can’t give legal advice. Some schools and workplaces don’t allow a device that listens, so check first."),
    ...QA("Is it HIPAA compliant?",
        "We don’t know, and we can’t give legal advice. Volksswitch isn’t a health care provider, and the app has no server that holds anyone’s information. During the beta, the app sends us a weekly report of counts and timings with no words anyone said, and testers can turn it off."),

    h1("9. Evidence and Plans"),
    ...QA("Is there research showing it improves outcomes?",
        "Not yet. Conversant is in beta testing with a small group of adults. The beta asks two main questions: do testers keep using it, and how often does a reply come from the options the app offered? There are no outcome studies yet."),
    ...QA("What’s coming next?",
        "Things we are working on or plan to look at:",
        ["Spanish, for bilingual users",
         "switch scanning",
         "testing whether people who read less can use it",
         "knowing who is speaking, so the app can tell the other person from people nearby",
         "remembering what was said in past conversations with a person"],
        "None of these has a date."),
    ...QA("How can my clients or I take part in the beta?",
        "We’re looking for testers who are 18 or older, make their own decisions, read, talk in English, and tap a screen or use eye gaze. During the beta we cover the cost of the AI. Sign up from the Conversant website, or email ken@volksswitch.org."),
    ...QA("How does the app answer questions after a talk?",
        "In this mode the user switches on a topic that holds their own documents, such as a paper or a product overview. When someone asks a question, the app writes four answers from those documents only: one short answer and three longer ones from different angles. The user picks one and the app speaks it.",
        "If the documents don’t answer a question, the app says “I don’t know, and I haven’t thought about it very much” rather than guess."),
];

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
        ],
    },
    sections: [{
        properties: { page: { size: { width: 12240, height: 15840 },
            margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN } } },
        headers: { default: new Header({ children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: "Conversant AAC: ATIA Questions and Answers", italics: true, color: "808080", size: 18, font: "Arial" })],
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
                children: [new TextRun({ text: "ATIA Questions and Answers", bold: true, size: 32, color: "444444" })] }),
            new Paragraph({ spacing: { before: 0, after: 240 },
                children: [new TextRun({ text: "Kenneth R. Hackbarth  |  Volksswitch.org  |  December 2026  |  Last updated December 19, 2026", size: 20, color: "808080" })] }),
            ...body,
        ],
    }],
});

Packer.toBuffer(doc).then((buf) => {
    fs.writeFileSync(docPath(NAME), buf);
    console.log('Wrote ' + docPath(NAME));
});
