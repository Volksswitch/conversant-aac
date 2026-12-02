import { fillIn } from './fill-ins.js';
/* Conversation Engine — the CA (Conversation Analysis) core.
 *
 * Implements Conversation-Engine-Design.docx: a sequence stack (what is
 * currently "owed"), five conversational modes, and a typed, prioritized response
 * palette. This module knows CA structure ONLY — never the UI, the access
 * method, or how anything is drawn (design §2, strict one-way knowledge). It
 * ingests the LLM's combined classify+generate result, updates state, and emits
 * a palette descriptor + an inspectable snapshot. The Presentation Layer (for
 * now the degenerate diagnostic renderer) consumes the snapshot.
 *
 * Phasing (design §10, "Phase 1 refinements"): RESPONDING four-slot palette,
 * REPAIR-OF-SELF, INITIATING, PRE-CLOSING/CLOSING, the sequence stack, and the
 * persistent overrides all ship here. CONTINUING is reserved in the classifier
 * schema (design §8) but treated as INCOMPLETE for now — no continuer palette.
 */

// --- Modes (design §5) ---
export const MODE = {
    LISTENING: 'LISTENING',           // partner speaking; no TRP yet
    RESPONDING: 'RESPONDING',         // TRP detected; partner action is an FPP
    REPAIR_OF_SELF: 'REPAIR_OF_SELF', // partner repaired the USER's turn ("What?")
    INITIATING: 'INITIATING',         // user opens, or conversation idle
    PRE_CLOSING_CLOSING: 'PRE_CLOSING_CLOSING',
};

// --- Floor (who currently holds the turn). A separate dimension from `mode`:
// `mode` is what the SYSTEM is doing, `floor` is whose turn it is. LISTENING is
// the system's receptive posture, which spans both floor=PARTNER (partner
// mid-utterance) and floor=OPEN (at rest, nobody producing a turn) — so floor
// can't be read off the mode. The user can always seize the floor via the
// persistent overrides, so PARTNER is a default expectation, not an exclusive
// lock. See the mode-vs-floor note in CLAUDE.md. ---
export const FLOOR = {
    OPEN: 'open',       // at rest / between turns — floor up for grabs
    PARTNER: 'partner', // partner is producing (or owed the next) turn
    SELF: 'self',       // it is the user's turn to act
};

// --- Response slots (design §4). Ordinal position is stable across modes so the
// user gets motor automaticity (preferred always first, repair always last). ---
export const SLOT = {
    PREFERRED: 'PREFERRED',
    DISPREFERRED: 'DISPREFERRED',
    INITIATIVE: 'INITIATIVE',
    REPAIR: 'REPAIR',
    // Closed-set (alternative-question) turns: the partner offered an explicit menu
    // ("mild, moderate, or severe?"), so the meaningful axis is WHICH OPTION, not the
    // four structural moves — four takes on one alternative silently strips away the
    // choices the partner offered (Ken, July 2026). CHOICE = one offered alternative;
    // CHOICE_OTHER = the escape hatch for an answer that isn't in the set. These are
    // their own slot family so the renderer lays them out one-per-cell rather than
    // grouping by the four categories.
    CHOICE: 'CHOICE',
    // Fillers for the cells a short offered set leaves free — a two-way question
    // leaves two, and an empty cell is something the user can't say. In usefulness
    // order: an answer outside the set, a question back, ask them to repeat the
    // choices. Same family as CHOICE (never the structural slots) so the renderer
    // keeps laying the whole palette out one-per-cell.
    CHOICE_OTHER: 'CHOICE_OTHER',
    CHOICE_ASK: 'CHOICE_ASK',
    CHOICE_REPAIR: 'CHOICE_REPAIR',
    // Repair-of-self operations on the user's own last utterance (design §7.2).
    REPAIR_RESPEAK: 'REPAIR_RESPEAK',
    REPAIR_REPHRASE: 'REPAIR_REPHRASE',
    REPAIR_EXPAND: 'REPAIR_EXPAND',
    // "Sorry, let me try that again." The one repair that is right whatever went
    // wrong, and the reason it exists: the app CANNOT know why the partner did not
    // understand. If they simply did not hear, re-speaking works. If the words
    // themselves were wrong -- a typo in a turn the user typed -- re-speaking them
    // is guaranteed to fail, and REPHRASE/EXPAND are only the model's guess at what
    // was meant. This card buys the floor and hands the turn back to the user to
    // retype, which is the only option that cannot be wrong. It also fills the
    // fourth reserved cell, which used to sit empty in this mode.
    REPAIR_RETRY: 'REPAIR_RETRY',
    // Conversation-level openers / wind-downs / closings (static for Phase 1;
    // configurable later). WIND_DOWN = "I'm ready to wrap up" (no goodbye yet);
    // CLOSING = the actual goodbye, offered after a wind-down.
    OPENER: 'OPENER',
    WIND_DOWN: 'WIND_DOWN',
    CLOSING: 'CLOSING',
    // Declining the partner's closing — "Actually, before you go —". A pre-closing
    // is an OFFER to end, and CA makes declining it relevant at exactly that
    // moment; without this the user can only say goodbye. Offered only when the
    // PARTNER initiated the closing, never when the user is winding down.
    CLOSING_DECLINE: 'CLOSING_DECLINE',
    // Question sessions (November 9 2026): at a talk every card is an ANSWER drawn
    // from the talk's documents. The short one sums up the other three and always
    // comes first. Outside the four categories, so the renderer lays them out one
    // per cell and the two-per-category setting does not apply (Ken: always four).
    ANSWER_SHORT: 'ANSWER_SHORT',
    ANSWER: 'ANSWER',
};

const SLOT_PRIORITY = {
    PREFERRED: 1, DISPREFERRED: 2, INITIATIVE: 3, REPAIR: 4,
    REPAIR_RESPEAK: 1, REPAIR_REPHRASE: 2, REPAIR_EXPAND: 3, REPAIR_RETRY: 4,
    OPENER: 1, WIND_DOWN: 1, CLOSING: 1, CLOSING_DECLINE: 2,
    // Every CHOICE shares one priority so the stable sort preserves the order the
    // partner offered them in; the fillers follow in usefulness order. Two
    // CHOICE_OTHERs may appear (e.g. "about the same" AND "it comes and goes"),
    // and the stable sort keeps them in the order the model ranked them.
    CHOICE: 1, CHOICE_OTHER: 5, CHOICE_ASK: 6, CHOICE_REPAIR: 7,
    // The short answer first; the deeper ones keep the order the AI gave them.
    ANSWER_SHORT: 1, ANSWER: 2,
};

// Static Phase-1 palettes for the modes that don't need an LLM round-trip. These
// are user-owned lists now (control-phrases.js); app.js injects the edited set via
// setConversationPhrases(). The inline defaults below mirror control-phrases.js
// DEFAULTS so the engine still works standalone (tests) before any injection.
// Openers are templates: {name} is replaced with the active Partner's name and
// dropped (with tidy punctuation) when no Partner is active — see applyName.
const DEFAULT_OPENERS = [
    'Hi {name}, got a minute?',
    'Can I ask you something, {name}?',
    'Guess what, {name}.',
    'Hey {name}, how are you doing?',
    'Good to see you, {name}.',
    'How have you been, {name}?',
    "What's new with you, {name}?",
    'I was just thinking about you, {name}.',
    'Got a story for you, {name}.',
];
const DEFAULT_WIND_DOWNS = [
    'I should get going.',
    'I need to head out.',
    'This was really nice, thanks.',
    'Great catching up with you.',
    'Anyway, I should let you go.',
    "It's been good seeing you.",
    'I should probably wrap up.',
    "I've got to run soon.",
];
const DEFAULT_CLOSINGS = [
    'Bye.',
    'Take care.',
    'See you later.',
    "Let's talk again soon.",
    'Have a good day.',
    'Talk soon.',
    'Goodbye.',
    'Catch you later.',
];
// Mirrors control-phrases.js DEFAULTS.retry, so the engine still works standalone.
const DEFAULT_RETRIES = [
    'Sorry, let me try that again.',
    'Let me say that another way.',
    'Give me a second, I will redo that.',
    'That did not come out right. One moment.',
    'Let me start that over.',
];
let openers = DEFAULT_OPENERS.slice();
let windDowns = DEFAULT_WIND_DOWNS.slice();
let closings = DEFAULT_CLOSINGS.slice();
let retries = DEFAULT_RETRIES.slice();
// Which retry phrase was handed out last. ROTATION, not random: repair is
// infrequent, so rotating makes every phrase reachable and keeps the engine's
// tests deterministic, which a random pick would not.
let retryIndex = -1;

function nextRetry() {
    const list = retries.filter((t) => (t || '').trim());
    if (!list.length) return DEFAULT_RETRIES[0];
    retryIndex = (retryIndex + 1) % list.length;
    return applyName(list[retryIndex], '');
}

// Replace {name} with the active Partner's name; when there is no name, drop the
// token AND an adjacent comma, repairing spacing/punctuation so the opener still
// reads cleanly ("Hi {name}, got a minute?" → "Hi, got a minute?").
function applyName(template, name) {
    // The fill-in rules live in fill-ins.js (Ken, October 9 2026): {name} and
    // {time of day}, with a missing value dropped and the sentence tidied.
    const vals = fillInValues();
    return fillIn(template, { ...vals, name: (name || vals.name || '') });
}

// What the fill-ins are right now: the partner's name. The
// app supplies them (setFillInProvider), so every list - openers, wrap-ups, goodbyes -
// is filled at the moment it is shown, not when it was loaded.
let fillInProvider = () => ({ name: '' });
export function setFillInProvider(fn) { if (typeof fn === 'function') fillInProvider = fn; }
function fillInValues() {
    try { return fillInProvider() || {}; } catch { return {}; }
}

// Inject the user's edited openers / wind-downs / closings (control-phrases.js).
// Empty/missing lists are ignored so the engine never ends up with no cards. A
// legacy caller may still pass `closers`; treat it as the wind-downs (the list the
// "Wind down" button historically showed) so nothing breaks mid-migration.
export function setConversationPhrases(p = {}) {
    if (Array.isArray(p.openers) && p.openers.length) openers = p.openers.slice();
    if (Array.isArray(p.windDowns) && p.windDowns.length) windDowns = p.windDowns.slice();
    else if (Array.isArray(p.closers) && p.closers.length) windDowns = p.closers.slice();
    if (Array.isArray(p.closings) && p.closings.length) closings = p.closings.slice();
    if (Array.isArray(p.retry) && p.retry.length) { retries = p.retry.slice(); retryIndex = -1; }
}

// --- ConversationState (design §3) ---
const state = {
    sequenceStack: [],            // [{action, openedBy, utterance, sttConfidence, options, range}], innermost last
    held: [],                     // partner questions still owed after the user's last turn (below)
    register: 'ORDINARY',         // or INSTITUTIONAL(role)
    phase: 'BODY',                // OPENING | BODY | PRE_CLOSING | CLOSING
    lastUserUtterance: '',        // for repair of our own turn
    lastPartnerUtterance: { text: '', confidence: null },
    mode: MODE.LISTENING,
    floor: FLOOR.OPEN,            // whose turn it is — see FLOOR
    lastClassification: null,     // {partner_action, turn_status, is_repair_initiator, offered_options, offered_range} — inspectable
    palette: [],                  // current response descriptors
    // The partner has answered something the USER opened ("Sure, go ahead") and the
    // user now holds the floor to lead. Kept as its own flag because the user's FPP is
    // popped on that first reply, and every later pause of the same reply - and every
    // New N, Reframe or chip - then lost the fact (CR-038). Cleared when the user
    // next speaks or the conversation moves on.
    userLeading: false,
};

export function reset() {
    state.sequenceStack = [];
    state.held = [];
    state.register = 'ORDINARY';
    state.phase = 'BODY';
    state.lastUserUtterance = '';
    state.lastPartnerUtterance = { text: '', confidence: null };
    state.mode = MODE.LISTENING;
    state.floor = FLOOR.OPEN;
    state.lastClassification = null;
    state.palette = [];
    state.userLeading = false;
}

// Snapshot for the renderer / diagnostics. Everything the degenerate UI shows.
export function getSnapshot() {
    return {
        mode: state.mode,
        floor: state.floor,
        phase: state.phase,
        register: state.register,
        sequenceStack: state.sequenceStack.map(s => ({ ...s })),
        lastClassification: state.lastClassification,
        lastUserUtterance: state.lastUserUtterance,
        lastPartnerUtterance: { ...state.lastPartnerUtterance },
        palette: state.palette.map(m => ({ ...m })),
    };
}

export function getMode() { return state.mode; }
export function getLastUserUtterance() { return state.lastUserUtterance; }

/*
 * A QUESTION STAYS OPEN WHILE THE USER ASKS ABOUT IT (Ken, December 2 2026).
 *
 * The partner offers three choices; the user asks what one of them is; the partner
 * explains; and the user STILL owes the choice. "In the end the stack must always pop
 * back to the user having to make a choice because they're obligated to." Before this,
 * every spoken option popped the question, so only "Ask them to repeat" and a promise
 * ever kept one open, and the choices came back in 1 of 6 live runs.
 *
 * `held` is the stack of partner questions that outlived the user's last turn. It is
 * kept APART from sequenceStack because a partner turn is ingested again at every
 * pause: each pause rebuilds the stack from `held`, so a first pause that reads as a
 * change of subject and a second that does not cannot lose the question between them.
 * It changes only when the user speaks (settleUserTurn) or asks for a repeat (pardon).
 *
 * The AI says where the question stands after the partner's reply (open_question in
 * llm.js): 'back' = owed again now, 'waiting' = the partner needs something else first,
 * 'closed' = settled or dropped. 'closed' is what keeps the user from being held to a
 * question the partner has moved on from.
 */
const OWED = new Set(['QUESTION', 'INVITATION', 'REQUEST']);
const MAX_WAITS = 4;   // user turns a question may sit under other talk before it lapses

const isOwed = (q) => OWED.has(q.action) || q.options.length > 0 || !!q.range;
const copyEntry = (q) => ({ ...q, options: (q.options || []).slice(), choiceCards: (q.choiceCards || []).map((c) => ({ ...c })) });
const partnerEntry = (action, utterance, sttConfidence) => ({
    action, openedBy: 'PARTNER', utterance, sttConfidence, options: [], range: null, choiceCards: [],
});
const innermostQuestion = () => [...state.sequenceStack].reverse().find((s) => s.openedBy === 'PARTNER') || null;

// The user has spoken. Decide which partner questions are still owed.
//   - an option that only ASKS leaves the question it is about standing;
//   - words the app did not write (typed, an Express phrase) over a question with
//     choices MIGHT have been a question or an answer, so it is kept for the AI to
//     judge from what is said next, but nothing on screen claims it is still open;
//   - anything else answers the innermost question, as always.
function settleUserTurn(response) {
    const leaving = ['WIND_DOWN', 'CLOSING'].includes(response.slot);
    let owed = leaving ? [] : state.sequenceStack.filter((s) => s.openedBy === 'PARTNER').map(copyEntry);
    const others = state.sequenceStack.filter((s) => s.openedBy !== 'PARTNER' && !['REPAIR', 'ASKED'].includes(s.action));
    const top = owed[owed.length - 1];
    const unsaid = !response.slot || response.slot === 'STATEMENT';
    const asked = !!(top && response.asks && isOwed(top));
    const unsure = !!(top && !asked && unsaid && top.options.length);
    if (top && !asked && !unsure) owed.pop();
    // The ones underneath have waited one more turn; a question nobody has come back to
    // in that long is not owed, and its choices must not sit on the panel for good.
    owed = owed.map((q, i) => ({ ...q, waits: (asked || unsure) && i === owed.length - 1 ? 0 : (q.waits || 0) + 1 }))
        .filter((q) => q.waits <= MAX_WAITS);
    state.held = owed.map((q, i) => ({ ...q, unsure: unsure && i === owed.length - 1 }));
    state.sequenceStack = [...others, ...state.held.filter((q) => !q.unsure).map(copyEntry)];
    if (asked) state.sequenceStack.push({ action: 'ASKED', openedBy: 'USER', utterance: response.text, sttConfidence: null });
}

// The choices (or the number) the user still owes an answer to, for the Express Panel
// buttons: [] / null when nothing is owed, while the partner is being asked to repeat
// the question, during a "What?", and while saying goodbye.
function openOffer() {
    if ([MODE.REPAIR_OF_SELF, MODE.PRE_CLOSING_CLOSING].includes(state.mode)) return null;
    const top = state.sequenceStack[state.sequenceStack.length - 1];
    if (top && top.openedBy === 'USER' && top.action === 'REPAIR') return null;
    return [...state.sequenceStack].reverse()
        .find((s) => s.openedBy === 'PARTNER' && (s.options.length || s.range)) || null;
}
export function openChoices() { const q = openOffer(); return q ? q.options.slice() : []; }
export function openRange() { const q = openOffer(); return q && !q.options.length ? q.range : null; }

// Context block the engine hands the LLM (design §9.1). The app merges this
// with the worldview/relationship blocks before generating.
export function buildRequestContext() {
    // When the innermost open sequence was opened by the USER (an opener /
    // pre-question like "Can I ask you something?") and isn't a repair, the
    // partner's reply is an SPP to the user — so the user now holds the floor to
    // LEAD, and generation must produce "continue/lead" responses rather than
    // "answer the partner" responses. Surfaced explicitly so the model doesn't read
    // the partner's go-ahead as if the partner had asked the opener.
    const top = state.sequenceStack[state.sequenceStack.length - 1];
    const userHoldsFloorToLead = state.userLeading || !!(top && top.openedBy === 'USER' && top.action !== 'REPAIR');
    const owed = state.held[state.held.length - 1];
    return {
        ...(owed ? { open_question: { utterance: owed.utterance, choices: owed.options.slice() } } : {}),
        stt_confidence: state.lastPartnerUtterance.confidence,
        sequence_stack: state.sequenceStack.map(s => ({ action: s.action, opened_by: s.openedBy, utterance: s.utterance })),
        register: state.register,
        phase: state.phase,
        last_user_utterance: state.lastUserUtterance,
        user_holds_floor_to_lead: userHoldsFloorToLead,
    };
}

// Record that the partner is mid-capture (used at each silence checkpoint).
export function partnerSpeaking(text, confidence = null) {
    state.lastPartnerUtterance = { text, confidence };
    state.floor = FLOOR.PARTNER;
    if (state.mode === MODE.LISTENING) state.palette = [];
}

// Ingest the combined classify+generate result (design §9.2) and update state.
// `result` = { classification:{partner_action,turn_status,is_repair_initiator}, responses:[...] }.
//
// We DO NOT gate on turn_status (Ken, July 10 2026 — deliberately reverses design §8's
// false-TRP guard): trying to detect when the partner is "done" from possibly-garbled
// STT is fragile and it's a hard problem even for humans, and it caused repeated
// silent stalls. Instead: every silence checkpoint produces AND shows a palette; the
// partner's turn is "complete" only when the USER responds or ends the conversation.
// turn_status is now informational only. `partner_action` and `is_repair_initiator`
// are still used ("what kind of action", far more robust than "are they done").
export function ingestClassification(result, partnerText) {
    const c = result.classification || {};
    state.lastClassification = {
        partner_action: c.partner_action || 'OTHER',
        turn_status: c.turn_status || 'COMPLETE',   // informational only
        is_repair_initiator: !!c.is_repair_initiator,
        open_question: c.open_question || 'none',
        // The closed set of alternatives the partner offered, [] for an ordinary
        // turn. The palette already carries them as CHOICE responses; keeping the
        // raw list on the state lets other surfaces offer them too.
        offered_options: Array.isArray(c.offered_options) ? c.offered_options : [],
        // A number the partner asked for instead of a choice between named things.
        // ⚠ THIS LIST IS A WHITELIST, AND THAT IS A TRAP: a classification field the
        // model returns and the parser reads is DROPPED HERE unless it is named, with
        // no error anywhere. offered_range shipped in 0.7.14 parsed correctly, rendered
        // correctly when handed a value directly, and did nothing in the real app for
        // exactly this reason. Add every new field here in the same change.
        offered_range: c.offered_range || null,
    };
    state.lastPartnerUtterance = {
        text: partnerText,
        confidence: state.lastPartnerUtterance.confidence,
    };

    // Partner is asking the USER to repeat/clarify — do NOT generate fresh SPPs.
    // Switch to REPAIR-OF-SELF and offer operations on lastUserUtterance (§7.2).
    if (state.lastClassification.is_repair_initiator) {
        state.mode = MODE.REPAIR_OF_SELF;
        state.floor = FLOOR.SELF; // it's the user's turn to repeat their own utterance
        state.userLeading = false;
        state.palette = repairSelfPalette();
        return getSnapshot();
    }

    // Resolve any open user REPAIR (Pardon?) sequences: the partner's re-speak pops
    // them, then re-activates the FPP beneath against the now-clarified utterance
    // (§3, §7.1). pardon() dedups, but clear any that arrived another way.
    let top = state.sequenceStack[state.sequenceStack.length - 1];
    while (top && top.action === 'REPAIR' && top.openedBy === 'USER') {
        state.sequenceStack.pop();
        top = state.sequenceStack[state.sequenceStack.length - 1];
    }

    let current = null;   // the partner question this turn leaves the user owing
    let cameBack = false;
    if (state.held.length) {
        // An earlier question outlived the user's last turn. Rebuilt from `held` at every
        // pause - see "A QUESTION STAYS OPEN WHILE THE USER ASKS ABOUT IT".
        const status = state.lastClassification.partner_action === 'CLOSING'
            ? 'closed' : state.lastClassification.open_question;
        const owed = state.held.map((q) => ({ ...copyEntry(q), unsure: false }));
        const now = partnerEntry(state.lastClassification.partner_action, partnerText, state.lastPartnerUtterance.confidence);
        cameBack = status === 'back';
        state.sequenceStack = cameBack ? owed : status === 'waiting' ? [...owed, now] : [now];
        current = state.sequenceStack[state.sequenceStack.length - 1];
    } else if (top && top.openedBy === 'PARTNER') {
        // The partner still owns this FPP — either they re-spoke after a Pardon, or
        // (with turn_status no longer gating) this is a LATER pause refining the SAME
        // ongoing partner turn. Continuous capture re-ingests on every pause, and the
        // partner holds the floor until the user produces an SPP, so UPDATE the FPP in
        // place — never stack a duplicate per pause.
        top.action = state.lastClassification.partner_action;
        top.utterance = partnerText;
        top.sttConfidence = state.lastPartnerUtterance.confidence;
        current = top;
    } else if (top && top.openedBy === 'USER' && top.action !== 'REPAIR') {
        // The partner is RESPONDING to something the USER initiated — an opener or
        // pre-question ("Can I ask you something?" → "sure"). That reply is an SPP from
        // the partner, NOT a new FPP: it closes the user's opened sequence and hands
        // the floor back to the user to LEAD. Pop the user's FPP; push no partner FPP.
        state.sequenceStack.pop();
        state.userLeading = true;
    } else if (state.userLeading) {
        // A later pause of the same go-ahead, still refining it: it creates no new
        // obligation for the user to answer (CR-038).
    } else {
        // A new partner turn (empty stack, or after the user's SPP popped the last
        // one) — push the partner's FPP as a newly-owed sequence.
        current = partnerEntry(state.lastClassification.partner_action, partnerText, state.lastPartnerUtterance.confidence);
        state.sequenceStack.push(current);
    }
    if (current) {
        const { offered_options: offered, offered_range: range } = state.lastClassification;
        // A question that came back keeps its own choices unless the AI named the ones
        // still available (one may have run out). Any other turn is what it offers now.
        if (offered.length || !cameBack) current.options = offered.slice();
        if (range || !cameBack) current.range = range;
    }

    // The floor is now the user's to respond (they judge when to actually take it).
    state.floor = FLOOR.SELF;
    if (state.lastClassification.partner_action === 'CLOSING') {
        state.phase = 'PRE_CLOSING';
        state.mode = MODE.PRE_CLOSING_CLOSING;
        state.palette = closingPalette();
        state.userLeading = false;
    } else {
        // A partner turn that is not a closing means the conversation is in its body:
        // an opener has been answered, or the partner has talked past a wind-down.
        // Nothing else ever set it back, so OPENING lasted the whole conversation and
        // PRE_CLOSING kept short ordinary remarks on the goodbye fast path (CR-039).
        state.phase = 'BODY';
        state.mode = MODE.RESPONDING;
        state.palette = paletteFromResponses(result.responses);
        if (cameBack && current.options.length) state.palette = withChoicesBack(state.palette, current);
        if (current && current.options.length) {
            const cards = state.palette.filter((m) => m.slot === SLOT.CHOICE);
            if (cards.length) current.choiceCards = cards.map((m) => ({ ...m }));
        }
    }
    return getSnapshot();
}

// The choices come back whatever the AI sent. It is asked to return one card per choice,
// and when it answers the explanation instead, the cards the user first saw are put back
// with one question of the AI's in the spare cell. Never mixed with the four structural
// slots: ui.showResponses groups by category the moment one of those is present and
// would drop every choice.
function withChoicesBack(palette, q) {
    if (palette.some((m) => m.slot === SLOT.CHOICE)) return palette;
    const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
    const still = q.choiceCards.filter((c) => q.options.some((o) => same(o, c.hint)));
    const cards = still.length ? still : q.choiceCards;
    if (!cards.length) return palette;
    const ask = palette.find((m) => m.asks && m.slot !== SLOT.REPAIR) || palette.find((m) => m.asks);
    return [...cards.map((c) => ({ ...c })),
        ...(ask && cards.length < 4 ? [{ ...ask, slot: SLOT.CHOICE_ASK, priority: SLOT_PRIORITY.CHOICE_ASK }] : [])];
}

// Convert the LLM's typed responses into prioritized palette descriptors. All
// pre-generated responses are instant to select (the text already exists); only
// REPAIR-OF-SELF rephrase/expand carry a round-trip (latency class, §2).
function paletteFromResponses(responses) {
    if (!Array.isArray(responses)) return [];
    const list = responses
        .filter(m => m && m.slot && typeof m.text === 'string' && m.text.trim())
        .map(m => ({
            slot: m.slot,
            text: m.text.trim(),
            hint: (m.hint || '').trim() || m.text.trim(),
            priority: SLOT_PRIORITY[m.slot] ?? 99,
            latency: 'instant',
            format: m.format || null,
            trigger: m.trigger || null,
            // ⚠ A SECOND WHITELIST, AND IT IS THE SAME TRAP AS ingestClassification's
            // -- an option field the model returns and the parser passes through is
            // DROPPED HERE unless it is named, with no error anywhere. The note about
            // this sits on the classification one, which is not where a future session
            // adding an option field will look. Add every new field here in the same
            // change.
            //
            // `defers` says this option does NOT answer the partner's question -- it
            // promises an answer and keeps the floor ("Give me a moment and I'll type
            // it"). Without it reaching selectResponse the app would record the
            // question as answered and hand the floor back, which is precisely what
            // the user just said they were NOT doing.
            defers: !!m.defers,
            // `asks` says this option only asks the partner something, so speaking it
            // leaves their question open. The two CHOICE fillers are questions by
            // definition, so they carry it whatever the model said.
            asks: m.slot === SLOT.CHOICE_ASK || m.slot === SLOT.CHOICE_REPAIR || !!m.asks,
        }))
        .sort((a, b) => a.priority - b.priority);
    return demotePromise(list);
}

/**
 * A promise never occupies the first cell (Ken, September 7 2026).
 *
 * ⚠ THIS IS ENFORCED HERE BECAUSE THE PROMPT COULD NOT HOLD IT. Three wordings were
 * tried, including stating it inside PREFERRED's own definition, and the model put
 * "Give me a second and I'll type it" first in six runs out of eight anyway -- it is
 * a genuinely natural thing to say, and that prior beats an instruction. Where a
 * constraint is structural rather than a matter of wording, assert it in code.
 *
 * The rule: PREFERRED must RESOLVE the turn -- it is the option that answers and lets
 * the partner get on. A promise settles nothing and leaves them holding the question,
 * so however natural it sounds it cannot be the first card. The fix is a swap of the
 * two entries' slots, so each card keeps its own label and simply changes places.
 *
 * ⚠ IT SWAPS WITH DISPREFERRED FIRST, NOT INITIATIVE, and the order matters. PREFERRED
 * and DISPREFERRED are both second-pair-parts -- they ANSWER, one affiliatively and one
 * not -- while INITIATIVE by definition does not (it is a counter-offer or a question
 * back). Promoting INITIATIVE would put a second non-answer where the answer belongs:
 * measured, it led with "Could you call it out instead?" while "Just put whatever is
 * easiest" -- the option that actually settles the matter -- sat in the second cell.
 *
 * If PREFERRED is the ONLY option, it stays: a promise beats an empty palette.
 */
function demotePromise(list) {
    const first = list.find((m) => m.slot === 'PREFERRED');
    if (!first || !first.defers) return list;
    const target = ['DISPREFERRED', 'INITIATIVE']
        .map((slot) => list.find((m) => m.slot === slot && !m.defers))
        .find(Boolean);
    if (!target) return list;
    const swap = target.slot;
    target.slot = first.slot;
    target.priority = SLOT_PRIORITY[target.slot] ?? 99;
    first.slot = swap;
    first.priority = SLOT_PRIORITY[first.slot] ?? 99;
    return list.sort((a, b) => a.priority - b.priority);
}

// Replace the current response palette WITHOUT touching the sequence stack, mode,
// or floor — used by "Show me different options" (regenerate). The partner's
// turn and the open obligation are unchanged; only the offered responses are
// refreshed, so we must NOT re-ingest the classification (that would push a
// duplicate FPP). Guards against being called when there's nothing to refresh.
export function refreshPalette(responses) {
    // Never replace the cards with nothing. During a "What?" the model returns no
    // responses by design, so a refresh then emptied the four repair cards (CR-040).
    const next = paletteFromResponses(responses);
    if (next.length) state.palette = next;
    return getSnapshot();
}

// Fill the pre-generated rephrase/expand wording into the current repair-of-self
// palette (Ken, July 8 2026), so those cards show real, immediately-speakable text
// instead of a hint. Only touches the REPAIR_REPHRASE/REPAIR_EXPAND entries; once
// their text is set they become instant (no post-tap round-trip). No-op for any
// other palette, or for a wording that came back empty.
//
// ⚠ `guessed` IS THE MODEL SAYING IT HAD TO INFER WHAT THE USER MEANT, and it must
// reach the card (Ken, September 7 2026). Measured against the live model: "put me
// down for the erly one" comes back as "Sign me up for the early one" flagged as a
// guess, and "asdf my meeting is on thurs" silently drops the junk. Those are
// inferences, not the user's words, and the user is choosing under time pressure
// with somebody waiting -- so the card has to say which is which. This is the
// anti-fabrication rule applied to the user's OWN wording rather than to facts
// about the world.
//
// ⚠ AN EARLIER VERSION OF THIS NOTE USED "thnk you no" AND WAS WRONG TWICE OVER
// (Ken, September 8 2026). It claimed "thank you, no" and "no thank you" are
// opposite answers: they are not, both decline. And re-measured after `guessed`
// shipped, the model returns that one with guessed=FALSE, correctly -- it is
// damaged but not ambiguous. So the example did not even demonstrate the feature.
// When illustrating a guess, pick a case the model actually flags.
export function setRepairOptions({ rephrase = '', expand = '', guessed = false } = {}) {
    for (const entry of state.palette) {
        if (entry.op === 'rephrase' && rephrase) {
            entry.text = rephrase; entry.latency = 'instant';
            if (guessed) { entry.guessed = true; entry.hint = 'My best guess'; }
        }
        if (entry.op === 'expand' && expand) {
            entry.text = expand; entry.latency = 'instant';
            if (guessed) { entry.guessed = true; entry.hint = 'My best guess, with more detail'; }
        }
    }
    return getSnapshot();
}

// ⚠ FIXED ORDER, ALWAYS FOUR CARDS -- the order does NOT vary with how the user's
// last turn was produced (Ken, September 7 2026). Leading with the retry when the
// turn was typed was considered and rejected: the app cannot tell a typing mistake
// from a partner who simply did not hear, so it would be guessing, and reordering
// the cards between situations costs the motor-planning stability that makes a
// palette fast to use. Every card is present every time; only their wording moves.
function repairSelfPalette() {
    return [
        { slot: SLOT.REPAIR_RESPEAK, op: 'respeak', text: state.lastUserUtterance || '',
          hint: 'Say it again', priority: 1, latency: 'instant' },
        { slot: SLOT.REPAIR_REPHRASE, op: 'rephrase', text: '', hint: 'Say it differently',
          priority: 2, latency: 'roundtrip' },
        { slot: SLOT.REPAIR_EXPAND, op: 'expand', text: '', hint: 'Explain it more',
          priority: 3, latency: 'roundtrip' },
        // text === hint by construction, so this card never carries `has-hint` and
        // can never come up blank under "short version only" (the standing rule).
        (() => { const t = nextRetry(); return { slot: SLOT.REPAIR_RETRY, op: 'retry', text: t,
          hint: t, priority: 4, latency: 'instant' }; })(),
    ];
}

function openerPalette(partnerName = '') {
    return openers.map((tpl, i) => {
        const text = applyName(tpl, partnerName);
        return { slot: SLOT.OPENER, text, hint: text, priority: i + 1, latency: 'instant' };
    });
}

function windDownPalette() {
    return windDowns.map((tpl, i) => {
        const text = applyName(tpl, '');
        return { slot: SLOT.WIND_DOWN, text, hint: text, priority: i + 1, latency: 'instant' };
    });
}

function closingPalette() {
    return closings.map((tpl, i) => {
        const text = applyName(tpl, '');
        return { slot: SLOT.CLOSING, text, hint: text, priority: i + 1, latency: 'instant' };
    });
}

// --- User actions on the palette ---

// A normal RESPONDING (or opener/closer) response was selected. Its SPP closes the
// open partner FPP — pop it. Record lastUserUtterance for later self-repair.
/**
 * The user said something that does NOT answer the partner's question -- a promise
 * to answer in a moment ("Give me a second and I'll type it").
 *
 * ⚠ THIS IS A CLASS THE ENGINE DID NOT MODEL, and it is worth stating why (Ken,
 * September 7 2026). Every one of the four slots is a way of ANSWERING, so
 * selectResponse pops the partner's open question on the reasonable assumption that
 * a spoken user turn discharges it. A promise does not: the partner still wants the
 * fact and the user still owes it. Popping it would file the conversation as having
 * moved on from a question nobody answered.
 *
 * Ken's framing is the accurate one -- a promise is a placeholder with specific
 * words -- and "Hold on" is the existing precedent: it speaks and touches the engine
 * not at all. The one thing a promise needs that Hold on does not is to be RECORDED,
 * because it carries a commitment the partner heard, and the next turn is generated
 * against a history that has to contain it.
 *
 * So: the question stays on the stack, the floor stays with the user, and the mode
 * is untouched. Only `lastUserUtterance` moves, so "Repeat what I said" re-speaks the
 * promise rather than whatever preceded it.
 */
export function deferAnswer(text) {
    if (text) state.lastUserUtterance = text;
    state.floor = FLOOR.SELF;
    return getSnapshot();
}

export function selectResponse(response) {
    state.userLeading = false;   // the user has spoken or moved on (CR-038)
    // A promise is not an answer -- it must not pop the question it defers. Callers
    // route these to deferAnswer; this is the backstop, so a path that misses the
    // branch degrades to "nothing was discharged" rather than to a silent close.
    if (response && response.defers) return deferAnswer(response.text);
    state.lastUserUtterance = response.text;
    // The user is OPENING the conversation (selected an opener). They produced an
    // FPP (a greeting / pre-question) the partner is now expected to respond to,
    // so push it as a USER-opened sequence. The partner's reply is then read as
    // an SPP to the user (ingestClassification pops it and lets the user lead),
    // NOT as a fresh partner FPP. Floor goes to the partner — we await their reply.
    if (response.slot === SLOT.OPENER) {
        state.held = [];   // a new conversation owes nothing from the last one
        state.sequenceStack.push({
            action: 'OPENER', openedBy: 'USER', utterance: response.text, sttConfidence: null,
        });
        state.mode = MODE.LISTENING;
        state.floor = FLOOR.PARTNER;
        state.palette = [];
        return getSnapshot();
    }
    // An answer closes the innermost partner question; an option that only asks about it
    // leaves it open.
    settleUserTurn(response);
    if (state.mode !== MODE.PRE_CLOSING_CLOSING) state.mode = MODE.LISTENING;
    // The user produced their turn — the floor is open again (the partner may
    // take it, or it lapses until someone does).
    state.floor = FLOOR.OPEN;
    state.palette = [];
    return getSnapshot();
}

// The user DECLINED the partner's closing ("Actually, before you go —"). A
// pre-closing is an offer to end, and declining it puts the conversation back in
// its body — so undo the pre-closing phase/mode that the partner's CLOSING set,
// which selectResponse deliberately leaves alone (it assumes a closing in progress
// stays in progress). Without this the conversation stays stuck in PRE_CLOSING and
// the next partner turn is still read through the closing fast-path.
/**
 * "We are staying in this conversation after all" — back to the body of it, nobody
 * holding the floor, no palette.
 *
 * THREE CALLERS, ALL THE SAME MOVE: the partner started closing and the user declined
 * ("Actually, before you go —"), the user entered a wrap-up and cancelled it, and the
 * user pressed Start conversation and cancelled it. Each is a departure from the
 * conversation that did not happen, so each wants the same transition.
 *
 * ⚠ IT DOES NOT RESTORE THE PRECEDING FLOOR, and that is deliberate rather than
 * unfinished: floor is a best-effort reading of whose turn it is, so reconstructing
 * "whatever it was two taps ago" would be inventing precision the engine never had.
 * OPEN is the honest answer — nobody has been established as holding the floor.
 */
export function resumeConversation() {
    state.userLeading = false;   // the user has spoken or moved on (CR-038)
    state.phase = 'BODY';
    state.mode = MODE.LISTENING;
    state.floor = FLOOR.OPEN;
    state.palette = [];
    return getSnapshot();
}

/*
 * Put back the phase and mode a cancelled Wrap up or Start conversation interrupted,
 * when that was a closing or a "What?" (CR-130), so the engine agrees with the cards
 * restored on screen. The floor is NOT reconstructed - it is a best-effort reading and
 * resumeConversation deliberately leaves it open too.
 */
export function restorePhase({ phase, mode } = {}) {
    state.userLeading = false;
    if (phase) state.phase = phase;
    if (mode) state.mode = mode;
    state.floor = FLOOR.OPEN;
    state.palette = [];
    return getSnapshot();
}

/** The closing-specific name, kept because it says what that caller means. */
export function reopenFromClosing() {
    return resumeConversation();
}

// A REPAIR-OF-SELF operation completed (re-speak / rephrase / expand). The
// spokenText is what was actually said; it becomes the new lastUserUtterance.
// No partner FPP is involved, so the stack is untouched.
export function completeRepairOfSelf(spokenText) {
    state.userLeading = false;   // the user has spoken or moved on (CR-038)
    if (spokenText) state.lastUserUtterance = spokenText;
    state.mode = MODE.LISTENING;
    state.floor = FLOOR.OPEN;
    state.palette = [];
    return getSnapshot();
}

// --- Persistent override controls (design §5.1) ---

// Pardon? — user initiates repair on the partner's turn. Push a nested repair
// sequence; on the partner's re-speak (next COMPLETE), it resolves (see ingest).
export function pardon() {
    state.userLeading = false;   // the user has spoken or moved on (CR-038)
    // Only one open user-repair makes sense at a time: tapping Pardon? again
    // before the partner has re-spoken is the same unresolved "I didn't catch
    // that" obligation, not a new one. Don't stack a second REPAIR* on top of an
    // existing one (Ken, Pass 6, June 19 2026) — the partner's single re-speak
    // resolves the repair, so duplicates would never get popped.
    const top = state.sequenceStack[state.sequenceStack.length - 1];
    const alreadyRepairing = top && top.action === 'REPAIR' && top.openedBy === 'USER';
    if (!alreadyRepairing) {
        state.sequenceStack.push({
            action: 'REPAIR', openedBy: 'USER', utterance: '(asked partner to clarify)',
            sttConfidence: null,
        });
        // Asked to repeat a set of choices, people often repeat only part of it ("I said
        // the short rib"), so the whole set is kept for the AI to bring back.
        const q = innermostQuestion();
        if (q && q.options.length && !state.held.length) state.held = [copyEntry(q)];
    }
    state.mode = MODE.LISTENING;
    // We've handed back to the partner to re-do their turn.
    state.floor = FLOOR.PARTNER;
    state.palette = [];
    return getSnapshot();
}

// Wind down — enter PRE-CLOSING and offer the WIND-DOWN statements ("I should get
// going.") — an intent to end, not a goodbye. Selecting one leads to showClosings.
// The "Wind down" button always lands here (Ken, July 2026); re-pressing it after
// the partner didn't reciprocate re-offers the wind-downs (the app pages to a
// different set when more are defined than fit).
export function windDown() {
    state.userLeading = false;   // the user has spoken or moved on (CR-038)
    state.phase = 'PRE_CLOSING';
    state.mode = MODE.PRE_CLOSING_CLOSING;
    state.floor = FLOOR.SELF; // the user is taking the floor to wind things down
    state.palette = windDownPalette();
    return getSnapshot();
}

// Offer the CLOSING statements (the actual goodbyes). Reached automatically once
// the user has selected a wind-down statement, and when the partner themselves
// closes. Stays in the pre-closing phase.
export function showClosings() {
    state.phase = 'PRE_CLOSING';
    state.mode = MODE.PRE_CLOSING_CLOSING;
    state.floor = FLOOR.SELF;
    state.palette = closingPalette();
    return getSnapshot();
}

// Initiate — user opens the conversation; surface pre-sequences / openers (§5.2).
// `opts.partnerName` (from an active Partner toggle) personalizes the openers.
export function initiate(opts = {}) {
    state.userLeading = false;   // the user has spoken or moved on (CR-038)
    state.phase = 'OPENING';
    state.mode = MODE.INITIATING;
    state.floor = FLOOR.SELF; // the user is taking the floor to open
    state.palette = openerPalette(opts.partnerName || '');
    return getSnapshot();
}
