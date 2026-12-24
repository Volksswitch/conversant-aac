/* Conversation-loop decision logic — the pure predicates app.js's generateOptions
 * uses to decide what to do with an ingested engine snapshot, extracted so they can
 * be unit-tested without the DOM/async orchestration around them (this is the layer
 * where the July 2026 user-started silent stall actually surfaced). No DOM, no
 * network, no side effects — app.js keeps the effects (logging, rendering, speech).
 */
import { MODE } from './engine.js';

// A placeholder plays on every partner turn — a social-presence signal that the user
// heard and is formulating a reply. It fires initialDelay seconds after the PAUSE and
// is aborted if the partner resumes (app.js handlePartnerResumed), so it doesn't need
// a "turn complete" judgment (Ken, July 10 2026). The ONE exception is a
// repair-initiator ("What?"/"Huh?"): that's the instant repair-of-self flow, where a
// "let me think" beat before re-speaking the same thing reads wrong.
//
// Since August 7 2026 the ladder is already running by the time this is consulted
// (placeholders.arm() starts it at the silence checkpoint), so a false here means
// STOP rather than "don't start" — and on a slow round-trip one acknowledgment may
// already have been spoken. Accepted: the alternative was holding every placeholder
// behind the AI, which made the timing setting inert.
export function shouldPlayPlaceholder(snap) {
    const c = snap.lastClassification;
    if (!c) return false;
    if (c.is_repair_initiator) return false;
    return true;
}

// `isQuestionFlavored` / `QUESTION_ACTIONS` were REMOVED August 7 2026 (Ken). They
// existed only to choose between a question-flavored acknowledgment ("Good
// question.") and a neutral one, which is exactly the choice that forced the
// placeholder to wait for the classification. Every acknowledgment phrase is now
// partner-statement independent, so there is nothing to choose. Do not reintroduce
// a turn-type-dependent placeholder pool without re-deciding the timing model.

// --- Fast-path closing detection (Ken, July 2026) ---------------------------
//
// When the user is winding down and the partner replies with a plain farewell,
// re-offer the goodbyes IMMEDIATELY without an AI round-trip. The AI would have
// classified the reply CLOSING and we'd have discarded its generated responses
// for the static closer list anyway, so the round-trip only adds latency — and
// here SPEED (letting the user speak another closing sooner) matters more than
// the token saving.
//
// FIELD-FEEDBACK NOTE / DECISION: this is a deliberately dumb keyword+length
// heuristic, applied ONLY while winding down (see app.js generateOptions'
// pre-closing guard). It is biased toward PRECISION, because the two error modes
// are asymmetric:
//   - A MISS (a real farewell we don't recognize, e.g. an unusual phrasing or a
//     reply longer than MAX_CLOSING_WORDS) simply falls through to the normal AI
//     path — same behavior as before, no harm, just no time saved.
//   - A FALSE POSITIVE (we treat a NON-farewell as a goodbye) would show closings
//     when the partner actually REOPENED the conversation. That's the annoying
//     case, so the patterns require a clear farewell token in a short reply, and
//     ambiguous bare words ("later", "night") are intentionally excluded.
// If the field reports either (goodbyes that still lag, or closings appearing when
// the partner kept talking), tune MAX_CLOSING_WORDS / FAREWELL_PATTERNS here — or
// remove the fast path entirely to always defer to the AI classification.
const FAREWELL_PATTERNS = [
    /\bbye\b/, /\bgoodbye\b/, /\bgood bye\b/, /\bbye bye\b/, /\bcya\b/, /\bttyl\b/,
    /\bfarewell\b/, /\bso long\b/, /\bpeace out\b/,
    /\bsee (you|ya|u)\b/, /\btake care\b/, /\btake it easy\b/,
    /\bgood ?night\b/,
    /\btalk (to you )?(soon|later)\b/, /\bcatch you later\b/,
    /\bhave a (good|great|nice) (one|day|night|evening|weekend|rest|time)\b/,
    /\b(gotta|got to|have to|need to|should|must) (get )?go(ing)?\b/,
    /\bi('m| am) off\b/,
    /\buntil next time\b/,
    /\byou too\b/,
    /\b(nice|good|great) (talking|seeing|chatting)\b/,
];

const MAX_CLOSING_WORDS = 6;

// Does this partner reply read as a plain farewell? Normalizes to lowercase
// letters/digits/apostrophes, requires it to be short, and to contain one of the
// farewell patterns above. Pure and side-effect-free (unit-tested).
export function looksLikeClosing(text) {
    if (!text) return false;
    const norm = String(text).toLowerCase().replace(/[^a-z0-9\s']/g, ' ').replace(/\s+/g, ' ').trim();
    if (!norm) return false;
    if (norm.split(' ').length > MAX_CLOSING_WORDS) return false;
    return FAREWELL_PATTERNS.some((re) => re.test(norm));
}

/**
 * Decide whether an ingested snapshot represents a silent dead-end worth logging.
 * We always show a palette now (no turn_status suppression — Ken, July 10 2026), so
 * `respond` is always true; the one remaining anomaly is an EMPTY palette when the
 * model owed responses — it returned nothing usable, leaving the user with empty
 * cards. REPAIR_OF_SELF is exempt (its rephrase/expand cards are filled by a later
 * prefetch). Logging trips the transcript red-wash + errors.log. Pure: returns the
 * decision, performs no logging/rendering itself.
 */
export function generationOutcome(snap) {
    const c = snap.lastClassification;
    const emptyOwed = !snap.palette.length && snap.mode !== MODE.REPAIR_OF_SELF;
    const anomaly = emptyOwed
        ? { context: 'generateOptions', message: `no response options generated (action=${c && c.partner_action}, mode=${snap.mode})` }
        : null;
    return { respond: true, anomaly };
}

/**
 * After the user speaks AS THEMSELVES — an Express Panel phrase, or a composed
 * "In my own words" statement — should the app start capturing the reply?
 *
 * The bug this fixes (Ken, August 7 2026): both routes ended in app.js's
 * resumeOrIdle(), which opens the mic only when the session was already armed by a
 * manual Listen press AND auto-resume is on. So an Express phrase used to OPEN a
 * conversation — plausibly the first thing a user does in a session — left the app
 * idle. The partner then answered a conversation the app was not listening to and
 * nothing was captured, with no error anywhere: the same silent-failure class as
 * the July 2026 stall and the August 2026 Listen bug.
 *
 * Selecting an OPENER has always done the right thing here (app.js: `manualListenArmed
 * = true; startFreshListening()`), and opening a conversation with "Hi" from the
 * Express Panel is the same act — the user has spoken to someone and a reply is
 * coming. So the two paths are made consistent rather than a new policy invented.
 *
 * Mid-conversation, auto-resume keeps its meaning: a user who turned it off asked to
 * control the mic themselves, and the Listen button is one tap away. Overriding an
 * explicit setting is a different decision from fixing an unreachable state.
 */
/** What the number button says: always "123" (Ken, August 23 2026).
 *
 * It used to read "1-10" whenever the partner named both ends of the scale. That is a
 * promise the button does not keep: what it opens is the composer's number PAD, not a
 * row of ten buttons, and turning a scale into ten buttons is exactly what the
 * offered_range prompt rule exists to prevent ("ten buttons reading 1 to 10 is not
 * something a person can scan mid-conversation"). The label now says what the button
 * DOES. The range itself is untouched and still reaches the model.
 *
 * Takes the offered_range straight off the engine snapshot, so the caller never has to
 * know its shape; returns '' when there is no range, which is the "draw no button" case.
 */
export function rangeLabel(range) {
    return range ? '123' : '';
}

export function captureAfterUserSpeaks({ opensConversation, armed, autoResume }) {
    if (opensConversation) return true;   // same act as selecting an opener
    return Boolean(armed && autoResume);
}

/*
 * The conversation as sent to the AI with the partner's latest words (CR-127).
 *
 * When the user spoke mid-turn ("Repeat what I said", "Ask them to repeat"), the
 * partner's turn so far was moved into the history ahead of the user's words, and is
 * then updated in place as they carry on - which is right for the screen. Sending that
 * history plus the latest words as well told the AI the partner had said the same thing
 * twice. So the moved turn is sent as it was when the user spoke, and only what the
 * partner said AFTER that follows. If nothing new can be told apart, the old request
 * is sent unchanged.
 */
/*
 * The error report's groups: the in-app list, plus any error the saved conversations
 * hold that the list does not (CR-142). One error is the same error when its time and
 * message match. Errors from before the user last cleared the list are not brought back.
 * Groups are [conversationId, [error...]], newest conversation first.
 */
export function mergeErrorGroups(inApp = [], onDisk = [], clearedAt = '') {
    const map = new Map(inApp.map(([id, errs]) => [id, errs.slice()]));
    const seen = new Set();
    for (const [, errs] of inApp) for (const e of errs) seen.add(`${e.ts}|${e.message}`);
    let added = 0;
    for (const [id, errs] of onDisk) {
        for (const e of errs) {
            const k = `${e.ts}|${e.message}`;
            if (seen.has(k)) continue;
            if (clearedAt && String(e.ts || '') <= clearedAt) continue;
            seen.add(k);
            if (!map.has(id)) map.set(id, []);
            map.get(id).push(e);
            added++;
        }
    }
    const groups = [...map.keys()].sort().reverse().map((id) => [id, map.get(id)]);
    return { groups, added };
}

/*
 * The errors a problem report carries: every one not yet sent to us in an earlier
 * report, weekly or problem (Ken, October 11 2026: "What matters is have we heard about
 * it and can we diagnose it"). `mark` is the time of the newest error already sent; the
 * weekly report and the problem report share it, so each error reaches us once.
 *
 * An error with no time of its own is dated by its conversation, whose id is the time
 * it started (UTC, "2026-10-11T19-21-06"). One that cannot be dated at all counts as
 * not yet sent: sending a duplicate is noise, dropping an error loses the only record
 * of it - the same rule as the weekly report.
 *
 * Returns { groups, newest }: newest is the mark to save once the report has gone.
 */
export function conversationIdTime(id) {
    const m = /^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})$/.exec(String(id || ''));
    return m ? `${m[1]}T${m[2]}:${m[3]}:${m[4]}Z` : '';
}

export function unreportedErrorGroups(groups = [], mark = '') {
    const out = [];
    let newest = mark || '';
    for (const [id, errs] of groups) {
        const idTime = conversationIdTime(id);
        // A time that is not a date ("?" from a record with none) counts as no time:
        // as text it sorts after every date and became a mark that hid all later errors.
        const timeOf = (e) => (e && typeof e.ts === 'string' && /^\d{4}-/.test(e.ts) ? e.ts : '') || idTime;
        const kept = (errs || []).filter((e) => {
            const when = timeOf(e);
            return !when || !mark || when > mark;
        });
        for (const e of kept) {
            const when = timeOf(e);
            if (when && when > newest) newest = when;
        }
        if (kept.length) out.push([id, kept]);
    }
    return { groups: out, newest };
}

/*
 * The conversation up to and including the last thing the other person said. Used when
 * the user taps a choice button while the partner is still explaining another choice:
 * what is being answered is their earlier question, and a request must end with the
 * partner's side (ending on the user's own words would ask the model to continue them).
 */
export function historyToLastPartnerTurn(history) {
    const base = Array.isArray(history) ? history : [];
    for (let i = base.length - 1; i >= 0; i--) {
        if (base[i] && base[i].role === 'partner') return base.slice(0, i + 1);
    }
    return [];
}

export function historyForRequest(history, partnerText, promotedIdx = -1, promotedPrefix = '') {
    const base = Array.isArray(history) ? history : [];
    const moved = promotedIdx >= 0 ? base[promotedIdx] : null;
    const prefix = String(promotedPrefix || '').trim();
    const latest = String(partnerText || '').trim();
    if (moved && moved.role === 'partner' && prefix && latest.startsWith(prefix)) {
        const rest = latest.slice(prefix.length).trim();
        if (rest) {
            const out = base.slice();
            out[promotedIdx] = { ...moved, text: prefix };
            out.push({ role: 'partner', text: rest });
            return out;
        }
    }
    return [...base, { role: 'partner', text: partnerText }];
}

/*
 * "JUST LISTENING" - how long to wait before asking the AI for a new set (Ken, December
 * 7 2026). The user is overhearing other people, so no reply is owed and there is no
 * four-second silence to beat; what matters is that a set stays up long enough to read.
 * A tester's minute with two people talking had 13 requests and 6 replaced sets.
 *
 * Returns the milliseconds to wait (0 = ask now), or null when a request is already on
 * its way: the caller asks again when it returns, using everything heard by then. A
 * pause that comes too soon is never dropped, only held until the set on screen has
 * been up for holdMs.
 */
export function justListeningWait({ now, shownAt, holdMs, busy }) {
    if (busy) return null;
    if (!shownAt) return 0;
    return Math.max(0, shownAt + holdMs - now);
}

/*
 * What `text` adds to `filed`, the words of the same turn already on record. Compared
 * word by word, ignoring capitals and punctuation, because a recognizer goes on revising
 * its last few words: "sure ta" may come back as "Sure, take your time". Text that does
 * not begin with the filed words at all is a different turn and is returned whole.
 */
export function wordsAfter(text, filed) {
    const full = String(text || '').trim();
    const have = String(filed || '').split(/\s+/).filter(Boolean);
    if (!have.length || !full) return full;
    const plain = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') || w;
    const words = full.split(/\s+/);
    let n = 0;
    while (n < have.length && n < words.length && plain(words[n]) === plain(have[n])) n++;
    return words.slice(n).join(' ');
}
