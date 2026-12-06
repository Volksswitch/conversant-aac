// How-to video 3.12: using topics (December 5 2026).
//
// LIVE. Video 3.11 shows a topic set to "In depth", for taking questions after a
// talk. This one shows the everyday use: a "Brief" topic at a doctor's visit, whose
// documents feed Marc's ordinary response options. His two documents are already in
// My Documents (written into the app's own storage before the first step); the video
// adds the topic, gives it an Express Panel button, and shows the options before and
// after the button is tapped. The options are fixed in the script, one set per request.

import { settingsTab, card, cardSays, onScreen, hear, choose, typeInto, fieldByHint, buttonText,
  topic, panelButtonWith as panelButton } from '../helpers.mjs';

const TOPIC = 'Doctor visits';
const MEDICINES = `My medicines

Baclofen, 10 mg, three times a day, for muscle stiffness. I started it in March.

Vitamin D, 1,000 units, once a day.

I'm allergic to penicillin. It gives me a rash.`;
const QUESTIONS = `Questions for Dr. Lee

My legs are stiffest in the morning, for about an hour. Is that normal?

Sometimes I forget the evening baclofen when I'm gaming.

Can I try swimming?`;

const words = (t) => t.split(/\s+/).filter(Boolean).length;
const DOCS = [
  { id: 'src-meds', title: 'My medicines', base: 'My medicines', text: MEDICINES },
  { id: 'src-dr-questions', title: 'Questions for Dr. Lee', base: 'Questions for Dr. Lee', text: QUESTIONS },
];

const P1 = "Hi Marc. Are you still taking the baclofen? How much are you taking now?";
const REPLY = 'Yes, 10 milligrams, three times a day.';

const addFormDepth = '::-p-xpath(//h3[normalize-space(.)="Add a topic"]/following-sibling::div[contains(@class,"wv-card")][1]//div[contains(@class,"wv-talk-depth")])';
const docBox = (title) => `::-p-xpath(//label[contains(normalize-space(.),${JSON.stringify(title)})]/input[@type="checkbox"])`;
const contextSection = '::-p-xpath(//summary[contains(normalize-space(.),"Context — describing")])';
const addBtn = (what) => `::-p-xpath(//button[contains(@class,"ee-add")][normalize-space(.)=${JSON.stringify(what)}])`;
const lastPicker = '::-p-xpath((//select[contains(@class,"ee-name-select")])[last()])';

// The two documents, written where the app keeps them on a device with no folder
// picker (the iPad's arrangement), so the topic finds them.
async function saveDocuments(page) {
  await page.evaluate(async (docs, now) => {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle('documents', { create: true });
    const put = async (name, text) => {
      const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
      await w.write(text);
      await w.close();
    };
    for (const d of docs) await put(`${d.base}.txt`, d.text);
    await put('index.json', JSON.stringify({ version: 1, documents: docs.map((d) => ({
      id: d.id, title: d.title, base: d.base, kind: 'paste', original: null,
      added: now, updated: now, words: d.words, chars: d.text.length })) }));
  }, DOCS.map((d) => ({ ...d, words: words(d.text) })), '2026-12-01T15:00:00.000Z');
}

export default {
  id: '3.12-using-topics',
  title: 'Using Topics',
  settings: { maxPlaceholders: 0 },
  inBrowserStorage: true,
  ai: {
    responseSets: [
      { responses: [
        { slot: 'PREFERRED', text: "Yes, I'm still taking it.", hint: 'Still taking it' },
        { slot: 'DISPREFERRED', text: "I'm not sure of the dose, sorry.", hint: 'Not sure of the dose' },
        { slot: 'INITIATIVE', text: 'Can I check my list and tell you?', hint: 'Check my list' },
        { slot: 'REPAIR', text: 'Sorry, which medicine?', hint: 'Which medicine?' },
      ] },
      { responses: [
        { slot: 'PREFERRED', text: REPLY, hint: '10 mg, three times' },
        { slot: 'DISPREFERRED', text: 'Mostly. I sometimes forget the evening one.', hint: 'Sometimes forget' },
        { slot: 'INITIATIVE', text: 'Yes. My legs are still stiff in the mornings, though.', hint: 'Stiff in the mornings' },
        { slot: 'REPAIR', text: 'Sorry, which medicine?', hint: 'Which medicine?' },
      ] },
    ],
  },
  trouble: [
    "Your options don't use your documents? Check that the topic's button is switched on and that the topic has its documents checked.",
    "A PDF that's a scan of printed pages has no text in it. Copy the text from somewhere else and use Paste text.",
  ],
  steps: [
    { speaker: 'narrator', before: saveDocuments,
      say: "A topic lets Conversant use your own documents in a conversation, like your medicine list at the doctor's, or your notes for a meeting." },
    { speaker: 'narrator', highlight: '#settingsBtn', press: true,
      say: "Marc has a doctor's appointment today. Open Settings," },
    { speaker: 'narrator', waitFor: '#settingsDialog[open]', highlight: settingsTab('aboutme'), press: true,
      say: "then About Me," },
    { speaker: 'narrator', waitFor: topic('My Topics'), highlight: topic('My Topics'), press: true,
      say: "and My Topics." },
    { speaker: 'narrator', waitFor: topic('My Documents'), highlight: topic('My Documents'),
      page: "In About Me, My Topics, add your documents in My Documents, at the top: a PDF, or text you paste in.",
      say: "At the top is My Documents. That's where you add a PDF, or paste in text. Marc has already added his medicine list and his questions for the doctor." },
    { speaker: 'narrator', waitFor: fieldByHint('Topic (e.g.'),
      before: (p) => typeInto(p, fieldByHint('Topic (e.g.'), TOPIC), highlight: fieldByHint('Topic (e.g.'),
      page: "Under Add a topic, type a name. Leave Response options on Brief, check the documents the topic uses, and tap Add topic.",
      say: "Under Add a topic, he types a name." },
    { speaker: 'narrator', highlight: addFormDepth,
      say: "Response options starts as Brief. That keeps his usual short options, and Conversant uses his documents when they help." },
    { speaker: 'narrator', highlight: docBox('My medicines'), press: true,
      say: "He checks the documents this topic uses:" },
    { speaker: 'narrator', highlight: docBox('Questions for Dr. Lee'), press: true,
      say: "his medicines, and his questions." },
    { speaker: 'narrator', highlight: buttonText('Add topic'), press: true,
      say: "Then he taps Add topic." },
    { speaker: 'narrator', waitFor: settingsTab('express'), highlight: settingsTab('express'), press: true,
      say: "Now give the topic a button. Open Express Panel and Keyboard," },
    { speaker: 'narrator', highlight: contextSection, press: true,
      say: "and the Context section." },
    { speaker: 'narrator', highlight: addBtn('Add a topic'), press: true,
      page: "In Express Panel and Keyboard, Context, tap Add a topic and choose your topic.",
      say: "Tap Add a topic," },
    { speaker: 'narrator', waitFor: lastPicker, before: (p) => choose(p, lastPicker, TOPIC), highlight: panelButton(TOPIC),
      say: "and choose Doctor visits. Its button is on the panel now." },
    { speaker: 'narrator', highlight: '#closeSettingsBtn', press: true,
      say: "Close Settings." },
    { speaker: 'narrator', highlight: '#listenBtn', press: true,
      say: "At the doctor's office, Marc taps Listen." },
    { speaker: 'partner', before: (p) => hear(p, P1), waitFor: cardSays(1, "Yes, I'm still taking it."), say: P1 },
    { speaker: 'narrator', highlight: '#responseOptions',
      say: "Without his documents, Conversant doesn't know the dose, so it can't suggest it." },
    { speaker: 'narrator', tap: panelButton(TOPIC), press: true,
      page: "When the subject comes up, tap your topic's button. Your options change to use your documents.",
      say: "Marc taps his Doctor visits button." },
    { speaker: 'narrator', waitFor: cardSays(1, REPLY), highlight: '#responseOptions',
      say: "Now his options come from his own medicine list and his questions for the doctor." },
    { speaker: 'narrator', tap: card(1), press: true,
      say: "He picks the dose." },
    { speaker: 'user', waitFor: onScreen(REPLY), say: REPLY },
    { speaker: 'narrator', highlight: '#endConversationBtn', press: 2,
      page: "End conversation switches the topic off, so your next conversation gets everyday options again.",
      say: "When the visit is over, he taps End conversation twice. That switches the topic off too." },
    { speaker: 'narrator',
      say: "To answer questions after a talk you give, set a topic to In depth instead. Taking Questions After a Talk shows how. {next}" },
  ],
};
