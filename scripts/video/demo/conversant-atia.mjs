// The ATIA 2027 video: how Conversant AAC gives a non-speaking person an
// authentic voice in real-time conversation with any partner, told through the
// principles of conversation analysis (Ken, November 24 2026). It is made to play
// inside the talk "Reimagining AAC: A Generative-AI Architecture for Real-Time
// Conversation", in place of the live demo and the Part 2 detail slides.
//
//   node scripts/video/render-video.mjs scripts/video/demo/conversant-atia.mjs
//
// Writes Videos/ATIA/Conversant AAC at ATIA 2027.mp4 and its caption file.
//
// THE AI'S WORDS ARE REAL, as in the demo video: recorded once with --capture into
// atia-ai-recording.json and replayed after the same wait. Re-record after any
// change to the prompt, to Marc's data, or to these steps, and watch the result.
//
// Shape: each chapter names a principle from conversation analysis on a title
// card, says what it changed in Conversant, then shows it in a real exchange.
// Two scenes: a coffee shop where Marc has never met the barista (any partner),
// and his comic shop with Ramon, who knows him well (the same voice, shaped for
// the person listening).
//
// Ken's script review (November 29 2026): all voices are Azure (ElevenLabs could
// say neither "Abuela's" nor the tagline well); the Listen chime is heard; only two
// holding phrases in the coffee shop, the second later, and none with Ramon; Marc
// does not always take the first option; the options and the choice buttons get
// separate rings; "Ask them to repeat" is shown, not only named; the "same
// question" comparison rings the shared answer, then the shaped ones.
//
// His third review (December 2 2026): the barista answers Marc's question back; the
// architecture is lit one step at a time; the holding-the-floor line is built one
// moment at a time; the misheard line gets its options like any other; Reframe's
// options all say what he typed (a fix in the app); Marc says goodbye before Wrap up
// is pointed out; the whole Express Panel is ringed for "without the AI".

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  card, onScreen, hear, lastSpoken, markSpoken, untilNewSpeech, ownWordsBtn,
  typeInto, settingsTab, panelButtonWith, holdSpeech, topic,
} from '../helpers.mjs';

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- The partners' lines (written for the video; the AI does not write these) ----
const B1 = "Hi there! What can I get for you today?";
const B2 = "You got it. Anything to eat with that? We've got cake pops, croissants, and breakfast sandwiches.";
const B3 = "Great. And what name should I put on the cup?";
const B4 = "Okay, Marc with a C. So how's your day going so far?";
// She answers "How's yours going?" first: a question makes an answer due, for her too.
const B5 = "Busy, but good. Thanks for asking! Your order will be right up at the end of the counter. Have a good one!";

const R1 = "Hey Marc! How's your day going so far?";
const R2a = "So, the artist who draws your Spider-Man...";
// Ramon pauses only half a second, then goes on; the first options appear while
// he is still talking (Ken, November 29 2026). Said as two pieces so the picture
// can change mid-line, but heard by the app as one.
const R2b1 = "He's doing a signing, here at Pulp Comics on Saturday.";
const R2b2 = "It's free and open to the public. Do you want to come?";
const R2b = `${R2b1} ${R2b2}`;
// Marc asked him to hold something, so he answers that first.
const R3 = "Sure, I'll save you a print. Hey, your Spider-Man came in. You want the regular cover or the variant?";
const R4 = "Sorry, what?";
// What the speech recognizer made of Ramon, then what he said when asked again.
const R4b = "Subbed here next wake.";
const R4c = "Should be here next week.";
const R5 = "Hey, did you catch who won the Bucks game last night?";
// Not "20!": excited, Azure's Ken voice rose in pitch and Ken heard another voice.
const R6 = "The Bucks by 20. So what are you up to the rest of the weekend?";
const R7 = "Nice. Well, I should get back to the register. See you next Saturday.";

// ---- Timing (the same rules as the demo video) ----
const HOLDING_GAP = 2.0;   // the first holding phrase, two seconds after the partner stops
const LATE_HOLDING = 5.5;  // the second one, later, after the options are up
const SILENCE = 0.5;       // the app notices the pause half a second after the last word
const markReq = async (p) => { p.reqMark = p.aiRequests || 0; };
const aiSeconds = async (p) => {
  const t0 = Date.now();
  while ((p.aiRequests || 0) <= (p.reqMark ?? 0)) {
    if (Date.now() - t0 > 30000) throw new Error('the AI was never asked');
    await pause(50);
  }
  return (await p.lastAIms) / 1000;
};
const untilOptionsLand = async (p, { lead, speak }) =>
  Math.max(1.0, SILENCE + await aiSeconds(p) - (HOLDING_GAP + lead + speak));
// With no holding phrase, the partner's picture stays until the options arrive.
const untilOptions = async (p) => { p.turnWait = SILENCE + await aiSeconds(p); return Math.max(1.0, p.turnWait - 0.1); };
const waitForAI = (extra = 0.3) => async (p) => extra + await aiSeconds(p);

// Holding phrases this turn: none, or one at `delay` seconds after the pause. The
// app reads its settings afresh each pause, so this takes effect at once.
const holdingPhrase = (p, delay) => p.evaluate((d) => {
  const s = JSON.parse(localStorage.getItem('aac_settings') || '{}');
  if (d == null) s.maxPlaceholders = 0;
  else { s.maxPlaceholders = 1; s.initialDelay = d; }
  localStorage.setItem('aac_settings', JSON.stringify(s));
}, delay);

// While recording, a set of options is only kept if it offers what the video
// needs; otherwise the AI is asked again (render-video.mjs, page.aiAccept).
const offers = (test) => (words) => {
  try { const j = JSON.parse(words); return !!test(j.responses || [], (slotName) => (j.responses || []).find((r) => r.slot === slotName)?.text || ''); } catch { return false; }
};
const anyOffers = (re) => offers((rs) => rs.some((r) => re.test(r.text)));

// An option found by its words (the real AI decides which position it lands in).
// Never the "Sorry, what?" card. With nothing matching, `fallback`.
const optionWhere = (re, fallback = 1) => async (page) => {
  const n = await page.evaluate((src) => {
    const cells = [...document.querySelectorAll('#responseOptions > .response-cell')];
    const rx = new RegExp(src, 'i');
    const i = cells.findIndex((c) => !c.classList.contains('slot-repair')
      && rx.test(c.querySelector('.response-text')?.innerText || ''));
    return i < 0 ? 0 : i + 1;
  }, re.source);
  return card(n || fallback);
};
// The option of one kind of move.
const slot = (kind) => `#responseOptions > .response-cell.slot-${kind}`;

const markAI = async (p) => { p.aiMark = p.aiCount || 0; };
const markBoth = async (p) => { await markAI(p); await markReq(p); };
const untilNewOptions = async (p) => {
  const t0 = Date.now();
  while ((p.aiCount || 0) <= (p.aiMark ?? 0)) {
    if (Date.now() - t0 > 30000) throw new Error('no new options arrived');
    await pause(100);
  }
  await pause(900);
};

// The Listen chime, made from the app's own notes (chime.js: E5 then A5, triangle
// waves), so the video sounds the way the app does when Listen turns on.
const CHIME = path.join(os.tmpdir(), 'conversant-video', 'listen-chime.wav');
(function makeChime() {
  if (fs.existsSync(CHIME)) return;
  fs.mkdirSync(path.dirname(CHIME), { recursive: true });
  const rate = 48000, len = Math.ceil(0.5 * rate), peak = 0.4;
  const pcm = new Float32Array(len);
  const note = (start, freq, dur) => {
    for (let i = Math.floor(start * rate); i < Math.min(len, Math.floor((start + dur) * rate)); i++) {
      const t = i / rate - start;
      const env = t < 0.02 ? t / 0.02 : t > dur - 0.07 ? Math.max(0, (dur - t) / 0.07) ** 2 : 1;
      const ph = (t * freq) % 1;
      pcm[i] += peak * env * (ph < 0.5 ? 4 * ph - 1 : 3 - 4 * ph);
    }
  };
  note(0, 660, 0.20); note(0.17, 880, 0.26);
  const buf = Buffer.alloc(44 + len * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + len * 2, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(len * 2, 40);
  for (let i = 0; i < len; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(CHIME, buf);
})();

const narrate = (say, extra = {}) => ({ speaker: 'narrator', say, ...extra });
const marcSays = (extra = {}) => ({ speaker: 'user', until: untilNewSpeech, say: lastSpoken, tail: 1.2, ...extra });
const tapIt = (tap, extra = {}) => ({ tap, press: true, hold: 1.2, ...extra });
const tapListen = () => tapIt('#listenBtn', { sound: { file: CHIME, at: 0.9 } });
// A partner speaks into the stand-in microphone.
// `settle` waits longer before the partner speaks. The app ignores, for a few
// seconds, anything that sounds like what it just said (so it never hears its own
// voice as the partner); a line that repeats Marc's words ("Marc with a C") must
// come after that window, as it would in a real room.
// `holding` is when the holding phrase comes (seconds after the pause), or null
// for none. With none, the picture of the heard words stays until the options
// arrive. `tail` sets that wait by hand.
//
// TWO pictures (Ken, November 29 2026: "the partner should finish speaking before
// their words appear in the conversation pane"): the partner is heard over the
// pane as it was, and the words appear once they stop. The stand-in microphone is
// only given the words after the first picture is taken.
const HEARD = 0.3;   // from the partner's last word to the words appearing
// `accept`: what the AI's options for this line must offer (see offers below).
const partner = (speaker, line, waitWords, { settle = 0, holding = null, tail, accept = null, ...extra } = {}) => [
  {
    speaker,
    before: async (p) => {
      p.aiAccept = accept;
      await holdingPhrase(p, holding);
      await markSpoken(p); await markBoth(p);
      p.holdNextOptions(); await holdSpeech(p, true);
    },
    say: line,
    tail: HEARD,
    after: async (p) => {
      if (settle) await pause(settle);
      await hear(p, line);
    },
    ...extra,
  },
  {
    waitFor: onScreen(waitWords), lead: 0, hold: 0.1,
    tail: tail != null ? Math.max(0, tail - HEARD - 0.1)
      : holding === HOLDING_GAP ? HOLDING_GAP - HEARD - 0.1
      : async (p) => Math.max(0.2, await untilOptions(p) - HEARD - 0.1),
  },
];
const barista = (line, w, extra) => partner('barista', line, w, extra);
const ramon = (line, w, extra) => partner('partner', line, w, extra);
const holding = () => ({ speaker: 'user', until: untilNewSpeech, whileSpeaking: true, say: lastSpoken, lead: 0, tail: untilOptionsLand });
const optionsArrive = (extra = {}) => ({
  before: async (p) => { await holdSpeech(p, false); p.releaseOptions(); },
  waitFor: card(1) + ' .response-text', highlight: '#responseOptions', lead: 0.1, hold: 3.6, ...extra,
});
// The later holding phrase: the options are up first, and it comes while Marc reads.
const optionsBeforeHolding = (extra = {}) => optionsArrive({
  hold: 1.0,
  tail: async (p, { lead, speak }) => Math.max(0.4, (SILENCE + LATE_HOLDING) - p.turnWait - lead - speak),
  after: (p) => holdSpeech(p, true),
  ...extra,
});
const lateHolding = () => ({ speaker: 'user', until: untilNewSpeech, whileSpeaking: true, say: lastSpoken, lead: 0, tail: 1.4,
  highlight: '#responseOptions', after: (p) => holdSpeech(p, false) });
const newOptions = (extra = {}) => ({ until: untilNewOptions, highlight: '#responseOptions', lead: 0.1, hold: 3.6, ...extra });
// A partner starting to end the conversation: the goodbyes may come without a
// holding phrase, so the picture waits for the options rather than for speech.
const closingArrives = (extra = {}) => ({
  before: async (p) => { await holdSpeech(p, false); p.releaseOptions(); },
  until: () => pause(1500), waitFor: card(1) + ' .response-text', highlight: '#responseOptions', lead: 0.1, ...extra,
});

// Pictures of just the response options, kept for the side-by-side cards: one
// plain, one with the shared answer ringed, one with the shaped answer ringed.
const CLIPS = path.join(os.tmpdir(), 'conversant-video', 'atia-clips');
const SAME = 'preferred';      // the plain answer both partners got
const BARISTA_SHAPED = /coffee|tea|drink|caffeine|croissant/i;
// What follows, shaped for each: in this recording the barista's comes inside the
// plain answer (the coffee) and Ramon's is a new direction ("Anything in for me this
// week?"). Re-check both after any re-recording.
const shootOptions = (name, shapedWhere) => async (p) => {
  fs.mkdirSync(CLIPS, { recursive: true });
  // `shapedWhere` is a slot name, or words to find: the first option other than
  // the plain answer whose words match.
  let shaped = shapedWhere;
  if (shapedWhere instanceof RegExp) {
    shaped = await p.evaluate((src, same) => {
      const re = new RegExp(src, 'i');
      for (const c of document.querySelectorAll('#responseOptions > .response-cell')) {
        const k = [...c.classList].find((x) => x.startsWith('slot-'))?.slice(5);
        if (k && k !== same && k !== 'repair' && re.test(c.querySelector('.response-text')?.innerText || '')) return k;
      }
      return null;
    }, shapedWhere.source, SAME);
    if (!shaped) throw new Error(`STOPPING - no ${name} option matches ${shapedWhere}`);
  }
  await p.evaluate(() => document.querySelectorAll('.vid-mark').forEach((e) => e.remove()));
  const clip = await p.$eval('#responseOptions', (e) => {
    const b = e.getBoundingClientRect();
    return { x: b.left, y: b.top, width: b.width, height: b.height };
  });
  // The words of the shaped option, so the narration can quote them.
  p.shapedText = { ...(p.shapedText || {}),
    [name]: await p.$eval(`#responseOptions > .response-cell.slot-${shaped} .response-text`, (e) => e.innerText.trim()) };
  for (const [suffix, kind] of [['', null], ['-same', SAME], ['-shaped', shaped]]) {
    await p.evaluate((k) => {
      document.getElementById('vid-clip-ring')?.remove();
      if (!k) return;
      const c = document.querySelector(`#responseOptions > .response-cell.slot-${k}`);
      if (!c) throw new Error(`no ${k} option to ring`);
      const r = c.getBoundingClientRect();
      const m = document.createElement('div');
      m.id = 'vid-clip-ring';
      Object.assign(m.style, { position: 'fixed', left: `${r.left + 2}px`, top: `${r.top + 2}px`,
        width: `${r.width - 4}px`, height: `${r.height - 4}px`, border: '6px solid #FF6D00', borderRadius: '12px',
        boxSizing: 'border-box', pointerEvents: 'none', zIndex: 2147483647 });
      document.body.appendChild(m);
    }, kind);
    await p.screenshot({ path: path.join(CLIPS, `${name}${suffix}.png`), clip });
  }
  await p.evaluate(() => document.getElementById('vid-clip-ring')?.remove());
};
const compareCard = (suffix) => ({ title: '“How’s your day going so far?”', compare: [
  { label: 'From the barista, whom Marc has never met', image: path.join(CLIPS, `barista${suffix}.png`) },
  { label: 'From Ramon, who knows him well', image: path.join(CLIPS, `ramon${suffix}.png`) },
] });
// End conversation takes a second tap (Ken, November 13 2026).
const endConversation = async (p) => {
  await p.click('#endConversationBtn'); await pause(250); await p.click('#endConversationBtn'); await pause(500);
};
const ramonEdit = '::-p-xpath(//div[starts-with(@id,"wvperson-")][.//*[contains(text(),"Ramon")]]//button[normalize-space(.)="Edit"])';

const CA = 'Conversation analysis';
const NAME_LINE = /with a k\b/i;

// The first exchange at the coffee shop as a line of seconds, one moment at a time.
// The last moment is the AI's real wait in this recording.
const floorCard = (upTo) => (p) => {
  const w = floorWait(p);
  return { title: 'Holding the floor', lines: ['The first exchange at the coffee shop, as it happened.'],
    timeline: { seconds: Math.max(5, Math.ceil(w + 1)), upTo, marks: [
      { t: 0, label: 'The barista stops' },
      { t: SILENCE, label: 'The app notices the pause' },
      { t: HOLDING_GAP, label: 'Holding phrase' },
      { t: w, label: `Options on screen: ${w} s` },
    ] } };
};
const floorWait = (p) => Math.round((p.firstWait || 3) * 10) / 10;

export default {
  id: 'conversant-atia',
  title: 'Conversant AAC at ATIA 2027',
  standalone: true,
  outDir: 'ATIA',
  inBrowserStorage: true,
  backup: 'Conference Demo/conversant-demo-marc.json',
  lead: 0.6,
  tail: 1.1,
  settings: {
    autoRelisten: true,
    keyboardMode: 'onscreen',
    // Each holding phrase is set turn by turn (holdingPhrase above); nothing eases off.
    placeholderEaseOff: 0,
    maxPlaceholders: 0,
    convLayout: { bottom: { command: 0.10, response: 0.20, dock: 0.42 } },
  },
  adjustBackup(pkg) {
    const ep = pkg.data['express-panel.json'];
    ep.sizes = { ...ep.sizes, shape: 'rows', contextRows: 1, flexRows: 1 };
    const rel = pkg.data['relationships.json'];
    // Azure says "Abuela" well as written; the respelling made it worse.
    const rosa = rel.people.find((x) => x.id === 'p-rosa');
    if (!rosa) throw new Error('STOPPING - Marc\'s data has no Abuela');
    delete rosa.attrs.nicknamePronunciation;
    // "See ya." is how Marc says goodbye to Ramon (Ken, November 29 2026).
    const edge = rel.edges.find((e) => e.from === 'me' && e.to === 'p-ramon');
    if (!edge) throw new Error('STOPPING - Marc\'s data has no Ramon');
    edge.attrs.closings = ['See ya.'];
  },
  // Azure for every voice (Ken, November 29 2026). The narrator pauses between
  // sentences and at colons, all in one recording, and every voice is evened to one
  // loudness.
  voices: {
    narrator: { name: 'Brandon', azure: 'en-US-BrandonNeural', gap: 0.6, clause: 0.3, rate: '-5%', loudness: -18 },
    user: { name: 'Echo Turbo Multilingual', azure: 'en-US-EchoTurboMultilingualNeural', loudness: -18 },
    partner: { name: 'Ken (Australia)', azure: 'en-AU-KenNeural', loudness: -18 },
    barista: { name: 'Cora', azure: 'en-US-CoraNeural', loudness: -18 },
  },
  ai: { recording: 'scripts/video/demo/atia-ai-recording.json' },

  // Flattened: each partner line is two steps (see partner above).
  steps: [
    // ===== 1. The requirement =====
    narrate("A conversational AAC system has to put something the user would actually say in front of them, and hold the floor, within about four seconds, turn after turn. A language model supplies the words. Conversation analysis supplies the structure.",
      { card: { title: 'The requirement', lines: ['Something the user would actually say,', 'and the floor held, within about four seconds,', 'turn after turn.'] } }),

    // ===== 2. One conversation, start to finish =====
    narrate("Marc is at the coffee shop near his school. He has never met this barista, and she needs no app and no training. Here's one conversation, start to finish.",
      { card: { title: 'One conversation', lines: ['Marc has never met this barista.', 'She needs no app and no training.'] } }),
    narrate("He taps where he is, then taps the Listen button.", { tap: panelButtonWith('Starbucks'), press: true }),
    tapListen(),
    barista(B1, 'What can I get', { holding: HOLDING_GAP, accept: anyOffers(/\btea\b/i) }),
    holding(),
    optionsArrive({ after: async (p) => { p.firstWait = SILENCE + (await p.lastAIms) / 1000; } }),
    tapIt(optionWhere(/tea|usual/), { before: markSpoken }),
    marcSays(),
    barista(B2, 'Anything to eat', { accept: anyOffers(/croissant/i) }),
    optionsArrive({ waitFor: '#expressPanel .ep-choice', highlight: ['#responseOptions', 'all:#expressPanel .ep-choice'] }),
    tapIt(optionWhere(/croissant/, 2), { before: markSpoken }),
    marcSays(),
    // Ken hoped for "Marc, with a C. Everybody writes Mark with a K..." Spoken aloud,
    // "Mark" alone cannot carry the spelling, which is what the app's speakable rule
    // now says (November 29 2026). Not "so watch out": "sounds like a threat" (Ken,
    // December 2 2026). Asked up to 8 times; without it, the agreeing answer.
    barista(B3, 'name should I put', { holding: LATE_HOLDING,
      accept: Object.assign(offers((rs) => rs.some((r) => NAME_LINE.test(r.text)) && !rs.some((r) => /watch out|better|warn/i.test(r.text))), { soft: true }) }),
    optionsBeforeHolding(),
    lateHolding(),
    tapIt(optionWhere(NAME_LINE, 1), { before: markSpoken }),
    marcSays(),
    // The comparison narration depends on these two sets: both plain answers open
    // "Pretty good, thanks", one of the barista's others mentions what he is getting,
    // Ramon's new direction asks "Anything in for me". (The AI would not put the
    // drink inside the plain answer in 8 tries, November 29 2026.)
    barista(B4, 'going so far', { settle: 4000,
      accept: offers((rs, s) => /^pretty good, thanks/i.test(s('PREFERRED'))
        && rs.some((r) => r.slot !== 'PREFERRED' && r.slot !== 'REPAIR' && BARISTA_SHAPED.test(r.text))) }),
    optionsArrive({ after: shootOptions('barista', BARISTA_SHAPED) }),
    tapIt(optionWhere(/good|not bad|fine|pretty|alright|okay/), { before: markSpoken }),
    marcSays(),
    barista(B5, 'Have a good one', { tail: 1.6 }),
    closingArrives({ hold: 3.2 }),
    tapIt(optionWhere(/^bye/, 3), { before: markSpoken }),
    marcSays({ after: async (p) => { await endConversation(p); await p.click(panelButtonWith('Starbucks')); await pause(300); } }),

    // ===== 3. Words from the AI, structure from conversation analysis =====
    narrate("Here's that conversation superimposed on the architecture. Speech-to-text heard the barista.",
      { card: { title: 'The architecture as built', diagram: { lit: ['hearing'] } } }),
    narrate("Marc had told the app where he was, and about himself.",
      { card: { title: 'The architecture as built', diagram: { lit: ['context', 'worldview'] } } }),
    narrate("A language model wrote the options, and a voice spoke the one he tapped. Each is a replaceable service, with no server in the middle.",
      { card: { title: 'The architecture as built', diagram: { lit: ['engine', 'speaking'] } } }),
    narrate("Underneath the engine is conversation analysis: decades of research on recordings of everyday conversation, about how people take turns, accept and decline, fix trouble, and open and close. The words come from the language model, while the structure comes from conversation analysis.",
      { card: { title: 'The architecture as built', diagram: { lit: ['ca', 'engine'] } } }),
    narrate("Building the app showed why conversation analysis matters. An early version had no rule for questions that offer choices. Asked, 'Is it mild, moderate, or severe?', it offered four ways to say 'mild.' In conversation analysis, those choices are what's due next. That's why the barista's list became Marc's options.",
      { card: { kicker: CA, title: 'Why it had to be built in', lines: ['“Is it mild, moderate, or severe?”', 'An early version offered four ways to say “mild.”'] } }),
    narrate("Here are five principles from conversation analysis, and what each one changed in Conversant.",
      { card: { kicker: CA, title: 'Five principles', lines: ['Turn-taking', 'Adjacency pairs and preference', 'Repair', 'Recipient design', 'Openings and closings'] } }),

    // ===== 4. Turn-taking =====
    narrate("Turn-taking. The gap between turns is usually under half a second, and silence starts to mean something at about one second. And it's the people talking who decide who speaks next.",
      { card: { kicker: CA, title: 'Turn-taking', lines: ['Gaps between turns: usually under half a second.', 'Silence starts to mean something at about one second.', 'The people talking decide who speaks next.'],
        foot: 'Sacks, Schegloff & Jefferson, 1974; Jefferson, 1989' } }),
    narrate("So Conversant holds the floor. Here's the first exchange at the coffee shop. The clock starts when the barista stops talking.",
      { card: floorCard(1) }),
    narrate("Half a second later, the app notices the pause and asks the AI for options.", { card: floorCard(2) }),
    narrate("At two seconds, the app says a holding phrase: 'I'm thinking.' It tells her that a reply is coming. It's first person and neutral.",
      { card: floorCard(3) }),
    narrate((p) => `And at ${floorWait(p)} seconds, Marc's options are on the screen.`, { card: floorCard(4) }),
    narrate("Now Marc's comic shop, with Ramon, who knows Marc well.",
      { card: { title: 'Someone Marc knows', lines: ['Ramon works the counter at Pulp Comics.'] } }),
    tapIt(panelButtonWith('Ramon')),
    tapIt(panelButtonWith('Pulp Comics')),
    tapListen(),
    ramon(R1, 'going so far', {
      accept: offers((rs, s) => /^pretty good, thanks/i.test(s('PREFERRED')) && s('INITIATIVE').length > 0) }),
    optionsArrive({ after: shootOptions('ramon', 'initiative') }),
    tapIt(optionWhere(/anything in|for me|got anything/, 3), { before: markSpoken }),
    marcSays(),
    narrate("Watch what happens when Ramon pauses partway through.", { highlight: '#transcriptSection' }),
    // Half a second after "Spider-Man..." Ramon goes on, and the first options
    // land while he is still talking.
    ramon(R2a, 'artist who draws', { tail: SILENCE }),
    { speaker: 'partner', say: R2b1, lead: 0, tail: 0 },
    { speaker: 'partner', say: R2b2, lead: 0, tail: HEARD,
      before: async (p) => { await holdSpeech(p, false); p.releaseOptions(); },
      waitFor: card(1) + ' .response-text', highlight: '#responseOptions',
      after: async (p) => {
        await markSpoken(p); await markBoth(p);
        p.holdNextOptions(); await holdSpeech(p, true);
        await hear(p, R2b);
      } },
    { waitFor: onScreen('open to the public'), highlight: '#responseOptions',
      ...narrate("Every pause is a checkpoint. The app offers options for what he's said so far.") },
    { before: async (p) => { await holdSpeech(p, false); p.releaseOptions(); }, until: untilNewOptions,
      highlight: '#responseOptions', lead: 0.1,
      ...narrate("When he goes on, the options are rewritten for all of it. Ramon's turn ends when Marc answers, not when the app provides a set of response options.") },

    // ===== 5. Adjacency pairs and preference =====
    // The commas are Ken's: they put the pauses where the sentence needs them. The
    // captions keep the plain wording.
    narrate("Adjacency pairs and preference. A question makes an answer due. Yes, is quick and plain. No, comes softened, with a reason.",
      { srt: "Adjacency pairs and preference. A question makes an answer due. Yes is quick and plain. No comes softened, with a reason.",
        card: { kicker: CA, title: 'Adjacency pairs and preference', lines: ['A question makes an answer due next.', 'Yes is quick and plain.', 'No comes softened, with a reason.'],
        foot: 'Schegloff & Sacks, 1973; Pomerantz, 1984' } }),
    narrate("So every turn, Conversant offers four kinds of move. The first agrees.", { highlight: slot('preferred') }),
    narrate("The second declines, the way people really do it.", { highlight: slot('dispreferred') }),
    narrate("The third takes a new direction, or asks a question back.", { highlight: slot('initiative') }),
    narrate("And the fourth asks for clarification.", { highlight: slot('repair') }),
    narrate("Each kind always sits in the same place, so position tells Marc what kind of move it is, not which one is best. Declining politely is one tap.",
      { tap: slot('dispreferred'), press: true, before: markSpoken }),
    marcSays(),
    ramon(R3, 'regular cover or the variant', { accept: anyOffers(/variant/i) }),
    optionsArrive({ waitFor: '#expressPanel .ep-choice', highlight: ['#responseOptions', 'all:#expressPanel .ep-choice'], hold: undefined,
      ...narrate("And when someone offers choices, the choices themselves are what's due next. They become the options, in the order Ramon said them, and buttons too, which can be pressed to cause the AI to focus its response options there.") }),
    tapIt(optionWhere(/variant/, 2), { before: markSpoken }),
    marcSays(),

    // ===== 6. Repair =====
    narrate("Repair. Trouble gets fixed right away, by the speaker or the listener, so a way to repair is always on screen.",
      { card: { kicker: CA, title: 'Repair', lines: ['Trouble gets fixed right away,', 'by the speaker or by the listener.'],
        foot: 'Schegloff, Jefferson & Sacks, 1977' } }),
    ramon(R4, 'what?', { tail: 3.0 }),
    { waitFor: card(3) + ' .response-text', before: async (p) => { await holdSpeech(p, false); p.releaseOptions(); },
      until: async (p) => { while ((p.aiCount || 0) < (p.aiMark ?? 0) + 2) await pause(100); await pause(900); },
      highlight: '#responseOptions', lead: 0.1,
      ...narrate("Ramon didn't catch it. Marc can say it again, say it differently, or say a little more.") },
    tapIt(card(2), { before: markSpoken }),
    marcSays(),
    // The app mishears Ramon. The options arrive as they would for any line (Ken, December
    // 2 2026: "The AI won't just sit here without providing options. With luck they'll
    // have nothing to do with what Ramon intended"). In 8 tries the AI always saw that the
    // line was garbled and offered ways to ask about it, so the narration says that.
    ramon(R4b, 'Subbed here'),
    optionsArrive({ hold: undefined, ...narrate("The app misheard Ramon. The AI can tell that something's wrong, so it offers ways to ask.") }),
    tapIt('#pardonBtn', { hold: undefined, before: markSpoken,
      ...narrate("But Marc doesn't have to wait for options. 'Ask them to repeat' is always on the Command Bar.") }),
    marcSays(),
    ramon(R4c, 'next week'),
    optionsArrive(),
    tapIt(optionWhere(/./, 1), { before: markSpoken }),
    marcSays(),

    // ===== 7. Recipient design =====
    narrate("Recipient design. People shape what they say for the person listening.",
      { card: { kicker: CA, title: 'Recipient design', lines: ['People shape what they say', 'for the person listening.'],
        foot: 'Sacks, Schegloff & Jefferson, 1974' } }),
    narrate("Both asked Marc the same question.", { card: compareCard('') }),
    narrate("The plain answer is the same, 'Pretty good, thanks,' because that's how Marc talks.", { card: compareCard('-same') }),
    { card: compareCard(''), hold: 0.8, lead: 0, tail: 0 },
    narrate(async (p) => `What follows is shaped for each: for the barista, '${p.shapedText.barista}', and, for Ramon, '${p.shapedText.ramon}'`,
      { card: compareCard('-shaped') }),
    narrate("That comes from what Marc has told the app about Ramon. Tap 'Settings'.", { tap: '#settingsBtn', press: true }),
    { waitFor: '#settingsDialog[open]', ...narrate("Tap 'About me'.", { tap: settingsTab('aboutme'), press: true }) },
    { waitFor: topic('People in Your Life'), ...narrate("Tap 'People in Your Life'.", { tap: topic('People in Your Life'), press: true }) },
    { waitFor: ramonEdit, ...narrate("And tap the entry for 'Ramon'.", { tap: ramonEdit, press: true }) },
    { waitFor: '#settingsDialog[open] .wv-dim-row',
      before: (p) => p.$eval('#settingsDialog[open] .wv-dim-row', (el) => el.scrollIntoView({ block: 'start' })),
      highlight: 'all:#settingsDialog[open] .wv-dim-row',
      ...narrate("Ramon keeps his pull list, and Marc talks with him relaxed and short. Marc answers questions like these at his own pace.",
        { after: async (p) => { await p.click('#closeSettingsBtn'); await pause(600); } }) },
    ramon(R5, 'who won the Bucks', { accept: anyOffers(/who won/i) }),
    optionsArrive({ hold: undefined,
      ...narrate("An authentic voice is, honest, too. It won't invent facts about Marc's life, or answer trivia as though he knew.",
        { srt: "An authentic voice is honest, too. It won't invent facts about Marc's life, or answer trivia as though he knew." }) }),
    tapIt(optionWhere(/who won/), { before: markSpoken }),
    marcSays(),
    ramon(R6, 'rest of the weekend', { accept: anyOffers(/gaming|abuela|sunday|swim|comic/i) }),
    optionsArrive({ hold: undefined, ...narrate("It does know Marc's usual weekend, because he told it.") }),
    narrate("When he wants his own words, he types them and taps Reframe.", { tap: ownWordsBtn, press: true }),
    { waitFor: '#composerInput', before: (p) => typeInto(p, '#composerInput', 'Enchiladas'),
      highlight: '#composerInput', hold: 2.2 },
    tapIt('#reframeBtn', { before: async (p) => { await markBoth(p); p.aiAccept = offers((rs) => rs.every((r) => /enchilada/i.test(r.text))); },
      hold: 1.0, tail: waitForAI() }),
    newOptions({ hold: undefined, ...narrate("Every option is rebuilt around them. Nothing is said until he taps one.") }),
    tapIt(optionWhere(/abuela|enchilada/), { before: markSpoken }),
    marcSays(),

    // ===== 8. Openings and closings =====
    narrate("Openings and closings. Conversations end in steps, and either person can start the ending, or put it off.",
      { card: { kicker: CA, title: 'Openings and closings', lines: ['Conversations end in steps.', 'Either person can start the ending,', 'and either can put it off.'],
        foot: 'Schegloff & Sacks, 1973' } }),
    ramon(R7, 'next Saturday', { tail: 1.6 }),
    closingArrives({ ...narrate("Ramon starts the ending. The AI recognizes that and automatically offers Marc three goodbyes, plus one way to keep talking.") }),
    tapIt(optionWhere(/see ya/), { before: markSpoken }),
    marcSays(),
    narrate("To start the ending himself, Marc could have tapped Wrap up.", { highlight: '#windDownBtn',
      after: async (p) => { await endConversation(p); await p.click(panelButtonWith('Pulp Comics')); await pause(300); } }),

    // ===== 9. A screen built around these moves =====
    narrate("The screen layout follows the same principles. Each kind of move always appears in the same place, so Marc learns where it lives, and a static keyguard continues to fit the buttons.",
      { highlight: '#responseOptions' }),
    narrate("The Command Bar always offers repair, holding the floor, and wrapping up.",
      { highlight: '#listenControls' }),
    narrate("And without the AI, the Express Panel still works. His phrases speak, choosing a person or a place still changes which phrases he sees, and he can still type his own words and speak them.",
      { highlight: '#expressPanel' }),

    // ===== 10. Privacy and cost =====
    narrate("There's no account and no server. Marc's data stays on his device, and a whole conversation costs well under a dollar.",
      { card: { title: 'Privacy and cost', lines: ['No account, no server: Marc’s data stays on his device.', 'A whole conversation costs well under a dollar.'] } }),
  ].flat(),

  endings: {
    public: {
      file: 'Conversant AAC at ATIA 2027',
      steps: [
        narrate("The language model supplies the words. Conversation analysis supplies the structure. Marc decides what is said.",
          { card: { title: 'It speaks as him, not for him.', lines: ['Conversant AAC', 'conversant.volksswitch.org'] }, tail: 0.3 }),
        // Ken's spelling, which got Azure closest to stressing "as" and "for".
        narrate("It speaks, as, him. Not, for, him.",
          { srt: 'It speaks as him, not for him.', gap: 0,
            card: { title: 'It speaks as him, not for him.', lines: ['Conversant AAC', 'conversant.volksswitch.org'] }, tail: 3 }),
      ],
    },
  },
};
