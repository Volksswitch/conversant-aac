import * as tts from './tts.js';
import * as storage from './storage.js';
import * as phrasePools from './placeholder-phrases.js';

/* Floor-holding placeholders — role-differentiated by position (Ken, June 18
 * 2026).
 *
 * Timing model (Ken, August 7 2026): placeholders are gated by PARTNER SILENCE
 * and terminated by USER SPEECH. They have nothing to do with the AI round-trip.
 * arm() is called at the silence checkpoint and schedules the first placeholder
 * initialDelay seconds later; the partner resuming aborts the ladder, a selection
 * cancels it, and the user speaking anything stops it.
 *
 * That is what this always intended, but not what it did between June 28 and
 * August 7 2026: arm() only recorded a timestamp and start() — reached only after
 * the classification returned, about 4 seconds — was what scheduled the speech,
 * waiting `initialDelay` MINUS the elapsed time. So the first placeholder actually
 * landed at max(initialDelay, round-trip), and with the old 4s default those were
 * the same moment, which hid it. The AI dependency existed for one reason: the
 * pool was split into question-flavored and neutral phrases, and you cannot know
 * which to use until the partner's action is classified. Making every phrase
 * partner-statement independent removes the question, and with it the gate.
 *
 * Why role-differentiated: a small flat pool makes two sequential placeholders sound
 * stupid — "That's interesting." right after "Hmm, interesting." even when they
 * aren't the identical string (semantic clustering). The fix is structural: the
 * first and any later placeholder do DIFFERENT jobs, so a long window progresses
 * naturally instead of echoing:
 *   - acknowledgment  ("I'm thinking about that.")    — "I heard you, I'm on it"
 *   - thinking        ("Still thinking it through.")  — "still working on it"
 * The first placeholder is drawn from `acknowledgment`, every later one from
 * `thinking`. Combined with a CAP (Settings "Maximum placeholders per turn",
 * default 2) you hear at most one acknowledgment + one thinking placeholder — never
 * two same-category placeholders back to back. After the cap we go quiet; silence
 * after "I'm thinking about that… still thinking it through" reads fine, and the
 * user still has the manual "Hold on" button.
 *
 * Two standing constraints on the phrases themselves, both load-bearing:
 *   1. PARTNER-STATEMENT INDEPENDENT — each must read correctly after a question,
 *      a statement, an assessment or a greeting, because nothing knows which it
 *      was. This is what decouples the ladder from the AI.
 *   2. Declarative and first-person — never imperative, never directed at the
 *      partner ("Let me think", "Give me a second", "One moment") — flat built-in
 *      voices make those read as curt or annoyed.
 * The pools are USER-EDITABLE (Settings -> Placeholders) and live in
 * placeholder-phrases.js, which owns the file and the defaults. They are read at
 * the moment of speaking, so an edit lands on the next phrase. start()/stop() keep
 * the signature app.js calls.
 */

let timer = null;
let active = false;
let turnCount = 0;           // placeholders spoken in the other person's current turn (role + cap)
let lastIndex = { acknowledgment: -1, thinking: -1 };
let armTime = 0;             // when the partner stopped (initial-delay clock origin)
let armed = false;           // arm() was called and start() hasn't consumed it
let exchanges = 0;           // exchanges completed in THIS conversation (see easing off)
// The utterance the ladder itself started, so stop() cancels only a placeholder and
// never the user's own statement that happens to be playing (CR-046).
let ownUtterance = null;

/* Easing off over a conversation (Ken, September 8 2026).
 *
 * Ken: "I'm concerned about the use of placeholder phrases after EVERY partner
 * turn. It begins to sound overbearing after about the third time."
 *
 * WHY EASING OFF IS RIGHT AND NOT JUST QUIETER: a placeholder does two jobs, and
 * only one of them expires. Telling the other person "I heard you, I'm working on
 * it" matters enormously in the first exchange or two, when they do not yet know
 * that a pause means the user is choosing rather than that they did not hear or
 * cannot answer. By the third exchange they have learned it, and saying it again
 * is noise. HOLDING THE FLOOR through a genuinely long silence never expires. So
 * the delay grows and the placeholder is never removed: a quick turn goes quiet
 * because the cards arrive first, and an unusually long wait still gets covered,
 * on exchange twelve as much as on exchange one.
 *
 * That is why the first placeholder is DELAYED rather than skipped, and why this
 * was chosen over playing one at random with falling odds. A person can learn a
 * rule and cannot learn a coin flip, so under randomness the very thing they are
 * meant to learn never settles - and "sometimes it speaks and sometimes it does
 * not" is a complaint nobody can explain afterwards, ourselves included.
 *
 * The growth stops after EASE_OFF_EXCHANGES so the delay cannot run away over a
 * long conversation. Four because Ken's own observation is "about the third time",
 * so being fully settled by the fourth or fifth exchange matches what he heard.
 * At the defaults that is 2 -> 4 -> 6 -> 8 -> 10 -> 10 -> 10 seconds.
 *
 * ⚠ AN EXCHANGE IS A COMMITTED USER TURN, NOT A SILENCE CHECKPOINT, and getting
 * that wrong would silence the ladder inside a single turn. arm() runs at every
 * pause in the other person's speech, and at the 0.5s silence default one turn
 * from a hesitant speaker produces several - so counting arm() calls would ease
 * off to nothing while they were still on their first sentence. app.js calls
 * noteExchange() from commitExchange(), the one choke point every user turn
 * passes through, and resetConversation() beside chime.resetConversation().
 */
const EASE_OFF_EXCHANGES = 4;

/* "Maximum per turn" means per TURN of the other person, not per pause (Ken, November
 * 13 2026).
 *
 * arm() runs at every pause in the other person's speech, and it used to start the
 * count over each time. So the maximum never applied to a turn with pauses in it, and
 * the first phrase came back 2 seconds after every one of them. Ken's iPad report:
 * seven holding phrases in about a minute, in one turn of his, with "The placeholders
 * kept firing and I couldn't complete a sentence." On an iPad with paid hearing each
 * phrase also closes the microphone for about 3 seconds, so every one cost words.
 *
 * Now the count runs for the whole turn. The first phrase still comes the initial
 * delay after a pause; once one has been said, a later pause in the same turn waits
 * the subsequent delay, and nothing more is said once the maximum is reached. The
 * other person carrying on still stops the timer (stop()), as before - it no longer
 * resets the count. The turn ends when the user says something (noteExchange for a
 * reply, endTurn for Say again, Ask them to repeat and the like), when a new turn of
 * the other person starts (endTurn in startFreshListening), or when the conversation
 * ends (resetConversation).
 */

// A user turn was committed, so the other person has now seen one more full
// exchange of how this device behaves - and their turn is over.
export function noteExchange() { exchanges++; turnCount = 0; }

// The other person's turn is over without a reply being committed - the user said
// something else (Say again, Ask them to repeat), or a new turn of theirs starts. The
// next turn gets its own holding phrases.
export function endTurn() { turnCount = 0; }

// A conversation ended or a new one started - the next person has learned nothing
// yet, so the ladder starts over at the user's initial delay.
export function resetConversation() { exchanges = 0; turnCount = 0; }

// How long to wait before the FIRST placeholder of this turn. Deliberately not
// clamped to an absolute ceiling: a user who has chosen both the longest start and
// the steepest easing off has asked for the app to go quiet, and quietly disobeying
// a setting is worse than obeying it - "Hold on" is always there to fire one by hand.
function initialDelayFor({ initialDelay, placeholderEaseOff }) {
    const step = Number(placeholderEaseOff) || 0;
    return initialDelay + step * Math.min(exchanges, EASE_OFF_EXCHANGES);
}

// This turn has had as many as the user allows (-1 = no limit; 0 is handled apart).
function capReached({ maxPlaceholders }) {
    return maxPlaceholders >= 1 && turnCount >= maxPlaceholders;
}

// How long to wait before the next phrase of this turn: the initial delay before the
// first, the subsequent delay before any later one - after whichever pause.
function delayForNext(settings) {
    return turnCount === 0 ? initialDelayFor(settings) : settings.subsequentDelay;
}
// A gate the app sets so a placeholder never speaks OVER the user's own statement
// (a spoken command / response / Express phrase). Pressing a speaking button must
// abort placeholders instantly (Ken, July 2026) — this is the hard backstop even
// if a stray scheduled placeholder fires while the user's TTS is playing.
let userSpeaking = () => false;
export function setUserSpeakingGate(fn) { userSpeaking = typeof fn === 'function' ? fn : () => false; }

// QUIET: the user is only listening to other people talk ("Just listening", Ken,
// December 7 2026), so nothing is owed and no holding phrase may start. A holding phrase
// says "I heard you and I'm working on it", which spoken into somebody else's
// conversation is an interruption. Turning it on ends the ladder; arm() and start() do
// nothing while it is on. "Hold on" (phraseOnDemand) is the user acting and is not
// affected. Turning it off starts nothing: the next pause does.
let quiet = false;
export function setQuiet(on) {
    quiet = !!on;
    if (quiet) stop();
}
export function isQuiet() { return quiet; }

// Told when a placeholder is actually about to be spoken, with its position in the
// ladder. Reporting only — the app uses it to count how often the floor-holding
// phrases are heard, which is otherwise invisible and is the number behind "do
// partners tire of them". Deliberately a notification and not a gate: nothing it
// does may change whether the phrase is said.
let onSpoken = () => {};
export function setOnSpoken(fn) { onSpoken = typeof fn === 'function' ? fn : () => {}; }

// Read the user's pools, dropping blank entries.
//
// Blanks are kept by the model because the editor needs an empty row to type into;
// they must be dropped HERE, at the point of speaking, or a half-finished edit
// becomes a moment of silence exactly where a floor-holder was expected. If the
// user has emptied a pool outright, fall back to the other one rather than going
// quiet — an acknowledgment in place of a "still thinking" reads fine, whereas
// nothing at all is the failure this whole ladder exists to prevent.
function readPools() {
    const p = phrasePools.getPools();
    const clean = (list) => list.map((s) => String(s || '').trim()).filter(Boolean);
    const acknowledgment = clean(p.acknowledgment);
    const thinking = clean(p.thinking);
    if (!acknowledgment.length && !thinking.length) return null;
    return {
        acknowledgment: acknowledgment.length ? acknowledgment : thinking.slice(),
        thinking: thinking.length ? thinking : acknowledgment.slice(),
    };
}

// Pick from a list, avoiding the immediately-previous phrase for that key.
function pick(list, key) {
    if (!list || !list.length) return null;
    if (list.length === 1) { lastIndex[key] = 0; return list[0]; }
    let index;
    do {
        index = Math.floor(Math.random() * list.length);
    } while (index === lastIndex[key]);
    lastIndex[key] = index;
    return list[index];
}

/**
 * The phrase the "Hold on" button says: a placeholder the user fires themselves.
 *
 * ⚠ IT DRAWS FROM THE SAME POOL AND SHARES THE SAME no-repeat STATE (Ken, comment 76:
 * "The Hold on phrase appears to be a special case of a placeholder statement... it
 * should simply pull from the placeholder list and obey the placeholder requirement
 * that the same statement can't be made twice in a row"). Sharing `lastIndex` is the
 * load-bearing half: with its own state, Hold on could repeat the phrase the app had
 * just spoken by itself, which is the one thing the no-repeat rule exists to prevent -
 * and pressing the button is exactly the moment an automatic phrase has just played.
 *
 * It takes from the THINKING pool rather than the acknowledgment one because of what
 * the two mean. Acknowledgment is the "I heard you, I'm on it" said right after the
 * other person stops; Hold on is pressed when the user is already working on a reply
 * and needs longer, which is what the thinking pool says.
 *
 * Returns the phrase for the caller to speak, so the app owns speaking. It does NOT
 * own a transcript entry: a phrase from this pool is not recorded whoever asked for
 * it, and app.js shows it on the same now-playing line, in the same type, for the
 * same length of time as one the ladder spoke by itself (Ken, August 27 2026).
 *
 * The one deliberate difference from the ladder is the per-turn CAP, which this
 * ignores. The cap exists to stop the app filling a pause over and over by itself;
 * applying it to a button the user pressed would make that button silently dead,
 * which is the one outcome that is never acceptable.
 */
export function phraseOnDemand() {
    const pools = readPools();
    if (!pools) return null;
    return pick(pools.thinking, 'thinking');
}

// Called at the silence checkpoint (partner stopped). SCHEDULES the first
// placeholder here, initialDelay after the pause, using the neutral acknowledgment.
//
// It no longer waits for the AI's classification (Ken, August 7 2026), because
// waiting made the setting inert: start() is only reached once the round-trip
// returns — about 4 seconds — so the old `initialDelay - elapsed` remainder was
// already <= 0 and the first placeholder fired on arrival no matter what the user
// had set. Lowering the default from 4s to 2s would have changed nothing. Firing
// on the timer is the only way a 2s setting produces a 2s placeholder when the AI
// takes 4s, which is the whole point of a floor-holder.
//
// Speaking without knowing the turn type is safe because every acknowledgment
// phrase is partner-statement independent (see placeholder-phrases.js). The one turn that
// warrants no placeholder at all — a repair-initiator ("What?") — is only
// identifiable from the classification, so on a slow round-trip one acknowledgment
// can precede the re-speak; app.js stops the ladder as soon as it knows. A mild
// redundancy on one turn type, against silence for the whole round-trip on every
// other one.
export function arm() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (quiet) { active = false; armed = false; return; }
    armed = true;
    armTime = Date.now();
    // Neither the count nor lastIndex is reset here. The count runs for the whole
    // turn (see "per TURN" above), and lastIndex is what stops the same phrase being
    // said twice in a row (CR-148): a pause is not a reason to forget either.
    const settings = storage.loadPlaceholderSettings();
    // 0 = the user wants no placeholders at all (they read as artificial); and a turn
    // that has had its maximum gets no more, however many pauses it has.
    if (settings.maxPlaceholders === 0 || capReached(settings)) { active = false; return; }
    active = true;
    timer = setTimeout(speakNext, Math.max(0, delayForNext(settings) * 1000));
}

// Called once the classification is back and the turn warrants placeholders.
// Normally a NO-OP that just consumes the armed flag: arm() has already scheduled
// (and may already have spoken) the first placeholder, and since every phrase is
// partner-statement independent there is nothing about the turn type left to
// decide. It stays because app.js's contract is arm-then-start-or-stop, and
// because the defensive path below still has to work if start() is ever reached
// without a preceding arm().
export async function start() {
    const settings = storage.loadPlaceholderSettings();
    const { maxPlaceholders } = settings;
    // 0 = the user wants no placeholders at all (they read as artificial).
    if (maxPlaceholders === 0 || quiet) { stop(); return; }
    if (active) { armed = false; return; }   // arm() is already driving the ladder
    // A turn that has had its maximum: arm() scheduled nothing on purpose, and this
    // confirm must not schedule one behind its back.
    if (capReached(settings)) { armed = false; return; }
    // Defensive: start() without a preceding arm(). Measure the remainder from the
    // pause if we have one, else from now. The count and lastIndex are kept (see arm).
    if (timer) { clearTimeout(timer); timer = null; }
    const base = armed ? armTime : Date.now();
    armed = false;
    active = true;
    timer = setTimeout(speakNext, Math.max(0, delayForNext(settings) * 1000 - (Date.now() - base)));
}

/* Is one of the ladder's own phrases being spoken right now? Read by the Listen
 * button, which waits for the phrase to finish before closing the microphone. */
export function isPlaying() {
    return ownUtterance !== null && ownUtterance === tts.currentUtterance() && tts.isSpeaking();
}

export function stop() {
    active = false;
    armed = false;
    if (timer) {
        clearTimeout(timer);
        timer = null;
    }
    // ⚠ A PHRASE ALREADY PLAYING IS LEFT TO FINISH (Ken, October 9 2026): "one phrase
    // stepped on by another makes both difficult to understand." Stopping ends the
    // ladder, so no further phrase starts; the user's own statement waits for this one
    // (whenDone, read by app.js). ownUtterance is kept so isPlaying() stays true until
    // it ends. Callers that must silence everything (End conversation, pausing
    // practice) call tts.cancel() themselves.
}

/* Resolves when the phrase the ladder is speaking has finished, or after `capMs` if
 * it never reports an end, so a stuck phrase cannot hold up the user's words. */
export function whenDone(capMs = 4000) {
    if (!isPlaying()) return Promise.resolve();
    const started = Date.now();
    return new Promise((resolve) => {
        const check = () => {
            if (!isPlaying() || Date.now() - started >= capMs) resolve();
            else setTimeout(check, 50);
        };
        setTimeout(check, 50);
    });
}

async function speakNext() {
    if (!active) return;
    // The app is out of sight (Home Screen, locked screen): it is not listening either,
    // and on an iPhone the phrases went on being said (Ken, December 26 2026). The next
    // pause after coming back starts them again.
    if (typeof document !== 'undefined' && document.hidden) { stop(); return; }
    // Read the pools at the moment of speaking rather than caching them at arm().
    // They are user-editable now, so an edit made in Settings takes effect on the
    // very next phrase instead of at the next reload.
    const pools = readPools();
    if (!active || !pools) return;
    // Never speak over the user's own statement (a spoken button). If one is
    // playing right now, try again after the normal interval rather than barging
    // in and cancelling it. No await between here and tts.speak below, so this one
    // check holds until we actually speak.
    if (userSpeaking()) { scheduleNext(); return; }
    // Role by position in the turn: the first placeholder acknowledges, later ones
    // say "still thinking" - also after a pause, since the turn has already been
    // acknowledged. Both pools are partner-statement independent, so neither needs
    // to know what kind of turn this was.
    const phrase = turnCount === 0
        ? pick(pools.acknowledgment, 'acknowledgment')
        : pick(pools.thinking, 'thinking');
    turnCount++;
    if (phrase) {
        // ⚠ THE TEXT GOES WITH IT, not only the count. This is a sentence said ALOUD
        // in the user's own voice, which the other person heard - so a record of the
        // conversation that leaves it out is a record with the app's own speech missing
        // from it (Ken, September 10 2026, asking whether a conversation can be
        // recreated to the second). The count alone could never do that.
        try { onSpoken({ n: turnCount, text: phrase }); } catch { /* reporting must never stop the phrase */ }
        const speaking = tts.speak(phrase);
        ownUtterance = tts.currentUtterance();
        await speaking;
    }
    if (!active) return;
    // Cap: no more once this TURN has had maxPlaceholders. -1 = no limit (0 = none is
    // handled in arm(), which never schedules a first placeholder).
    if (capReached(storage.loadPlaceholderSettings())) return;
    scheduleNext();
}

function scheduleNext() {
    const { subsequentDelay } = storage.loadPlaceholderSettings();
    timer = setTimeout(speakNext, subsequentDelay * 1000);
}
