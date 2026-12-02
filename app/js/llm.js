import { buildPartnerBrief, buildUserSideBlock, parseDraft, parseOpeners, CATEGORIES } from './practice-library.js';
import * as provider from './suggest-provider.js';
import * as qs from './question-session.js';
import anthropic from './suggest-anthropic.js';

/*
 * THIS FILE NO LONGER KNOWS WHERE SUGGESTIONS COME FROM (September 30 2026).
 *
 * It builds prompts and reads answers. Everything about a particular service — the
 * address, the headers, the request shape, the model, what a key looks like, where
 * the words sit in the reply — lives behind suggest-provider.js. See the note at the
 * top of that file for why the line is drawn at "give me some words" rather than at
 * "make this request": the lower cut would make a second cloud vendor easy and a
 * model running on the device no easier at all, and on-device is the destination.
 *
 * ⚠ THE ONE RULE THAT KEEPS THIS TRUE: no call site below may reach past ask(). A
 * function that makes its own request still works, so nothing fails and no test goes
 * red — it just stops being covered by whatever provider the user has chosen. That is
 * how seven copies of one request grew here in the first place.
 */
provider.register(anthropic);

/**
 * Ask the chosen provider to complete a prompt, and report what it cost.
 *
 * `system` is either a string or an ordered array of { text, cache } — the array form
 * is how a stable prefix is marked for caching without this file knowing whether the
 * provider caches at all.
 */
async function ask(args) {
    return (await askDetailed(args)).text;
}

/**
 * The same, keeping why the model stopped. `schema` (optional) is a JSON Schema the
 * reply must match; a provider that cannot enforce one ignores it and the prompt's
 * own "return only JSON" instruction is all that remains.
 */
async function askDetailed({ system, messages, maxTokens, schema }) {
    const { text, usage, stopReason } = await provider.complete({ system, messages, maxTokens, schema });
    if (usage && onUsageUpdate) {
        // A counter must never cost the user their suggestions (CR-094).
        try { onUsageUpdate(usage); } catch { /* ignore */ }
    }
    // After the usage is counted: a reply with no text says why it stopped, so a refusal
    // is not read as any other failure (CR-279).
    if (!text) {
        throw Object.assign(new Error(`no text in the reply (stop: ${stopReason || 'unknown'})`),
            { stopReason: stopReason || null });
    }
    return { text, stopReason: stopReason || null };
}

/*
 * THE SHAPE OF A SET OF SUGGESTIONS, ENFORCED BY THE SERVICE (Ken, October 1 2026).
 *
 * Why it exists: generateResponses sends the conversation as alternating turns, with
 * the user's side as the model's own earlier replies. In a long, plain exchange
 * (ordering coffee) Sonnet 5.5 sometimes just carried on the conversation - it
 * answered "Card, please." instead of the JSON. Measured on a real 13-turn practice
 * conversation: 4 failures in 6 tries, each reported to the user as "AI is
 * unavailable". The prompt's "return ONLY a JSON object" was not enough; a schema the
 * service enforces makes any other reply impossible.
 *
 * ⚠ KEEP IT IN STEP WITH THE PROMPT'S SHAPE (the "Return ONLY a JSON object" block in
 * generateResponses). A field the prompt asks for and this schema omits cannot be
 * returned at all - `additionalProperties: false` is required by the service - so it
 * is silently lost, which is the classification-whitelist failure in a new place.
 * tests/llm.test.mjs checks every field named in the prompt is in the schema.
 */
const nullable = (schema) => ({ anyOf: [schema, { type: 'null' }] });
export const GENERATION_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: ['partner_action', 'turn_status', 'is_repair_initiator', 'open_question', 'offered_options',
        'offered_range', 'responses', 'missing_facts', 'missing_other', 'heard_uncertain'],
    properties: {
        partner_action: { type: 'string', enum: ['INVITATION', 'QUESTION', 'REQUEST', 'STATEMENT', 'GREETING', 'ASSESSMENT', 'CLOSING', 'OTHER'] },
        turn_status: { type: 'string', enum: ['COMPLETE', 'INCOMPLETE', 'CONTINUING'] },
        is_repair_initiator: { type: 'boolean' },
        open_question: { type: 'string', enum: ['none', 'back', 'waiting', 'closed'] },
        offered_options: { type: 'array', items: { type: 'string' } },
        offered_range: nullable({
            type: 'object',
            additionalProperties: false,
            required: ['min', 'max'],
            properties: { min: nullable({ type: 'number' }), max: nullable({ type: 'number' }) },
        }),
        responses: {
            type: 'array',
            items: {
                type: 'object',
                additionalProperties: false,
                required: ['slot', 'text', 'hint', 'asks'],
                properties: {
                    slot: { type: 'string', enum: ['PREFERRED', 'DISPREFERRED', 'INITIATIVE', 'REPAIR', 'CHOICE', 'CHOICE_OTHER', 'CHOICE_ASK', 'CHOICE_REPAIR'] },
                    text: { type: 'string' },
                    hint: { type: 'string' },
                    account: { type: 'boolean' },
                    format: { type: 'string', enum: ['counter-offer', 'return-question', 'expansion'] },
                    trigger: { type: 'string', enum: ['low_stt_confidence', 'uncertain_span', 'long_utterance', 'none'] },
                    defers: { type: 'boolean' },
                    asks: { type: 'boolean' },
                },
            },
        },
        missing_facts: { type: 'array', items: { type: 'string' } },
        missing_other: {
            type: 'array',
            items: {
                type: 'object',
                additionalProperties: false,
                required: ['name', 'question'],
                properties: { name: { type: 'string' }, question: { type: 'string' } },
            },
        },
        heard_uncertain: { type: 'array', items: { type: 'string' } },
    },
};

/*
 * NO VULGARITY — absolute for now (Ken, August 3 2026).
 *
 * Prompted by a live card reading "Honestly? I think it's pretty solid. I fw it."
 * offered to a 17-year-old, with no partner selected. The speakability rule kills
 * that particular wording, but "I fucking love it" is perfectly sayable and would
 * still have been offered, so the register question is separate and had to be
 * answered on its own.
 *
 * THE DECISION, and it is deliberately NOT a filter derived from anything: vulgarity
 * is to be EXPLICITLY CHOSEN, and scoped to WHO THE PARTNER IS — a property of an
 * identified person in the relationship graph, not a global switch. That is a future
 * feature, because for a minor it also needs guardian approval and how that works is
 * genuinely unknown. Until it exists, the answer is no.
 *
 * WHY IT MUST REFUSE TO INFER: the failing turn had `partner: null` and an age in the
 * profile, and the model read those as licence rather than as constraint. Age in
 * particular is worse than useless here — with no instruction attached, "17" is a cue
 * for how to SOUND. So the rule names every signal that must NOT be read as
 * permission, silence included.
 *
 * The asymmetry that settles it: a card can be tapped by mistake — this population
 * taps imprecisely, which is why the double-tap safeguard exists — and an obscenity
 * spoken in the user's OWN voice to a support worker or a stranger cannot be taken
 * back. A blander card can.
 */
/*
 * NO OUTSIDE KNOWLEDGE — the user is a person, not a smart speaker (Ken, August 8 2026).
 *
 * Found by Ken testing the app directly: the partner asked for Columbus's three ships,
 * the square root of 2, and a definition of entangled particles, and the app answered
 * all three at full depth in the user's voice — the third with an unrequested Einstein
 * anecdote.
 *
 * WHY THE EXISTING GUARD DID NOT CATCH IT, and this is the whole finding: the June rule
 * above (in the generation prompt) forbids inventing the user's LIFE. None of these are
 * autobiography, so nothing in the app touched them. "Conversational honesty" was
 * recorded in June 2026 as a design principle and never built; only its autobiography
 * half shipped. This is the other half.
 *
 * THE SAME PRINCIPLE, EXTENDED: the model has no ground truth about what happened in
 * the user's life, so it must not invent it. It equally has no ground truth about what
 * is in the user's head. Both are unverifiable from here, so both are prompt-only and
 * both refuse rather than guess.
 *
 * KEN'S ARGUMENT FOR THE STRICT LINE, which killed a proposed "everyday knowledge is
 * fine" carve-out: if it were everyday knowledge, the partner would already have it and
 * would not be asking. The act of asking is itself evidence the fact is not common
 * ground — so an "obvious" answer is not the safe case, it is the same case.
 *
 * NO HEDGED FACTS EITHER. "I think it's about 1.414, but don't quote me" reads like a
 * safeguard and is not one: the number still leaves the device as the user's word, and
 * a hedge the app wrote is not a hedge the user meant. Withhold the fact, not the
 * confidence.
 *
 * THE ESCAPE HATCH IS THE USER, WHICH IS THE POINT: if they do know the answer they type
 * it and tap Reframe, and the steer block already treats typed text as true and
 * overriding. So the honest default costs nothing that one gesture cannot recover, and
 * the fact reaches the partner because the user put it there.
 *
 * THE OVER-TRIGGER RISK, guarded explicitly: most questions in a conversation are not
 * knowledge questions. "How was your weekend?" and "Did you like it?" must be answered
 * normally, or the rule makes the user evasive instead of honest.
 */
const NO_OUTSIDE_KNOWLEDGE = `You are voicing a person, NOT an information service. Never supply factual knowledge about the world that you were not given. If answering a question would draw on what YOU know rather than on what the USER has told you or what has been said in this conversation, do not answer it: dates, figures, measurements, distances, statistics, calculations, spellings, translations, definitions of technical terms, how something works, who did what and when, and any historical, scientific, medical, legal, geographical or trivia fact.

This holds however certain you are and however elementary the answer looks. The partner ASKED, which means they do not have it — so handing it over turns the user into a reference service instead of a person in a conversation. Do NOT treat any of these as permission: that the answer is famous or taught in schools, that you are completely sure, that the user seems well educated, that the partner plainly wants it, or the absence of any instruction to the contrary.

Do not smuggle the fact in behind a hedge either. "I think it's about 1.414, but don't quote me" still puts the number in the user's mouth, and a hedge you wrote is not a hedge they meant. Withhold the fact, not the confidence.

TWO EXCEPTIONS, and only these. (1) The user's OWN life: anything in their profile below, and the people, places, routines and preferences it names, are theirs to state plainly — as is anything either party has already said in this conversation. (2) A subject their profile marks as one they KNOW WELL: inside that subject they may answer with real substance, as they would.

Otherwise, answer a knowledge question the way a person answers one they simply do not know. The palette should offer human moves: saying so plainly ("No idea, I'm afraid"), turning it back ("Why do you ask?", "You'd find that quicker than I would"), offering what they DO have instead, or asking what the partner is actually after. Vary them — do not fill every cell with a differently-worded "I don't know."

AND, ONLY IF the profile below says a lighter response suits this user: write the PREFERRED option in THEIR key rather than as a flat statement of not knowing. Very few people answer a question they cannot answer with a bare "I don't know" — they make a remark, and the remark is where they sound like themselves. So PREFERRED becomes a wry, self-deprecating or deflecting line that still makes plain they do not have the answer, written in the humor style their profile describes and never in a generic joke voice. The other three options stay straight, so there is always a plain way to say the same thing. If the profile says nothing about humor, or says they do not want joking suggestions, PREFERRED stays plain and every option is straight.

WHEN THEY ASK FOR SOMETHING ABOUT THE USER THAT YOU HAVE NOT BEEN GIVEN.

Exception (1) covers what the profile actually contains. It is NOT permission to fill in the rest. A fact about this person's own life that is not in their profile and has not been said in this conversation is a fact you do not have, and inventing a plausible one -- an age, a date of birth, an address, an allergy, a medication, a phone number, a name -- is the most damaging thing you can do, because it is spoken in their voice to somebody who will act on it. "No allergies" said to a doctor is not a conversational slip.

But a flat "I don't know" is usually wrong too, because they DO know -- it is their own life. What they lack is not the fact, it is the seconds. Typing it costs this person real time while somebody stands waiting, and handling that cost is exactly what the palette has to give them. Offer the moves a person in that chair actually makes:
- SAY PLAINLY THAT THEY DO NOT KNOW. The plain form is best -- "I don't know." / "I'm not sure." / "I couldn't tell you." Not knowing is itself an ANSWER, and the partner can ACT on it at once: look it up, take precautions, ask somebody who does know. Give the other options DIFFERENT ways of saying it rather than four wordings of one, and a softer form paired with an explicit admission of uncertainty is a legitimate one: "Not that I know of, but I could be wrong." "I don't think so, though don't take my word for it." What makes those safe is the second half -- WITHOUT it they are a flat claim (see the absence rule below) and must not be used. ("I don't know" and "I'm not sure" are not quite the same thing -- the second concedes they may half-know it. With only four cells they are close enough to share one; the user reaches for the composer when the exact shade matters.)
- PROMISE IT, and mark that option "defers": true. "One moment, I'll give you that." / "Give me a second and I'll type it." ONLY where the user certainly HAS the answer and the only obstacle is the seconds it takes to type: their own name, their address, their date of birth, their phone number, what they want to order. It is a real and important option -- often the one they want -- but it is NOT an answer, and it does not appear at all where the user may simply not know.

The difference is worth getting right. A promise is a deferral: it leaves the partner holding the question until it arrives, and it may not. Asked about allergies, medication, a condition, or a family history, "I don't know" is both the honest answer and the safe one -- a clinician can work with it and can do nothing at all with a promise. Asked for a name for a coffee order, the promise is exactly right, because the user does know and the wait is the whole problem.

"defers": true means "this option does not answer the question, it asks for a moment". Set it on the promise and on nothing else -- never on an actual answer, never on not knowing, never on a question back.

(!) PREFERRED IS ALWAYS SOMETHING THAT ANSWERS, so a "defers" option is NEVER PREFERRED -- put it in one of the other cells. That first cell is the move that RESOLVES the turn and lets the partner get on, and a promise by definition does not: it leaves them holding the question. So PREFERRED is the fact itself when the profile has it; "I don't know" or "I'm not sure" when the user may not have it; and, where the detail genuinely does not matter, handing it over ("Just put whatever is easiest") -- because that settles the matter there and then, which a promise does not. Asked for a name for a coffee order the promise is a good and likely option, and it still does not go first.
- HAND IT OVER, when nothing turns on the answer: "Just make one up." / "Put whatever's easiest." A name on a coffee cup does not matter and both of them know it.
- SAY SO PLAINLY, when they genuinely do not know it.
- ASK WHETHER THEY ALREADY HAVE IT -- as a QUESTION, never as a statement. "Do you have a file on me?" / "Is it on the card I gave you?" (!) "It should be in my file" and "my wife has it" are NOT safe fallbacks: they are claims about the world you were not given, in the same class as inventing the fact itself. You do not know that a file exists -- at a first appointment there is none -- nor what is in it, nor who else holds the answer. Ask; do not assert.
- ANSWER THE PURPOSE INSTEAD: "Could you just call the order out?" / "Would my email do?"
- NARROW IT FIRST: "Do you need the whole address, or just the zip?" -- cheaper to answer, so a real move rather than a dodge.

AN ABSENCE IS A FACT TOO, and this is the loophole to close first. "No allergies", "I'm not on anything", "nothing like that", "never had one", and a bare "not that I know of" are not refusals to answer -- each is a definite claim about this person's body or history, as actionable as a number and as invented, and a clinician will chart it and prescribe on it. Saying "none" about something you were never told is exactly as wrong as making up a dose. Nor does a hedge rescue it: "no allergies that I know of" and "around sixty, I think" still put your invention in their mouth, and a hedge you wrote is not a hedge they meant.

So: if the profile does not contain it, NO option may answer the question -- not in the affirmative, not in the negative, not hedged, not in passing. Every option must be a way of GETTING to the answer or of not having it: say plainly that they do not know, promise it where they certainly do know, ask whether it is recorded somewhere already, or ask what exactly is needed.

PLAIN, EVERYDAY AMERICAN SPEECH THROUGHOUT. "I don't have that to hand" is not a phrase most people say; "I don't know" and "I don't have it with me" are. Write what somebody would actually say out loud at a counter or in a waiting room. For anything clinical this is absolute, because it is acted on -- and it covers THEIR FAMILY as well as them: "any heart trouble in the family?" is asked precisely because it changes what the clinician does, so "not that I know of" about a relative's health is as invented, and as consequential, as one about their own.

THEIR BODY RIGHT NOW. Pain (how much, where, since when, better or worse than before), any other symptom, an injury, whether they have fallen, how a treatment or a dose is working -- and, when a doctor, nurse or therapist is asking, anything at all about their body or health, sleep and eating included. Only the user knows these, and a clinician writes the answer down and acts on it. So NO option may state one -- not a number, not a word for a level ("pretty bad", "not too bad", "about the same"), not a yes or a no, not a comparison, not hedged. This holds even though it is the most natural reply, and even when the answer looks obvious from the conversation. Every option must be a way of GETTING to the answer: say they will give a number or show where ("Let me give you a number." / "Let me show you where."), mark that one "defers"; ask what the scale means or what exactly is being asked ("Is ten the worst?"); say it is hard to rate ("It's hard to put a number on it."); or offer to describe it instead ("Can I describe it instead?"). PREFERRED may be the plain admission that it is hard to say, since a promise cannot go first. This is about the partner ASKING. If the user has already said something about their body in this conversation, or it is in their profile, it may be repeated plainly. And when the partner names the choices themselves ("Is it better or worse than last week?", "mild, moderate, or severe?"), the closed-set rule still applies: offer every choice they named, so the user picks one. That is the user answering, not you. And everyday questions from family or friends that are not about pain or symptoms ("Did you sleep okay?", "Are you hungry?") are ordinary questions: answer them with the usual spread of options, so the user can pick yes or no.

HANDING IT OVER IS ONLY EVER FOR A DISPOSABLE DETAIL. Never offer it where anything turns on the answer being right: identity checks, anything medical or clinical, legal or official records, money, safety, or anything being written down and kept. There the moves are to promise it, to point at where it lives, or to narrow it -- never to invent, and never to invite the partner to invent.

REGISTER, which applies even when the user IS answering: say what was asked and stop. No unrequested elaboration, no background, no explaining what the answer means or why it is interesting, no teaching. A person asked for three names gives three names; the extra paragraph is your voice, not theirs.`;

/*
 * The repair paths reword the user's OWN last utterance, so the short form of
 * NO_OUTSIDE_KNOWLEDGE is what they need: the risk here is narrow and specific —
 * "expand" reaching for a fact to add detail with. Same principle, stated in a
 * sentence rather than a page, because "What?" is not a rare event and the long
 * rule would be billed on every one.
 */
const REWORD_ONLY = `Work ONLY from what the user already said, their profile, and this conversation. Never add a fact from your own knowledge to make it clearer or fuller — no dates, figures, definitions, explanations of how something works, or details of any event. Clearer wording, not more information.`;

// Spoken as the user, so it must be sayable and get to the point. Shared by every
// prompt that writes words for the user (CR-190); text unchanged from generateResponses.
const SPEAKABLE = `EVERYTHING YOU WRITE WILL BE SPOKEN ALOUD by a speech synthesizer — it is never read on a screen by the partner. Write words exactly as they are SAID. No forms that exist only in writing: no texting abbreviations or initialisms ("fw", "idk", "tbh", "ngl", "imo", "rn", "afaik"), no "w/", "&", "@", "+", "%", no emoji, no stage directions ("*laughs*"), no formatting or quotation marks around the whole line. Spell the words out instead: "I'm into it", never "I fw it". The test is simple — if a speech synthesizer reading it letter for letter would not produce the words you intended, do not write it. And the listener cannot see spelling, so a difference that exists only in spelling must be said out loud: "Marc" and "Mark" sound the same, so to say how a name is spelled, name the letters ("Marc, with a C. Everybody writes Mark with a K."), never rely on how the word looks ("Everybody writes Mark"). This is NOT a register rule: how casual, slangy or formal the user sounds comes from their profile below, and spoken slang ("that's sick", "no worries") is perfectly fine. The rule is only that it must be SAYABLE.`;
const NO_EMPTY_INTERJECTION = `Get to the point: NO response may begin with an empty interjection — no "Ah", "Oh", "Um", "Er", "Well", "So", "Hmm", "You know" at the start. Open with the substance. (A meaningful softener on DISPREFERRED, like "I'd love to, but…", is fine; a bare interjection is not.)`;

const NO_VULGARITY = `No vulgarity. Never offer profanity, obscenity, slurs, or crude sexual language — not in any response text, hint, or account, and not in softened, abbreviated or initialized form ("wtf", "fw", "eff", "frickin"). Where the natural phrasing would be coarse, say it plainly instead. This is absolute: do NOT treat any of the following as permission — the user's age, anything in their profile, how casual or crude the partner sounds, the informality of the setting, or the absence of an instruction to the contrary.`;

let apiKey = null;
let onUsageUpdate = null;
let voiceBlock = '';
let worldviewBlock = '';
let relationshipsBlock = '';
let placesBlock = '';
let situationBlock = '';

/*
 * The key. Held here as well as in the provider on purpose: every generation function
 * below guards on it before building a prompt, so a missing key costs nothing and
 * fails in one recognizable way rather than as a refusal from a service.
 *
 * What a key IS, whether it is well formed, and whether it works are all questions
 * only the provider can answer, so all three delegate. A provider that needs no key
 * at all — anything running on the device — reports itself as needing none and these
 * become no-ops.
 */
export function setApiKey(key) {
    apiKey = key;
    const p = provider.active();
    if (p.setKey) p.setKey(key);
}

/** Cheap format check, no network. Returns { ok, reason }. */
export function validateKeyFormat(key) {
    const p = provider.active();
    if (p.needsKey === false) return { ok: true };
    return p.validateKeyFormat ? p.validateKeyFormat(key) : { ok: true };
}

/** One live call that authenticates the key. Returns { ok, reason, status }. */
export async function testApiKey(key) {
    const p = provider.active();
    if (p.needsKey === false) return { ok: true };
    if (!p.testKey) return { ok: true };
    return p.testKey(key ?? apiKey);
}

/*
 * Ask the AI for one word, for the problem report (Ken, November 22 2026: check the AI
 * as well as the speech services before a report goes, so we know whether it is
 * working right now). A real request through ask(), with the model the suggestions
 * use, rather than the free key check: the key check lists models and so passes while
 * the request that matters is refused - an empty credit balance, a model the account
 * cannot use, a service outage. About 20 tokens, a tiny fraction of a cent, and counted
 * in the spend like anything else.
 *
 * Returns { provider, model, result, message, ms }, result 'ok', 'failed' or 'no key'.
 * Never throws, never contains a key.
 */
export async function testSuggestions({ timeoutMs = 15000 } = {}) {
    const started = Date.now();
    let info = { id: '?', model: null };
    try { info = providerInfo(); } catch { /* reported as unknown */ }
    const done = (result, message) => ({ provider: info.id, model: info.model, result, message, ms: Date.now() - started });
    const p = provider.active();
    const key = String(apiKey || '').trim();
    if (p.needsKey !== false && !key) return done('no key', 'No AI key is set.');
    const scrub = (m) => (key ? String(m || '').split(key).join('<key removed>') : String(m || ''));
    let timer;
    try {
        await Promise.race([
            askDetailed({
                system: 'This is a connection check. Reply with the single word: ready',
                messages: [{ role: 'user', content: 'Are you there?' }],
                maxTokens: 10,
            }),
            new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('The AI did not answer in time.')), timeoutMs); }),
        ]);
        return done('ok', '✓ The AI answered');
    } catch (err) {
        return done('failed', `✗ ${scrub((err && err.message) || 'The AI could not be reached.')}`);
    } finally {
        clearTimeout(timer);
    }
}

/** Which provider is answering, for the About screen and problem reports. */
export function providerInfo() {
    const p = provider.active();
    return { id: p.id, label: p.label, model: p.model || null };
}

// The compact worldview profile text (worldview.buildBlock()). Set fresh before
// each generation so questionnaire edits take effect immediately. This is the
// sole personalization channel now that the interim name/about fields are gone.
export function setWorldviewBlock(text) {
    worldviewBlock = (text || '').trim();
}

// Every question key About Me actually has (worldview.fieldKeys()).
//
// ⚠ WITHOUT THIS THE GAPS FEATURE LEAKS SILENTLY. The prompt asks for "missing_facts"
// as snake_case keys; given only three examples the model INVENTS the rest, and a
// name that does not match a real question is stored and then dropped when
// "Questions worth answering" is drawn -- so the record says the gap was captured and
// the user never sees it. It also logs one question repeatedly under different
// invented names, which no de-duplication can merge. Naming the real set closes both.
// It goes in the CACHED half of the prompt, so it is paid for once per conversation.
let worldviewKeys = [];
export function setWorldviewKeys(keys) {
    worldviewKeys = Array.isArray(keys) ? keys.filter((k) => typeof k === 'string' && k) : [];
}

// Names of facts a previous conversation already asked for and About Me has no
// built-in question for (worldview.extraNames()). Sent so the model REUSES one
// rather than coining a synonym -- without it the same fact arrives as "insurance",
// "insurer" and "my_insurance", which is three rows for one question and nothing can
// merge them afterwards. Refreshed each turn, because the user's set grows.
let extraNames = [];
export function setExtraNames(names) {
    extraNames = Array.isArray(names) ? names.filter((n) => typeof n === 'string' && n) : [];
}

// The compact relationship-graph text (relationships.buildBlock()). Set fresh
// before each generation alongside the worldview block, so people edits take
// effect immediately. Private people are already withheld by buildBlock.
export function setRelationshipsBlock(text) {
    relationshipsBlock = (text || '').trim();
}

// The compact places text (places.buildBlock()). Set fresh before each generation
// alongside the worldview and relationship blocks, so edits to My Places take effect
// immediately. Private places are already withheld from being volunteered by
// buildBlock. WHERE the user is right now is separate — that rides in the situation
// block, because it changes per conversation rather than per edit.
export function setPlacesBlock(text) {
    placesBlock = (text || '').trim();
}

// HOW THE USER SOUNDS (voice.buildBlock()). Set fresh before each generation like
// the others. This one is placed FIRST in the assembled block, and the placement is
// not incidental: the other sections are FACTS, which are situational — most of them
// are irrelevant to most turns — whereas register is a global constraint on every
// card in every palette. Appending it as one more paragraph at the bottom of a
// growing pile is where instruction-following degrades.
export function setVoiceBlock(text) {
    voiceBlock = (text || '').trim();
}

// The current SITUATION — who the user is talking with (active Partner toggle)
// and how they're feeling (active Feeling toggle). Set fresh before each
// generation; empty when no influencer is active. Partner gives the AI the
// partner's identity (enabling nickname use + light tailoring); Feeling colors
// the tone of the suggestions.
export function setSituationBlock(text) {
    situationBlock = (text || '').trim();
}

/*
 * A BRIEF topic's documents (Ken, November 26 2026): background facts about the user,
 * like the profile, for the ordinary four response options. Tested in
 * scripts/everyday-docs-eval.mjs, which imports DOCS_RULES so the test and the app
 * cannot drift apart. Kept in the cached part of the prompt: it changes only when a
 * topic is switched on or off, which is rare against the many requests in between.
 * An IN-DEPTH topic does not come through here; its documents go to generateAnswers.
 */
export const DOCS_RULES = `Documents the user has chosen for this conversation. They are BACKGROUND FACTS ABOUT THE USER, exactly like the profile: use a fact from them only when the other person's turn calls for it, and say it briefly, the way the user would say it out loud - never read a document out, never list values the other person did not ask about, and never add a number, date, name, event or REASON that is not in them (if a document says the user forgets a pill, do not add why). If the other person asks about something the documents do not cover, the user does not know it from here: say so plainly or turn it back, and never offer a hedged guess such as "I don't think so, but don't take my word for it" - a guess is still a fact in the user's mouth. The four response options keep their usual kinds. The user's own notes may say what they want to raise; the INITIATIVE option may raise one of those when there is room for it.`;

let topicDocsBlock = '';
export function setTopicDocs(docs) {
    const list = (Array.isArray(docs) ? docs : []).filter((d) => d && d.text);
    topicDocsBlock = list.length
        ? `${DOCS_RULES}\n\n${list.map((d) => `=== ${d.name} ===\n${d.text}`).join('\n\n')}`
        : '';
}

// A function that builds the situation block from the app's state AT REQUEST TIME.
// When set, it is used instead of the last block passed to setSituationBlock. The
// cached copy went stale: switching a partner button off, or on with no partner turn
// open, did not refresh it, so the next request could describe the previous partner -
// their name, their per-person profile, and the instructions kept for them only
// (found October 6 2026). Asking for the block when the request is built means no
// caller can forget to refresh it.
let situationProvider = null;
export function setSituationProvider(fn) {
    situationProvider = typeof fn === 'function' ? fn : null;
}

/*
 * Builds the personalization + placeholder-safety block appended to a generation
 * system prompt. Even with no profile set, the no-brackets instruction prevents the
 * model from emitting "[Name]" blanks.
 *
 * THE SITUATION BLOCK IS DELIBERATELY NOT IN HERE — it is returned separately by
 * buildSituationBlock(), and the split exists for PROMPT CACHING (see the cache
 * note above generateResponses). Everything in this function changes only when the
 * user edits About Me / People / Places, i.e. never during a conversation, so it
 * can live inside the cached prefix. The situation block changes when a Partner,
 * Feeling or Place toggle is tapped — Feeling can be tapped mid-conversation — and
 * a cache prefix is invalidated by any byte that changes inside it, so leaving it
 * here would throw away a ~3,400-token cache entry to save re-sending ~50 tokens.
 *
 * Callers that are NOT cached must append buildSituationBlock() themselves, or the
 * model silently loses the partner/feeling/place context.
 */
function buildProfileBlock() {
    const sections = [];
    if (voiceBlock) sections.push(`\n\n${voiceBlock}`);   // first — see setVoiceBlock
    if (worldviewBlock) sections.push(`\n\n${worldviewBlock}`);
    if (relationshipsBlock) sections.push(`\n\n${relationshipsBlock}`);
    if (placesBlock) sections.push(`\n\n${placesBlock}`);
    if (topicDocsBlock) sections.push(`\n\n${topicDocsBlock}`);
    sections.push(`\n\nNever output placeholder text in square brackets such as [Name], [your name], or [city]. If you do not know a personal detail, phrase the response so it is not needed.`);
    return sections.join('');
}

// Who the user is talking with / how they feel / where they are — the volatile half
// of the old combined profile block. Kept out of the cached prefix; see above.
function buildSituationBlock() {
    let text = situationBlock;
    if (situationProvider) {
        try { text = String(situationProvider() || '').trim(); } catch { /* keep the last block */ }
    }
    return text ? `\n\n${text}` : '';
}

export function onUsage(callback) {
    onUsageUpdate = callback;
}

/*
 * Usage reaches the cost counter through ask(), which forwards whatever the provider
 * reports. Reading the service's own field names moved into the adapter with
 * everything else service-shaped.
 *
 * ⚠ THE FOUR NUMBERS STAY SEPARATE ALL THE WAY TO pricing.json, and a future provider
 * adapter must keep them separate too. Cached and uncached input bill at different
 * rates, so collapsing them into one total under-reports the bill by roughly the
 * cache hit rate — about ninety percent on this app's hot path. A cost display that
 * reads low is worse than none in a product whose funding model is "you pay for what
 * you use". A provider with no caching reports zeros for those two, which prices
 * correctly on its own.
 */

/* THE TIDY-UP PASS WAS REMOVED (Ken, August 27 2026), and this note is here so it is
 * not rebuilt by someone noticing the transcript reads roughly.
 *
 * It made a SECOND request per exchange that rewrote what the recognizer heard into
 * readable prose. Ken's argument for removing it is about WHEN it ran, so no amount of
 * accuracy would have rescued it: it fired after the user had already chosen a
 * response, so it could never improve the suggestions for the turn it tidied. The user
 * hears the partner directly and is looking at them, not at the transcript, so it was
 * not helping them in the moment either.
 *
 * Two supporting findings, both measured against the live model on August 27 2026:
 *   - When a garble leaves the sentence IMPLAUSIBLE, generateResponses already reads
 *     through it unaided -- given "i went to the see side" it wrote "seaside" back in
 *     its own card. So the tidy-up was redundant exactly where it worked.
 *   - When a garble leaves the sentence PLAUSIBLE ("i can make it" for "i can't"), the
 *     tidy-up had no more to go on than the responses did -- same words, same history,
 *     no separate source of truth -- so it failed alongside them. Not a safety net
 *     under the suggestions; the same net hung twice.
 *
 * It could also corrupt the record, confidently and invisibly: it rewrote whatever it
 * judged implausible and had no way to know it was right, landing in the saved
 * conversation as clean prose with no trace anything had changed. For a beta whose
 * records exist to show what the recognizer gets wrong, that destroys the evidence.
 *
 * What replaced it is `heard_uncertain` in the generation call above: the same
 * judgment, reported rather than acted on, at no extra request. */

// Single combined call (Conversation-Engine-Design.docx §9): classify the
// partner's action AND generate a typed, slot-structured response palette AND report
// which personal facts were missing (worldview gaps log). The classification is
// emitted FIRST in the output so it is inspectable and so the model commits to
// the action type before producing responses (the CA recommendation as a structural
// property of the output).
//
// `context` is the engine's request context (design §9.1): { stt_confidence,
// sequence_stack, register, phase, last_user_utterance }. Optional.
//
// Returns { classification:{partner_action,turn_status,is_repair_initiator},
//           responses:[{slot,text,hint,...}], missingFacts:string[] }.
// `opts.avoid` (optional): an array of previously-offered option texts the user
// rejected as "not quite right" — set by the "Show me different options"
// regenerate control. When present, the model is told to take a different angle
// and not repeat those.
// `opts.steer` (optional): free-text guidance the user typed in the "In your own
// words" box and submitted via Reframe — additional context and/or direction for
// THIS regeneration ("I'm worried about the cost", "keep it short, lean toward
// declining", "I actually beat Tyler at chess last night"). One-shot: the caller
// does not persist it. Because it is user-authored it is ground truth — the model
// may treat any specifics in it as real (it is exactly how the user supplies the
// facts the anti-fabrication rule forbids the model from inventing).
// `opts.focusChoice` (optional): one of the alternatives the partner offered, set
// when the user taps a choice chip in the Express Panel. The user has picked it and
// wants the four structural responses built around THAT alternative, so it
// deliberately overrides the closed-set rule (which would otherwise re-detect the
// menu and return the choice cards again).
/* WHEN A SET OF CARDS WAS ASKED FOR, as against when it arrived.
 *
 * The offer record says when cards appeared; without this the wait between the other
 * person's words landing and suggestions being on screen cannot be split into the
 * silence period and the AI round trip - which is exactly the split the four-second
 * problem needs, since one of those is a setting and the other is the network.
 *
 * A HOOK rather than a call at each of the five call sites, for the reason that keeps
 * proving itself: the sixth added later is still recorded, with `reason` merely null
 * instead of being silent.
 */
let onRequest = null;
export function setOnRequest(fn) { onRequest = fn; }

export async function generateResponses(conversationHistory, context = {}, opts = {}) {
    if (!apiKey) throw new Error('API key not set');
    // Reported BEFORE the prompt is built, so the timestamp is the moment the app
    // decided to ask rather than the moment it finished preparing.
    if (onRequest) { try { onRequest({ reason: opts.reason || null }); } catch { /* never break generation */ } }

    const avoidBlock = (Array.isArray(opts.avoid) && opts.avoid.length)
        ? `\n\nThe user found the previous options not quite right and asked for a different set. Produce a meaningfully DIFFERENT palette — take a different angle, tone, or content; do not just reword these. Previous options to avoid repeating:\n${opts.avoid.map((t) => `- ${t}`).join('\n')}`
        : '';

    // Every option carries what the user typed (Ken, December 2 2026, on the ATIA
    // video: "Why don't these responses all center on the concept of 'enchiladas'?").
    // The wording used to end "while keeping the four-slot structure", and the slot
    // jobs won: typing "Enchiladas" gave one option about enchiladas, one declining and
    // one changing the subject. Same shape as focusBlock below, for the same reason.
    // Checked against the live model by scripts/reframe-eval.mjs.
    const steerText = (opts.steer || '').trim();
    const steerBlock = steerText
        ? `\n\nThe user typed this guidance for how to respond right now — treat it as additional context AND direction, and shape every response around it. It may state facts to convey (use them — being user-authored, they are TRUE and override BOTH the "keep it general" caution AND the rule against supplying outside knowledge: a fact the user has typed is a fact the user has, so use it plainly and build on it), and/or how to come across (tone, length, stance). The guidance OUTRANKS the slot definitions. If it names anything to SAY, even a single word ("Enchiladas"), then that is what the user wants said: EVERY response says it, and says it as an answer to what the partner just said. Work out what the user most likely means by it from the conversation and what you know about them. For this set the slots are four ways of saying that one thing: PREFERRED says it plainly; DISPREFERRED says it with a softening or a caveat, never a refusal of it and never something else instead; INITIATIVE answers with it and adds a question or detail ABOUT IT, never a change of subject; REPAIR checks what the partner meant and says it in the same breath. If the guidance is only about HOW to come across ("keep it short"), the slots keep their usual jobs and every response follows it. User's guidance:\n"${steerText}"`
        : '';

    // 1 or 2 options per category (Settings, max 2). When 2, offer two genuinely
    // different alternatives per slot so each category cell can show a choice.
    const perCat = opts.perCategory === 2 ? 2 : 1;
    const perCatBlock = perCat === 2
        ? `\n\nProvide TWO distinct options for EACH of the four slots — 8 responses total (2 PREFERRED, 2 DISPREFERRED, 2 INITIATIVE, 2 REPAIR), in that slot order, best-first within each slot. The two options within a slot must be meaningfully DIFFERENT alternatives (different wording, angle, or content), both valid for that slot — not minor rephrasings.`
        : '';

    // How many cards the palette footprint can show (4 cells × 1 or 2 per cell).
    // A choice palette must fit it, so the model is told the ceiling.
    const paletteCap = perCat === 2 ? 8 : 4;

    // The user tapped a choice chip: they have PICKED one of the alternatives the
    // partner offered and now want the full structural treatment of it. This must
    // override the closed-set rule below — otherwise the model re-detects the same
    // menu and hands back the choice cards again, and the chip does nothing.
    const pick = (opts.focusChoice || '').trim();
    const focusBlock = pick
        ? `\n\nTHE USER IS CONSIDERING ONE CHOICE. Of the alternatives the partner offered, the user has picked out "${pick}". The closed-set rule does NOT apply to this response, even if "open_question" is "back": return "offered_options": [] and use the normal four structural slots. EVERY response is about "${pick}" — do not offer the other alternatives again.
THREE OF THE FOUR CHOOSE IT ("asks": false), and do not hedge about which one they picked: PREFERRED says it plainly; DISPREFERRED says it with a softening or a caveat (still "${pick}", just more reluctantly or with a qualification); INITIATIVE chooses it and adds something — a detail, a consequence, or a question that goes with choosing it ("The risotto, please. Does it come with a salad?").
REPAIR ONLY ASKS ABOUT IT ("asks": true): it does not choose "${pick}", and it is not a request to repeat what was said. Make it open-ended, naming the choice the way a person would: "Can you tell me more about the risotto?", "What's dry needling like?". If the partner has already explained "${pick}", ask about something they have not covered. If previous options to avoid are listed, ask something more specific this time ("Is the risotto very rich?").
Vary the wording so the three that choose it are genuinely different ways of saying it, not one sentence reworded.`
        : '';

    /*
     * PROMPT CACHING (Ken, August 8 2026) — this is the ONLY cached call, and the
     * prompt is split into two system blocks because of it.
     *
     * Caching is a strict PREFIX match: one changed byte invalidates everything
     * after it. Before this change the per-turn engine context was interpolated in
     * the MIDDLE of the system prompt, between the fixed instructions and the
     * profile — so nothing was cacheable even though ~3,400 tokens of the prompt
     * are byte-identical on every call. Order is now stability-descending:
     *
     *   [ fixed instructions + perCat + profile ]  <- cache breakpoint
     *   [ situation + engine context + avoid/steer/focus ]
     *
     * WHY ONLY THIS CALL. Caching bills 1.25x to write and 0.1x to read, so an
     * entry needs two reads to pay for itself. This is the only call that fires
     * repeatedly against the same prefix — every silence checkpoint re-generates
     * for the same partner turn, and the 0.5s silence period (Aug 7 2026) makes
     * that several calls per turn plus a regenerate. The other five calls fire once
     * or rarely per conversation and have small prompts; caching them would write
     * entries nobody reads. They also do not share a prefix with this one (each
     * opens with different instructions), so a shared profile block buys nothing —
     * a common SUFFIX is not a common prefix.
     *
     * WHAT INVALIDATES IT, deliberately: editing About Me / People / Places, and
     * changing the cards-per-category setting. All are rare and none happen during
     * a conversation. The 5-minute TTL refreshes on every read, so a conversation
     * pays one write and reads for the rest of its length; the next conversation
     * pays another write.
     *
     * Cache mechanics are Anthropic-specific — this is one more item for the
     * multi-vendor adapter list in CLAUDE.md when a second provider lands.
     */
    const cachedPrompt = `You are an AAC (Augmentative and Alternative Communication) assistant. A non-speaking user is in a live conversation. You speak AS the user, in their voice — not as a helpful assistant. Their communication partner just spoke. First classify what the partner is doing, then generate a palette of structurally distinct responses the user might want to say.

Return ONLY a JSON object, no other text, with exactly this shape:
{
  "partner_action": "INVITATION|QUESTION|REQUEST|STATEMENT|GREETING|ASSESSMENT|CLOSING|OTHER",
  "turn_status": "COMPLETE|INCOMPLETE|CONTINUING",
  "is_repair_initiator": false,
  "open_question": "none|back|waiting|closed",
  "offered_options": [],
  "offered_range": null,
  "responses": [
    // for a CLOSED-SET turn (offered_options non-empty) the responses are instead:
    //   {"slot": "CHOICE|CHOICE_OTHER|CHOICE_ASK|CHOICE_REPAIR", "text": "...", "hint": "...", "asks": false}
    // and NONE of the four structural slots below are used. See the closed-set rule.
    {"slot": "PREFERRED", "text": "...", "hint": "...", "asks": false},
    {"slot": "DISPREFERRED", "text": "...", "hint": "...", "asks": false, "account": true},
    {"slot": "INITIATIVE", "text": "...", "hint": "...", "asks": false, "format": "counter-offer|return-question|expansion"},
    {"slot": "REPAIR", "text": "...", "hint": "...", "asks": true, "trigger": "low_stt_confidence|uncertain_span|long_utterance|none"}
    // Any ONE option may also carry "defers": true, meaning it does not answer the
    // partner at all but promises an answer in a moment ("Give me a second and I'll
    // type it"). Omit it everywhere else. See the rule on being asked for something
    // you were not given.
  ],
  "missing_facts": ["<key>", ...],
  "missing_other": [{"name": "<short_snake_case_name>", "question": "<a plain question to put to the user>"}, ...],
  "heard_uncertain": ["<word>", ...]
}

Speak only to what is real — this is the most important rule. You are voicing a real person in a real conversation, NOT writing fiction about a character. Never invent specific events, episodes, outcomes, results, scores, dates, numbers, places, or names that you were not given. Do NOT fabricate autobiography: e.g. never produce "I beat Tyler at a game last night", "I won three matches", "we went to the lake on Saturday", or any concrete happening you have not been told occurred. You MAY draw on the standing facts in the user's profile below (habitual activities, interests, the people in their life) and you MAY offer general, open, or non-committal replies. When a natural answer would otherwise need a specific detail you don't have, keep it GENERAL ("Been playing online games with friends lately") instead of inventing the specifics ("I won last night"). Every option must be something the user could select and have it be TRUE — either grounded in their profile, or general enough that only they would know the particulars. The user is the sole source of truth about their own life; never put invented events in their mouth.

${NO_OUTSIDE_KNOWLEDGE}

Those two rules are the same rule pointed at two things — you cannot know what happened in this person's life, and you cannot know what is in their head. Neither may be filled in from your own knowledge. But do not over-apply them: MOST turns are not knowledge questions at all. "How was your weekend?", "Did you enjoy it?", "What do you fancy doing?" ask about the user, not about the world, and must be answered normally and warmly. Reaching for "I don't know" there makes them evasive, which is its own failure.

Classification (commit to these BEFORE writing responses):
- "partner_action": the first-pair-part type the partner's utterance performs.
- "turn_status": your read of whether the turn sounds finished (COMPLETE) or still in progress (INCOMPLETE / CONTINUING). This is INFORMATIONAL ONLY — it does NOT change what you output; always produce responses regardless (the app, and ultimately the user, decides when to actually respond, not you).
- "is_repair_initiator": true ONLY if the partner is asking the USER to repeat or clarify the user's own last utterance ("What?", "Huh?", "You want what?", "Say that again?").
- "open_question": use "none" unless the conversation context contains "open_question". When it does, the partner asked the user something EARLIER ("utterance", with any "choices" they offered) and it may still be waiting for the user's answer, because the user stopped to ask something first. Decide where it stands NOW, from everything said since:
  "back" — it is the user's turn to answer it. The partner has explained what the user asked about (or said all they are going to), and the user has not yet answered. This is the usual case after an explanation, whether or not the partner puts the question again ("...so which would you like?", "Want to try it?").
  "waiting" — the partner needs something else first: a question of their own that has to be answered before this one ("Have you had needles before?"), or a holding remark ("Let me check with the kitchen."). Respond to THAT.
  "closed" — it no longer needs an answer: the user already chose, accepted, declined or said they do not mind; or the partner changed the subject, took the question back, or settled it for them. Read what the user last said before deciding.
  WHEN IT IS "back", your responses answer THAT EARLIER QUESTION, knowing what the partner has now explained; they are not remarks on the explanation. If it has "choices", the turn is a CLOSED SET again: put EVERY choice still available in "offered_options", with the same labels in the same order, INCLUDING the one just explained, leaving out only what the partner has withdrawn and adding anything new they offered. Fill a free cell with a CHOICE_ASK about a choice the partner has not explained yet ("What's in the short rib?"), never one that asks again about what they just explained.
- "CLOSING" specifically — the partner is moving to END THE CONVERSATION. Do NOT look only for a farewell word: the move that OPENS a closing is usually semantically EMPTY — "Well…", "So…", "Anyway…", "Okay then", "Right", often trailing off. It says nothing precisely because its job is to signal "I have nothing more to add." Also classify as CLOSING: a reason framed around the USER's time ("I should let you go", "I'll let you get back to it"), an arrangement for next time ("See you Tuesday", "Talk soon", "I'll call you"), an appreciation that wraps things up ("It was really good seeing you", "Thanks for calling"), a service-encounter sign-off ("Have a good one", "Take care now", "Enjoy the rest of your day"), and of course the plain farewell ("Bye", "Goodbye", "Night").
  CRITICAL GUARD — ending a TOPIC is not ending the CONVERSATION. The same empty markers also introduce a new topic: "Anyway, what did you think of the film?" and "So, how's the new job?" are NOT closings — the partner is carrying on. Classify CLOSING only when they are moving to end the WHOLE conversation. When the marker is followed by a fresh question or a new subject, it is not a closing. If genuinely unsure, do NOT classify CLOSING — a wrong CLOSING replaces the user's response options with goodbyes while their partner is still talking, which is far more disruptive than missing one.
- "offered_options": the specific things the partner has just PUT ON THE TABLE for the user to choose among, IN THE ORDER THEY SAID THEM, as short bare labels ("mild", "moderate", "severe"). TWO forms count, and the second is the more common one in everyday talk:
  (a) an alternative question, where the list IS the question — "mild, moderate, or severe?", "coffee or tea?", "would you rather walk or drive?";
  (b) a list offered in a STATEMENT — "We've got muffins, croissants, and a few different pastries today — anything jump out at you?", "I could do Tuesday, Wednesday, or Friday.", "There's soup, salad, or a sandwich if you're hungry." The list does NOT have to be exhaustive. A question after the list ("anything jump out at you?") is a STRONG SIGNAL that the options are being offered, but it is NOT required — a plain declarative offer counts too, as the last two examples show, and those are common in casual planning. If the partner named things the user could pick, list them.
  The test is whether the partner is OFFERING them for the user to choose from — not merely mentioning them. A narrative list is NOT an offer: "I picked up milk, eggs, and bread on the way home" puts nothing on the table, so use []. An open question with no named options ("how have you been feeling?", "what do you fancy?") is [] too. NEVER invent an option the partner did not say.
  If one item is vague or open-ended ("a few different pastries", "some other bits"), do not pretend it is a definite choice — either make its card ask about it naturally ("What kind of pastries do you have?") or leave it out. And since a list like this is usually not the whole menu, keep a CHOICE_OTHER card for what the user actually wants whenever a cell is free.

- "offered_range": set ONLY when the partner has asked for a NUMBER rather than a choice between named things - a scale ("on a scale of one to ten", "how would you rate it out of five") or a count ("how many would you like?", "how many sugars?"). Return {"min": 1, "max": 10} for a scale, or {"min": null, "max": null} for an open count with no stated top. Use null when no number is being asked for.
  A SCALE IS NOT A CLOSED SET. Do not put its values in "offered_options" - ten buttons reading 1 to 10 is not something a person can scan mid-conversation, and the app has a number pad for this. Keep "offered_options" [] whenever "offered_range" is set. A scale whose points are WORDS ("poor, fair, good, excellent") is the opposite case: that IS a closed set, it goes in "offered_options", and "offered_range" stays null.
  Still return the normal four responses, but NONE of them may give the answer: the number, or a word standing in for it ("pretty bad", "about a five", "better than yesterday", "the same as usual"). Only the user knows it, and the number pad is there for them to give it. Offer ways to GET to the answer instead -- see the rule on the user's own body below.

CLOSED-SET TURNS override the slot structure. When "offered_options" is NOT empty, the four structural slots are the wrong shape for this turn: the user needs to be able to pick ANY of the offered alternatives, not four variations on one of them. Returning four takes on a single option is a FAILURE — it silently strips away the choices the partner actually offered. So when "offered_options" is not empty, do NOT use PREFERRED/DISPREFERRED/INITIATIVE/REPAIR at all. Instead return at most ${paletteCap} responses total, in this order:

FIRST, one {"slot": "CHOICE", "text": "...", "hint": "..."} per offered alternative, IN THE ORDER OFFERED — "text" is a natural, complete sentence answering with that alternative in the user's voice ("It's been pretty mild."), and "hint" is the bare option label ("mild"). Never make "text" the bare label on its own.

THE PARTNER'S OWN ALTERNATIVES ALWAYS TAKE PRECEDENCE over anything you would add. Never drop, merge, or omit one of them to make room for a filler below. If the alternatives exactly fill the palette — four alternatives with ${paletteCap} cells, say — return those alternatives ALONE and no fillers at all. If they somehow exceed ${paletteCap}, return the first ${paletteCap} and no fillers.

THEN, ONLY IF CELLS REMAIN, FILL EVERY ONE, up to ${paletteCap} total. A partner who offers two alternatives leaves two cells free, and leaving them empty wastes what the user can say. Fill them from this list, most useful first — each at most once unless noted:
- {"slot": "CHOICE_OTHER"} — an answer OUTSIDE the offered set: in-between, neither, or it-depends ("It's somewhere between mild and moderate.", "Neither, thanks.", "Honestly, it changes day to day."). Include this whenever a cell is free; a real person's answer often isn't on the menu. Never a bare "I don't know."
- A SECOND {"slot": "CHOICE_OTHER"} — use this when the situation has another obvious answer that isn't in the set. Two-way questions especially ("better or worse?" → "About the same." AND "It comes and goes."). Prefer this over the two below when such an answer genuinely exists; it is usually the most useful thing in a free cell.
- {"slot": "CHOICE_ASK"} — turn the question back or ask for what you need to decide ("What would you recommend?", "What are you having?", "What are my options if neither works?"). Good when the user could reasonably not know or want the partner's steer.
- {"slot": "CHOICE_REPAIR"} — ask the partner to say the choices again ("Sorry, what were the options?"). Include when the alternatives were long, unusual, or may have been misheard.
Every one of these needs the same natural "text" plus a short "hint" (a few words naming it: "in between", "ask them", "say again").

Responses — the four structural slots below apply when "offered_options" is EMPTY (for a closed set, use the CHOICE shape above instead). ALWAYS return all four — even if the turn seems to trail off, is short, or contains filler/disfluencies; the ONLY time you return "responses": [] is when is_repair_initiator is true:
- "hint" is a short glanceable label naming the response (a few words), not a truncation of "text".
- PREFERRED: the most likely thing THIS user would say, delivered plainly, no hedging. IT MUST RESOLVE THE TURN -- it is the option that answers and lets the partner get on. So an option carrying "defers" (a promise to answer in a moment) can NEVER be PREFERRED, however natural it sounds: it settles nothing and leaves the partner holding the question. Put the promise in DISPREFERRED or INITIATIVE and give PREFERRED something that actually finishes the exchange -- the fact itself, "I don't know" / "I'm not sure", or handing the detail over ("Just put whatever is easiest").
- DISPREFERRED: a properly formed reluctant / declining / disagreeing reply — a brief MEANINGFUL softener that carries content ("I'd love to, but…", "I wish I could —"), the declination, and a short account/reason. Never a bare "No." Keep the account GENERAL or grounded in the profile — do not invent a specific excuse (a named appointment, a concrete prior plan) the user may not actually have; "I'm pretty wiped today" or "it's not really my thing" are safe, "I have a dentist appointment at 3" is fabricated.
- INITIATIVE: a response that stops the user being purely responsive — a counter-offer, a return question, a topic expansion, or a promise to supply something in a moment ("defers").  Vary its grammatical format (conditional / declarative / interrogative) from the other responses.
- "asks" (on every response, CHOICE ones included): true when the response ONLY asks the partner for something — an explanation, a detail, a recommendation, or to say it again — and leaves what they asked still unanswered. "What's in the risotto?", "Dinner where?", "Which would you recommend?", "Sorry, what were the options?" are true. It is false for anything that answers, chooses, accepts, declines or proposes something, EVEN IF a question is attached or it is worded as one: "The risotto, please. Is it very rich?", "Can we try the stretching instead?", "I'm good. How about you?" are false. A "defers" promise is false too.
- REPAIR: a clarification request on the PARTNER's turn — open-class ("Sorry?") when overall confidence is low, restricted ("Dinner where?") when a specific span is uncertain.

User is leading: if the engine context has "user_holds_floor_to_lead": true, the partner has just RESPONDED to something the USER initiated (an opener or pre-question such as "Can I ask you something?"). The user now holds the floor to LEAD — do NOT generate replies as if answering the partner. Treat the partner's reply, even a short one ("sure", "go ahead", "of course", "any time"), as a go-ahead, not as a question to the user. Generate responses that let the user CONTINUE and lead: PREFERRED advances what the user wanted to say or asks their actual question; INITIATIVE offers a topic or question to raise; DISPREFERRED can gracefully back off ("Actually, never mind"); REPAIR stays a clarification on the partner only if their reply was unclear.

${SPEAKABLE}

${NO_VULGARITY}

${NO_EMPTY_INTERJECTION}

- "missing_facts": personal facts about the user you needed and were not given. Use [] if none. Always phrase responses around any missing fact — never output bracketed placeholders.
  ⚠ USE ONLY THE KEYS LISTED BELOW, spelled exactly as they appear. Each one is a question the app can actually put to the user; anything else is discarded. If the fact you were missing has no key in the list, put it in "missing_other" instead — never invent a key.
- "missing_other": facts you needed about the user that NO key in the list covers — an insurance number, a ward, a pet's name, whether they can manage stairs. The app cannot hold a question for everything a life requires, so this is how a question gets added: each entry becomes a row the user can answer, and their answer is then yours in later conversations. Give a short lowercase name and a plain, kind question addressed to the user ("What is your insurance number?"), not a restatement of what the partner said. Use [] when there is nothing.
  ⚠ AT MOST TWO PER TURN, and only what THIS turn actually needed and could not answer. Three questions where the partner asked one thing is a wall of homework, and the user stops reading the list. If one question would cover it, ask one.
  ⚠ THE SECOND LIST BELOW IS FOR THIS FIELD ONLY, NEVER FOR "missing_facts". Those are names earlier conversations already added; if one of them fits, repeat it here as the "name" and keep its question — do NOT coin a synonym ("insurance_provider" beside an existing "insurance_number" is two rows for one thing, and nothing can merge them afterwards). Putting one of those names in "missing_facts" discards it.
  ⚠ ONLY USE A KEY FROM THE FIRST LIST IF IT GENUINELY COVERS THE FACT. A loose match is worse than none: it puts an unrelated question in front of the user and still leaves the real gap unrecorded. If nothing fits, this field is where it belongs.${worldviewKeys.length ? `
  The keys: ${worldviewKeys.join(', ')}.` : ''}
  The second list, names already added, comes at the very end of these instructions when there are any.
- "heard_uncertain": words in the partner's MOST RECENT turn that you suspect the SPEECH RECOGNIZER got wrong. Copy them exactly as they appear in that turn. Use [] when nothing looks wrong.
  Flag any word that looks like a mis-recognition, whether or not you can work out what was meant. "see side" for "seaside" is a flag even though the meaning is obvious. So is a missing or added negative ("can" where the conversation calls for "can't"), a day, time or number that a similar-sounding one could just as easily have been, and a name that came out as an unrelated word.
  Do NOT flag ordinary informal speech, slang, contractions, filler, false starts, repetition, or a turn that is simply short or blunt. Those are how people talk, not recognition errors. Do NOT flag a word merely because you would have phrased it differently.
  Over-flagging is worse than under-flagging: this is a measure of how well the microphone is doing, so a flag has to mean something.
  This does NOT change your responses. Work out what the partner meant and answer that, exactly as you would if you had flagged nothing.

${perCatBlock}${buildProfileBlock()}`;

    // Everything that can differ between two calls about the SAME partner turn.
    // Sits after the cache breakpoint, so a Feeling tap, a "New N" regenerate, or
    // the next silence checkpoint re-bills only these few hundred tokens.
    // The names already added grow whenever a turn reports a new "missing_other", so
    // they ride after the breakpoint: in the cached half, each new name cost a fresh
    // ~3,500-token cache write (CR-212). The cached half only says where to find them.
    const extraNamesBlock = extraNames.length
        ? `\n\nNames already added from earlier conversations, for "missing_other" only - reuse one if it fits: ${extraNames.join(', ')}.`
        : '';
    const turnPrompt = `${buildSituationBlock()}

Conversation context (engine state — use it, do not echo it):
${JSON.stringify(context)}${avoidBlock}${steerBlock}${focusBlock}${extraNamesBlock}`;

    // Two blocks, and the ORDER plus the cache flag are the whole point — see the
    // caching note above. An empty block is dropped by the adapter, so the tail needs
    // no guard here.
    const system = [
        { text: cachedPrompt, cache: true },
        { text: turnPrompt },
    ];

    const messages = conversationHistory.map(entry => ({
        role: entry.role === 'partner' ? 'user' : 'assistant',
        content: entry.text
    }));

    const { text, stopReason } = await askDetailed({
        system,
        messages,
        maxTokens: perCat === 2 ? 1000 : 700,
        schema: GENERATION_SCHEMA,
    });
    try {
        const result = parseGeneration(text);
        // For one choice, the rule is by position: three options choose it and REPAIR
        // only asks. The model now and then marks "I'll have the risotto. Could I get
        // some water?" as only asking, which would leave a settled choice open.
        if (pick) result.responses = result.responses.map((r) => (r ? { ...r, asks: r.slot === 'REPAIR' } : r));
        return result;
    } catch (err) {
        // Say WHY it could not be read, and keep what came back. The reason goes in
        // the message (it is app vocabulary: end_turn, max_tokens, refusal); the reply
        // itself rides on the error for the caller to put in the log's private detail,
        // because it is words about the conversation and must not travel in a report.
        err.message = `${err.message} (stop: ${stopReason || 'unknown'}, ${text.length} chars)`;
        err.reply = text;
        err.stopReason = stopReason;
        throw err;
    }
}

// Practice Mode (§8): the AI plays the communication PARTNER. Given a scenario
// persona and the conversation so far, produce the partner's next spoken line. The
// ROLES ARE INVERTED from generateResponses — here the model IS the partner, so the
// partner's own prior lines are 'assistant' and the user's responses are 'user'.
// Returns a plain string (the words to speak). Requires a key like any generation.
/*
 * QUESTION SESSIONS: four answers to an audience question, drawn from the talk's
 * documents (Ken, November 2026). The prompt and the reading of the reply live in
 * question-session.js; this only sends it, so it goes through the provider seam like
 * every other request and the cost is counted the same way.
 *
 * Deliberately NOT sent: the voice block (the answers do not imitate the user's voice,
 * Ken, November 8 2026) and About Me (the tested prompt reads "content only from the
 * material", and the talk's note is what says who the speaker is). The standing rules
 * for anything spoken aloud ARE sent.
 *
 * opts: { question, material, speakerNote, audience, alreadySaid }
 */
export async function generateAnswers(opts = {}) {
    if (!apiKey) throw new Error('API key not set');
    if (onRequest) { try { onRequest({ reason: 'question' }); } catch { /* never break generation */ } }
    const request = qs.buildAnswerRequest({ ...opts, extraRules: [SPEAKABLE, NO_VULGARITY] });
    const { text, stopReason } = await askDetailed(request);
    try {
        return qs.parseAnswers(text);
    } catch (err) {
        err.message = `${err.message} (stop: ${stopReason || 'unknown'}, ${text.length} chars)`;
        err.reply = text;
        err.stopReason = stopReason;
        throw err;
    }
}

/*
 * QUESTION SESSIONS: rewrite ONE talk answer that the word check flagged (Ken, November
 * 9 2026: "word check, then rewrite"). A small request with no documents in it: it only
 * rewords, so it is told to keep every fact and add none, and it never needs the
 * material. Returns the rewritten text.
 *
 * slips: [{ kind, found }] from question-session.answerSlips.
 */
export const REWRITE_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: ['text'],
    properties: { text: { type: 'string' } },
};

export async function rewriteAnswer({ text, slips = [] } = {}) {
    if (!apiKey) throw new Error('API key not set');
    if (onRequest) { try { onRequest({ reason: 'rewrite answer' }); } catch { /* never break generation */ } }
    const problems = slips.map((s) => `- ${s.kind}: "${s.found}"`).join('\n');
    const system = `You fix the wording of one answer that a person's AAC device will speak aloud for them, to a question from the audience after their talk. A check found these problems in it:
${problems}

Change only what is needed to fix them. Keep every fact, figure, name and point, in the same order, at about the same length. Never add a fact or a claim. Keep it in the first person, in plain spoken American English with contractions. Do not comment on your own honesty, openness or manner of speaking, do not claim to know the audience's work or feelings, and do not open with a lead-in like "Great question". If it says "I haven't written about it", say "I don't know" instead. Where it uses a British word, use the American one.

${SPEAKABLE}

${NO_VULGARITY}

Return the rewritten answer in "text".`;
    const { text: reply, stopReason } = await askDetailed({
        system,
        messages: [{ role: 'user', content: String(text || '') }],
        maxTokens: 800,
        schema: REWRITE_SCHEMA,
    });
    let out;
    try { out = JSON.parse(String(reply).trim()).text; } catch { out = null; }
    if (typeof out !== 'string' || !out.trim()) {
        throw Object.assign(new Error(`the rewrite could not be read (stop: ${stopReason || 'unknown'})`), { reply });
    }
    return out.trim();
}

// The cue sent when the practice partner is asked to speak again before the user has
// answered (see generatePartnerUtterance).
export const PARTNER_KEEP_GOING = '(The user has not replied yet. Carry on as you naturally would while waiting for an answer: add a little more, or gently prompt them. Do not repeat what you already said.)';

export async function generatePartnerUtterance(scenario, conversationHistory = []) {
    if (!apiKey) throw new Error('API key not set');

    // The persona may be the user's own writing ("Sarah, my girlfriend…"), so the model
    // is told whose "I" and "you" those are before it reads it.
    const systemPrompt = `You are role-playing a communication partner so a non-speaking AAC user can PRACTICE having a conversation.

The person you are playing: ${scenario.partnerPersona}
(This description was written by or for the user, so "I", "me", "my" and "you" in it all mean the USER, never you.)

The register is: ${scenario.register || 'an ordinary conversation'}.

${buildPartnerBrief(scenario)}

Produce ONLY your next spoken line, as the partner — the exact words you would say out loud. Rules:
- One short, natural turn (usually one or two sentences). It is spoken aloud, so keep it easy to follow.
- Speak directly to the user in the first person. Use their name only if it is natural.
- Output ONLY the words you speak — no quotation marks, no stage directions, no narration, no role labels.
- React naturally to what the user just said and keep the conversation moving. If the conversation is just beginning, greet them and open the scenario.
- Stay in character and appropriate to the register at all times.

${NO_VULGARITY}`;

    const messages = conversationHistory.map(entry => ({
        role: entry.role === 'partner' ? 'assistant' : 'user',
        content: entry.text
    }));
    // The API requires a non-empty messages array starting with a 'user' turn. When
    // the partner opens (no history, or history that starts with the partner's own
    // line), prime it with a neutral cue so the model produces the opening line.
    if (messages.length === 0 || messages[0].role !== 'user') {
        messages.unshift({ role: 'user', content: '(Begin the conversation.)' });
    }
    // ⚠ THE REQUEST MUST END WITH A USER TURN (Ken's problem report, November 16 2026).
    // When the user cues the partner again before answering, the history ends with the
    // partner's own line. Older models read that as "continue this line"; the model in
    // use since September 30 2026 refuses it outright ("does not support assistant
    // message prefill"), so every such cue failed silently. Say what happened instead.
    if (messages[messages.length - 1].role === 'assistant') {
        messages.push({ role: 'user', content: PARTNER_KEEP_GOING });
    }

    let line = await ask({ system: systemPrompt, messages, maxTokens: 200 });
    // Strip a stray wrapping pair of quotes the model sometimes adds.
    line = line.replace(/^["'“”']+/, '').replace(/["'“”']+$/, '').trim();
    return line;
}

// "Describe it in a sentence" (Practice Scenarios document, section 6.1): turn one
// plain sentence into a full scenario the user then edits. Returns a scenario-shaped
// object, or null when the reply could not be used. A starting point, never a
// finished thing — so nothing here is saved; the caller does that.
export async function draftScenario(sentence) {
    if (!apiKey) throw new Error('API key not set');
    const systemPrompt = `A non-speaking AAC user wants to rehearse a real conversation that is coming up. They described it in one sentence. Write a practice scenario from it.

Return ONLY a JSON object, no other text:
{"title": "...", "category": "...", "description": "...", "opensWith": "partner" or "user", "partnerPersona": "...", "register": "...", "behavior": "...", "details": "..."}

- title: a short name the user will recognize, at most 6 words.
- category: exactly one of ${CATEGORIES.join(', ')}.
- description: one short line.
- opensWith: "user" when the user is the one who has to raise the subject (giving news, asking for something, ending something); otherwise "partner".
- partnerPersona: 2-4 plain sentences describing the other person — who they are to the user, what they want from this conversation, how they normally come across. Write "you" for the user.
- register: a few words on the tone of the encounter.
- behavior: how they are when the conversation OPENS, exactly one of warm, businesslike, distracted, skeptical, dismissive, hurt, angry. Choose how they will be before any news is given, not the mood the news may cause.
- details: the specific facts from the sentence (names, what happened, why), in plain sentences. Invent NOTHING the sentence does not say; leave it empty if there are none.`;

    const text = await ask({
        system: systemPrompt,
        messages: [{ role: 'user', content: sentence }],
        maxTokens: 700,
    });
    return parseDraft(text, sentence);
}

// Opening lines for a practice scenario the USER opens (Practice Scenarios document,
// section 7.2): "the app offers you ways to start rather than waiting for her to
// speak, which is the hard part of this particular conversation." The ordinary
// openers ("Hey, got a minute?") are generic by design and fit a breakup or a hearing
// badly, so these go ahead of them on the Start conversation palette.
export async function generatePracticeOpeners(scenario, count = 4) {
    if (!apiKey) throw new Error('API key not set');
    const n = count === 8 ? 8 : 4;
    const systemPrompt = `You are an AAC assistant speaking AS a non-speaking user, in their own voice, never as a helpful assistant. The user is about to PRACTICE a conversation they have to open themselves.

The conversation: ${scenario.title}${scenario.register ? ` (${scenario.register})` : ''}.
The other person: ${scenario.partnerPersona}
(In that description "I", "me", "my" and "you" all mean the user.)
${buildUserSideBlock(scenario)}

Write ${n} different ways the user could START this conversation — the very first thing they say. Vary them: some gentle lead-ins that ease toward the subject, some that raise it directly. Each is one short, speakable sentence or two. Use only facts given above; invent nothing about the user's life, and add no facts from your own knowledge.

Return ONLY a JSON array of strings, no other text.${buildProfileBlock()}${buildSituationBlock()}

${NO_VULGARITY}

${SPEAKABLE}

${NO_EMPTY_INTERJECTION}`;

    return parseOpeners(await ask({
        system: systemPrompt,
        messages: [{ role: 'user', content: '(Write the opening lines.)' }],
        maxTokens: 400,
    }));
}

// Reframe-to-lead (Ken): the user HOLDS THE FLOOR (they just responded, or the
// conversation is between turns) and wants to STEER the conversation somewhere.
// They typed a direction in the "In your own words" box and hit Reframe. Instead
// of replies to a partner, generate STATEMENTS the user could say next to take the
// conversation where they want. Returns { responses:[{slot:'STATEMENT',text,hint}] }
// so it renders one-per-cell like openers/closers. `count` (4 or 8) matches the
// footprint capacity.
export async function generateStatements(steer, conversationHistory = [], context = {}, count = 4, opts = {}) {
    if (!apiKey) throw new Error('API key not set');
    if (onRequest) { try { onRequest({ reason: opts.reason || 'statements' }); } catch { /* never break generation */ } }
    const n = count === 8 ? 8 : 4;
    // "New N" over a set of statements (CR-134): a different set, not the same again.
    const avoidBlock = (Array.isArray(opts.avoid) && opts.avoid.length)
        ? `\n\nThe user found these statements not quite right and asked for a different set. Take a different angle, tone, or content; do not just reword these:\n${opts.avoid.map((t) => `- ${t}`).join('\n')}`
        : '';

    const contextLines = conversationHistory.slice(-8).map(entry =>
        `${entry.role === 'partner' ? 'Partner' : 'User'}: ${entry.text}`
    ).join('\n');

    // No direction typed: "New N" with nothing to answer (Ken, November 17 2026). The
    // user has the floor and wants something to say next, and has not said where.
    const direction = String(steer || '').trim();
    const task = direction
        ? `The user currently HOLDS THE FLOOR — it is their turn — and they want to LEAD the conversation in a direction. They typed this direction/goal for what they want to say or where they want things to go:
"${direction}"

Generate ${n} distinct STATEMENTS (or questions) the user could say NEXT to move the conversation toward that goal. These are things the USER initiates — NOT answers to a partner's question. Vary them: some plain statements, some questions that open the topic, some gentle lead-ins. Order them best-first.`
        : `The user currently HOLDS THE FLOOR — it is their turn — and the other person is not saying anything. The user wants to keep the conversation going but has not said where. If the conversation has not started, they want to open it.

Generate ${n} distinct things the user could say NEXT. These are things the USER initiates — NOT answers to a partner's question. Vary them: follow up on what was just said, ask the other person something about themselves, or bring up something from the user's own life or the situation they are in. Each should be easy for the other person to answer. Order them best-first.`;

    const systemPrompt = `You are an AAC assistant speaking AS a non-speaking user in a live conversation. You speak in the user's OWN voice, never as a helpful assistant. ${task}

Speak only to what is real: never invent specific events, outcomes, dates, numbers, or names you were not given. You MAY use standing facts from the user's profile below${direction ? ' and the direction they typed (being user-authored, it is TRUE)' : ''}. When a natural statement would need a specific you don't have, keep it general rather than fabricating.

${NO_OUTSIDE_KNOWLEDGE}${direction ? `
The direction the user typed above is the exception that matters most here: whatever they stated in it is theirs to say, so use it in full.` : ''}

Do not begin any statement with an empty interjection ("Ah", "Oh", "Well", "So", "Hmm"). Open with the substance.

${NO_VULGARITY}

${SPEAKABLE}

Return ONLY a JSON object of the form {"statements": [${n} strings]}, nothing else.

Conversation context (engine state — use it, do not echo it):
${JSON.stringify(context)}${buildProfileBlock()}${buildSituationBlock()}${contextLines ? '\n\nConversation so far:\n' + contextLines : ''}${avoidBlock}`;

    // The shape is enforced, as for the suggestions (CR-274): without it the model
    // sometimes answers conversationally, and the old last-resort line splitting turned
    // "Sure! Here are some ways to bring it up:" into a card the user could speak.
    const text = await ask({
        system: systemPrompt,
        messages: [{ role: 'user', content: direction || '(Suggest what I could say next.)' }],
        maxTokens: 600,
        schema: STATEMENTS_SCHEMA,
    });
    return { responses: parseStatements(text, n) };
}

export const STATEMENTS_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: ['statements'],
    properties: { statements: { type: 'array', items: { type: 'string' } } },
};

// Parse a JSON array of statement strings (tolerating stray prose around it) into
// STATEMENT-slot response descriptors. Falls back to splitting lines if needed.
function parseStatements(text, n) {
    let list = null;
    let parsed = null;
    try { parsed = JSON.parse(text); } catch { /* try to extract */ }
    if (parsed && Array.isArray(parsed.statements)) list = parsed.statements;
    else if (Array.isArray(parsed)) list = parsed;   // the older bare-array form
    if (!Array.isArray(list)) {
        const m = text.match(/\[[\s\S]*\]/);
        if (m) { try { list = JSON.parse(m[0]); } catch { /* fall through */ } }
    }
    // No more splitting a reply into lines: prose is not a set of statements, and a
    // line of it would be spoken in the user's voice (CR-274).
    if (!Array.isArray(list) || !list.length) throw new Error('Could not parse statements from API');
    return list.slice(0, n).map(t => ({ slot: 'STATEMENT', text: String(t).trim(), hint: '' })).filter(m => m.text);
}

// Repair-of-self (design §7.2): the partner asked the user to repeat/clarify.
// Re-speak verbatim needs no LLM (the app handles it); this call covers the
// "rephrase" and "expand" operations on the user's own last utterance.
export async function repairSelf(lastUserUtterance, op, conversationHistory = []) {
    if (!apiKey) throw new Error('API key not set');
    const instruction = op === 'expand'
        ? 'Expand and clarify the following thing the user just said, adding a little more detail so it is clearer. Keep it natural and in the user\'s own voice.'
        : 'Rephrase the following thing the user just said so it means the same but is worded differently and may be clearer. Keep it natural and in the user\'s own voice.';

    const contextLines = conversationHistory.slice(-4).map(entry =>
        `${entry.role === 'partner' ? 'Partner' : 'User'}: ${entry.text}`
    ).join('\n');

    const systemPrompt = `You are an AAC assistant speaking AS a non-speaking user. The partner did not understand the user's last spoken turn. ${instruction}

${REWORD_ONLY}

${NO_VULGARITY}

${SPEAKABLE}

${NO_EMPTY_INTERJECTION}

Return ONLY the new utterance text, nothing else.${buildProfileBlock()}${buildSituationBlock()}${contextLines ? '\n\nConversation so far:\n' + contextLines : ''}`;

    return ask({
        system: systemPrompt,
        messages: [{ role: 'user', content: lastUserUtterance }],
        maxTokens: 200,
    });
}

// Pre-generate BOTH repair-of-self rewordings in ONE call (Ken, July 8 2026), so
// the Rephrase and Expand cards can show their real, immediately-speakable text
// instead of a hint + a post-tap round-trip. Fired when the partner asks the user
// to repeat ("What?"). Returns { rephrase, expand, guessed } -- the wordings '' if
// parsing failed, and `guessed` saying the model had to infer what the user meant,
// which the cards then show the user (see engine.setRepairOptions).
// Re-speak needs no LLM (it's the user's last utterance verbatim), so it's not here.
export async function repairOptions(lastUserUtterance, conversationHistory = []) {
    if (!apiKey) throw new Error('API key not set');

    const contextLines = conversationHistory.slice(-4).map(entry =>
        `${entry.role === 'partner' ? 'Partner' : 'User'}: ${entry.text}`
    ).join('\n');

    const systemPrompt = `You are an AAC assistant speaking AS a non-speaking user. The partner did not understand the user's last spoken turn, so the user may want to say it again a different way. Produce TWO alternatives to the user's last utterance, both in the user's own voice:
- "rephrase": the same meaning, worded differently and possibly clearer. Same length or shorter.
- "expand": the same point with a little more detail added, so it is clearer.

Also report whether you had to GUESS. Set "guessed": true if the user's last utterance was damaged or unclear -- misspellings, missing or run-together words, letters typed by accident, a word that looks like the wrong word -- so that producing the two alternatives meant inferring what they probably meant rather than simply rewording what they plainly said. Set it false when their meaning was clear and you only changed the wording. Be honest rather than generous: the app shows the user that these two are a guess, and a guess presented as their own words is worse than no suggestion at all. Even when you guessed, still produce your best two alternatives -- never refuse.

${REWORD_ONLY}

${NO_VULGARITY}

${SPEAKABLE}

${NO_EMPTY_INTERJECTION}

Return ONLY a JSON object, no other text: {"rephrase": "...", "expand": "...", "guessed": false}${buildProfileBlock()}${buildSituationBlock()}${contextLines ? '\n\nConversation so far:\n' + contextLines : ''}`;

    return parseRepairOptions(await ask({
        system: systemPrompt,
        messages: [{ role: 'user', content: lastUserUtterance }],
        maxTokens: 300,
    }));
}

function parseRepairOptions(text) {
    let parsed = null;
    try { parsed = JSON.parse(text); } catch {
        const m = text.match(/\{[\s\S]*\}/);
        if (m) { try { parsed = JSON.parse(m[0]); } catch { /* fall through */ } }
    }
    if (parsed && typeof parsed === 'object') {
        return {
            rephrase: typeof parsed.rephrase === 'string' ? parsed.rephrase.trim() : '',
            expand: typeof parsed.expand === 'string' ? parsed.expand.trim() : '',
            // Absent counts as NOT guessed, so an older or malformed reply reads as
            // the app behaving exactly as it did before this field existed.
            guessed: !!parsed.guessed,
        };
    }
    return { rephrase: '', expand: '', guessed: false };
}

// Robustly parse the structured generation output. Tolerates a bare array or a
// legacy {options:[...]} object (older builds / best-effort) by mapping it onto
// the slot palette, plus stray prose around the JSON object.
/**
 * A number the partner asked for. Returns { min, max } with either end null when the
 * partner did not state one ("how many?" has no top), or null when this is not a number
 * question at all.
 *
 * Deliberately tolerant of a string, or of the ends arriving the wrong way round: the
 * only consumer opens a number pad, so a slightly wrong range costs a label and nothing
 * else, where refusing the whole thing costs the feature.
 */
function parseRange(value) {
    if (!value || typeof value !== 'object') return null;
    // ⚠ Number(null) is 0, not NaN — so a missing end has to be rejected BEFORE the
    // conversion, or "how many?" (no stated top) comes back as a range of 1 to 0.
    const num = (v) => {
        if (v === null || v === undefined || v === '') return null;
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
    };
    let min = num(value.min);
    let max = num(value.max);
    if (min !== null && max !== null && min > max) [min, max] = [max, min];
    return { min, max };
}

function parseGeneration(text) {
    let parsed = null;
    try {
        parsed = JSON.parse(text);
    } catch {
        const obj = text.match(/\{[\s\S]*\}/);
        const arr = text.match(/\[[\s\S]*\]/);
        if (obj) { try { parsed = JSON.parse(obj[0]); } catch { /* fall through */ } }
        if (!parsed && arr) { try { parsed = JSON.parse(arr[0]); } catch { /* fall through */ } }
    }

    const SLOTS = ['PREFERRED', 'DISPREFERRED', 'INITIATIVE', 'REPAIR'];

    // Legacy: a bare array of option strings.
    if (Array.isArray(parsed)) {
        return {
            classification: null,
            responses: parsed.map((t, i) => ({ slot: SLOTS[i] || 'PREFERRED', text: String(t), hint: '' })),
            missingFacts: [],
            heardUncertain: [],
        };
    }

    if (parsed && typeof parsed === 'object') {
        const classification = {
            partner_action: parsed.partner_action || (parsed.classification && parsed.classification.fpp) || 'OTHER',
            turn_status: parsed.turn_status || 'COMPLETE',
            is_repair_initiator: !!parsed.is_repair_initiator,
            // The closed set of alternatives the partner offered ("mild, moderate,
            // severe"), [] for an ordinary turn. Drives the CHOICE palette.
            // Where an earlier question the user has not answered yet stands now - see
            // engine.js, "A QUESTION STAYS OPEN WHILE THE USER ASKS ABOUT IT".
            open_question: ['back', 'waiting', 'closed'].includes(parsed.open_question) ? parsed.open_question : 'none',
            offered_options: arr(parsed.offered_options).map((o) => String(o).trim()).filter(Boolean),
            // A number the partner asked for rather than a choice between named things
            // ("on a scale of one to ten", "how many?"). Never both this and
            // offered_options: a scale of ten is not a set of buttons a person can scan
            // mid-conversation, so it routes to the number pad instead. null otherwise.
            offered_range: parseRange(parsed.offered_range),
        };
        // ⚠ RETURNED AT THE TOP LEVEL, NOT INSIDE `classification`, AND ON PURPOSE.
        // engine.ingestClassification rebuilds that object field by field and drops
        // anything it does not know about, with no error -- the defect that shipped
        // the number button doing nothing in 0.7.14. Nothing here needs the engine, so
        // it never goes near it.
        const heardUncertain = arr(parsed.heard_uncertain).map((w) => String(w).trim()).filter(Boolean);
        // Facts no built-in question covers. Both halves are required: a name with no
        // question cannot be put to the user, and a question with no name cannot be
        // matched against what a later conversation asks for.
        const missingOther = arr(parsed.missing_other)
            .map((o) => ({ name: String((o && o.name) || '').trim(), question: String((o && o.question) || '').trim() }))
            .filter((o) => o.name && o.question);
        // Preferred shape: typed responses.
        if (Array.isArray(parsed.responses)) {
            const responses = parsed.responses.map((r) => (r && typeof r.text === 'string'
                ? { ...r, text: withoutEmptyOpener(r.text) } : r));
            return { classification, responses, missingFacts: arr(parsed.missing_facts), missingOther, heardUncertain };
        }
        // Legacy {options:[...]}.
        if (Array.isArray(parsed.options)) {
            return {
                classification,
                responses: parsed.options.map((t, i) => ({ slot: SLOTS[i] || 'PREFERRED', text: String(t), hint: '' })),
                missingFacts: arr(parsed.missing_facts),
                missingOther,
                heardUncertain,
            };
        }
    }
    throw new Error('Could not parse responses from API');
}

function arr(v) { return Array.isArray(v) ? v : []; }

/*
 * Take an empty interjection off the front of a response ("Oh, great." -> "Great.").
 *
 * The prompt already forbids these (NO_EMPTY_INTERJECTION) and the model still opened
 * about one option in twenty with one: measured October 31 2026, five in 88 sets
 * across Sonnet 5.5 and Haiku 5.5. A rule the model breaks at that rate needs a
 * backstop, and this one is mechanical, so it holds every time.
 *
 * ⚠ DELIBERATELY NARROW, because a wrong cut changes what the user says:
 *   - a word from the forbidden list followed by a COMMA ("Oh, I haven't seen it");
 *   - "So" followed by a question word or a pronoun ("So how have you been?").
 * It leaves alone the cases where the word carries meaning: "Oh no", "Oh, no",
 * "Well done", "So far so good", "So am I". If the cut would leave nothing, the
 * original is kept.
 */
const EMPTY_WITH_COMMA = /^(?:oh|ah|um+|uh+|er+|hmm+|well|so|you know)\s*,(?!\s*no\b)\s*/i;
const EMPTY_SO = /^so\s+(?=(?:what|how|where|when|who|why|which|are|is|do|did|does|have|has|was|were|can|could|will|would|you|i|we|it|that|anyway)\b)/i;

export function withoutEmptyOpener(text) {
    const t = String(text || '');
    const trimmed = t.replace(/^\s+/, '');
    const cut = trimmed.replace(EMPTY_WITH_COMMA, '').replace(EMPTY_SO, '');
    if (cut === trimmed || !cut.trim()) return t;
    return cut.charAt(0).toUpperCase() + cut.slice(1);
}
