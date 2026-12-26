import * as platform from './platform.js';
import * as deepgram from './stt-deepgram.js';
import * as azure from './stt-azure.js';
import * as sttRest from './stt-rest.js';
import { STT_PROVIDERS } from './speech-catalog.js';
import * as audioSession from './audio-session.js';
import * as micCheck from './mic-check.js';
import * as audioClock from './audio-clock.js';

let recognition = null;
// A non-browser capture backend (Deepgram or Azure), or null when using the built-in
// recognizer. Only one is ever active.
let externalSource = null;
// Which one heard the partner — recorded against each turn in the conversation log,
// so a replay or a critique knows what produced the transcript it is reading.
let backend = 'browser';
export function currentBackend() { return backend; }
// Per-platform recognition tuning (see platform.js). Defaults are the desktop
// values; init() replaces them with the platform's.
let speechCfg = { continuous: true, restartDelayMs: 0, guardVisibility: false };
// Set when recognition was stopped because the page went into the background,
// NOT because the user stopped listening. Distinguishing the two matters:
// listeningIntent must stay true so we resume on return, but onend must not
// restart while we are deliberately suspended, or it fights the guard.
let suspendedForHidden = false;
// ⚠ ON AN iPAD THE MICROPHONE IS CLOSED WHILE THE APP SPEAKS (Ken, November 13 2026).
// With it open, an iPad either plays the app's voice like a phone call (call
// processing on) or at about half volume (off), and no boost recovered it; the
// holding phrases are what the partner hears while the user chooses, so they have to
// be heard. Closing the microphone for the length of a phrase plays it at full volume
// and full quality, and the microphone cannot hear the app's own voice at all.
// What it costs, accepted by Ken: anything the partner says while a phrase plays is
// not heard, and reopening takes a moment.
// ⚠ IT IS INVISIBLE (Ken): the Listen button stays lit and no "listen off/on" is
// reported, so the statuses the source sends while it is closed for this are not
// passed on. The user's intent to listen is untouched throughout.
let pausedForSpeech = false;     // closed for the app's own speech; reopen when it ends
let resumingForSpeech = false;   // reopening after it; its 'listening' is not news
// The reopen waits one turn of the event loop after the speech ends, so a stop in the
// same moment - End conversation cancels the speech and then stops listening - cancels
// it before the microphone is asked for (problem 4b of the November 13 2026 findings).
let reopenTimer = null;
// What this module last told the app: 'listening' passed on, and no stop since. The
// reopen's 'listening' is only hidden when the app already shows listening (problem 2),
// and a stop always leaves the app showing it off (problem 1).
let appShowsListening = false;
// Records the microphone closing and reopening for speech in the saved conversation,
// which the screen deliberately never shows (set by init; see recordMicEvent).
let onMicEvent = null;
/*
 * The options init() was called with, kept so the hearing service can be changed
 * without the caller re-supplying every callback — see setSource().
 */
let initOpts = null;
/*
 * ⚠ THE VISIBILITY GUARD IS REGISTERED ONCE PER PAGE, NOT ONCE PER init().
 *
 * It used to sit inside init(), which was safe only while init() ran exactly once at
 * startup. setSource() re-runs it, and a second listener would suspend and resume the
 * microphone twice on every trip to the home screen. The listener reads live module
 * state, so the first one keeps working across a rebuild.
 */
let visibilityGuarded = false;
let onTranscript = null;
let onSilencePeriod = null;
let onStatusChange = null;
let onPartnerActivity = null;   // fired when genuine (non-echo) partner speech arrives
let accumulatedText = '';
let segments = [];          // each finalized statement, in order (accumulatedText = joinParts(segments))
let currentInterim = '';
let silenceTimer = null;
let silenceThreshold = 2000;
let listeningIntent = false;

/*
 * What listening actually DID, for a problem report.
 *
 * The failure this exists for is silent by construction: if the recognizer stops
 * when the page is backgrounded, the app goes on showing a lit microphone and simply
 * hears nothing - the user finds out when the other person's words never appear, and
 * has no way to describe what happened. The iPad has a guard for exactly that; no
 * other platform does, because nowhere else was it known to happen. A phone or tablet
 * is backgrounded constantly, so it is worth knowing rather than assuming.
 *
 * Counts and timings only - never words. Same rule as every other diagnostic here.
 */
const listenStats = {
    sessions: 0,          // recognition.start() calls - a restart loop shows up here
    restartsWhileHidden: 0,
    backgrounded: 0,      // times the page was hidden WHILE the user meant to listen
    resultsAfterReturn: 0,// results heard after coming back - 0 is the bad answer
    returnedToForeground: 0,
    errors: {},           // by kind, including the ones onerror deliberately ignores
};
function noteListen(key) { listenStats[key] = (listenStats[key] || 0) + 1; }

/*
 * THE STEPS OF HEARING, COUNTED, so a problem report can say where hearing breaks
 * (Ken, November 22 2026, with a beta tester whose device could not hear anyone). The
 * counts already kept said what the microphone and the service did; these add the two
 * ends: whether Listen was ever asked for, and whether words came back - and if they
 * did, whether the app threw them away as its own voice. Counts only, never words.
 * They cover THIS SESSION, since the app was opened, which the report says.
 */
const sessionStartedAt = Date.now();
const hearStats = {
    listenRequests: 0,    // startListening / resumeListening calls
    noSource: 0,          // ...of those, with nothing set up to listen (init never ran)
    sourceErrors: {},     // errors that ended a listening run, by kind
    deliveries: 0,        // pieces of text the recognizer or service sent
    echoDropped: 0,       // ...of those, taken to be the app's own voice and dropped
    partnerHeard: 0,      // ...of those, kept as the other person's words
};

/** The counts above plus what is listening now, for listening-diagnosis.js. */
export function listeningFacts() {
    return {
        sessionStartedAt,
        backend,
        listeningNow: listeningIntent,
        sessions: listenStats.sessions,
        recognizerErrors: { ...listenStats.errors },
        backgrounded: listenStats.backgrounded,
        heardAfterReturn: listenStats.resultsAfterReturn,
        runsThatHeard: firstHeardMs.length,
        ...hearStats,
        sourceErrors: { ...hearStats.sourceErrors },
    };
}

// How long from opening the microphone to the FIRST thing heard, per listening run.
// Ken's question - "the microphone is slow to turn on" - and it is not answerable by
// eye, because the delay is partly the recognizer starting and partly the person not
// having said anything yet. Recorded only for a run that DID hear something, so a
// long quiet stretch cannot be mistaken for a slow start.
let openedAt = 0;
let heardThisRun = false;
const firstHeardMs = [];

export function listenTimings() {
    if (!firstHeardMs.length) return 'no runs heard anything yet';
    const sorted = [...firstHeardMs].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    return `firstHeardMs median=${median} min=${sorted[0]} max=${sorted[sorted.length - 1]} ` +
           `over ${sorted.length} run(s)`;
}

export function listenActivity() {
    const e = Object.entries(listenStats.errors).map(([k, n]) => `${k}x${n}`).join(',') || 'none';
    return `sessions=${listenStats.sessions} backgrounded=${listenStats.backgrounded} ` +
           `restartsWhileHidden=${listenStats.restartsWhileHidden} ` +
           `returns=${listenStats.returnedToForeground} heardAfterReturn=${listenStats.resultsAfterReturn} ` +
           `errors=${e}`;
}

// Watch visibility on EVERY platform, for the record only. This does not change
// behaviour anywhere - the iPad's guard is separate and untouched - it just means a
// report can say whether the app was backgrounded and whether it heard anything
// afterwards, instead of leaving that to be guessed at.
if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
        if (!listeningIntent) return;
        if (document.hidden) noteListen('backgrounded');
        else noteListen('returnedToForeground');
    });
}
// Echo filtering. While the app speaks (placeholder ladder, prompts), the mic would
// otherwise capture our own TTS, treat it as partner speech, append it to
// accumulatedText and renew the silence timer — restarting the placeholder ladder
// and abandoning the in-flight response generation. We do NOT mute the mic
// (that would also drop a partner who talks over us). Instead we keep a list of
// phrases the app is currently speaking and discard any captured segment that
// matches one — only genuinely new partner content renews the turn. Each phrase
// stays active for a tail window past the end of speech to cover recognition
// lag and the trailing audio.
const activePhrases = [];      // [{ text: <normalized>, tokens: <string[]>, expires: <ms epoch|Infinity> }]
// Two separate windows after the app stops speaking (Ken, July 13 2026):
//  - ECHO_TAIL_MS: the checkpoint gate (speechActive) — kept short so a genuine
//    partner reply right after we speak isn't delayed.
//  - ECHO_MATCH_MS: how long a spoken phrase stays MATCHABLE for excision — kept
//    longer because the cloud recognizer often returns our echo a couple seconds
//    late (after the tail), and if the phrase has already expired the late echo
//    slips through and pollutes the partner turn.
const ECHO_TAIL_MS = 1500;
const ECHO_MATCH_MS = 4000;

// Trigger-level guard against the TTS feedback loop (Ken, June 18 2026). The
// content filter (isEcho) drops captured segments that MATCH what we're saying,
// but the recognizer often mis-hears our own playback (drops/adds a word) so the
// echo slips past, renews the silence timer and re-fires generation — the
// runaway loop (stack grows, options flicker). Content matching can't be made
// robust against mis-transcription, so we also gate at the trigger: while the
// app itself is speaking (and for the echo tail after), captured audio does NOT
// reset the silence timer and the checkpoint does NOT fire. The mic stays on and
// non-echo content still accumulates into the transcript; it just can't drive a
// generation checkpoint while WE are the ones making noise. A genuine partner
// turn fires normally once the app falls quiet.
let appSpeaking = false;       // true between noteSpokenStart and noteSpokenEnd
let speechSettleUntil = 0;     // ms epoch the tail window after speech ends

function speechActive() {
    return appSpeaking || Date.now() < speechSettleUntil;
}

/*
 * PARTNER WORDS HEARD WHILE THE APP WAS TALKING (CR-050). The trigger-level guard
 * above stops them arming a checkpoint, which is right while we speak - but nothing
 * looked again once we stopped, so a short addition said over a placeholder ("Or maybe
 * some tea instead") never got fresh suggestions. So: note it, and once the tail has
 * passed, arm ONE checkpoint for it.
 *
 * ⚠ THE RUNAWAY LOOP IS WHAT THIS MUST NOT BRING BACK. A mis-heard echo of our own
 * phrase could otherwise arm a checkpoint, whose placeholder is mis-heard again, and
 * so on. Two guards: only text with at least two words that resemble NONE of the
 * words we were saying counts, and at most one deferred checkpoint per utterance.
 */
let heardDuringSpeech = false;
let deferredUsedThisUtterance = false;

function novelWordCount(transcript) {
    const words = normalizeForEcho(transcript || '').split(' ').filter(Boolean);
    const ours = activePhrases.flatMap((p) => p.tokens);
    return words.filter((w) => !ours.some((o) => tokensSimilar(w, o))).length;
}

// Join finalized segments (and/or the in-progress interim) with single spaces. The
// recognizer returns each segment WITHOUT a separating space, so "Good morning."
// + "How are you?" would otherwise concatenate into "Good morning.How are you?"
// (Ken, July 13 2026). Trims each part and drops empties so there are no doubles.
function joinParts(parts) {
    return parts.map((s) => (s || '').trim()).filter(Boolean).join(' ');
}

export function isSupported() {
    return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
}

export function setSilenceThreshold(seconds) {
    silenceThreshold = seconds * 1000;
}

// Normalize for echo comparison: lowercase, strip punctuation, collapse runs of
// whitespace. So "Give me a second." and a recognizer's "give me a second"
// match.
function normalizeForEcho(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

// Which devices close the microphone while the app speaks. Replaceable for tests only:
// platform.js reads the device once, when it loads.
let ipadCheck = () => platform.isIOS();
export function _setIpadCheckForTest(fn) { ipadCheck = fn; }

// Every status this module passes to the app goes through here, so appShowsListening
// always matches what the app was told.
function report(status, detail) {
    if (status === 'listening') appShowsListening = true;
    else if (status === 'stopped' || status === 'idle' || status === 'error') appShowsListening = false;
    if (onStatusChange) onStatusChange(status, detail);
}

// A quiet entry in the saved conversation (November 13 2026 findings, item 9): the
// screen does not show the microphone closing for speech (Ken's decision), so without
// this the file could not say when the partner could and could not be heard.
function recordMicEvent(kind) {
    try { if (onMicEvent) onMicEvent(kind); } catch { /* a record must never break listening */ }
}

function cancelReopen() {
    if (reopenTimer) { clearTimeout(reopenTimer); reopenTimer = null; }
}

// The source has the microphone, or is waiting for it.
function sourceBusy() {
    try {
        if (!externalSource.isRunning || externalSource.isRunning()) return true;
        return !!(externalSource.isStarting && externalSource.isStarting());
    } catch { return false; }
}

/*
 * NEVER RECORD AND PLAY AT THE SAME MOMENT ON AN iPHONE (Ken's iPhone test, December 26
 * 2026). Three failures were one collision:
 *   - Paid hearing: a reply tapped 0.3 s after a holding phrase ended, while the
 *     microphone was still reopening. The app switched to playback with the microphone
 *     request still out; the audio clock stopped, the paid voice failed, and the device
 *     voice hung after it. Nothing was heard for 12 seconds.
 *   - The iPhone's own hearing: a reply began while the phone was still leaving
 *     recording, so it was quiet at first and full volume by the end.
 *   - The iPhone's own hearing AND own voice: a holding phrase started while the phone
 *     was recording hung every time (3 of 3).
 *
 * tts.js calls beforeSound() just before any sound starts. It returns null when there
 * is nothing to wait for, which is every other device and nearly every sentence on an
 * iPad, or a promise that settles when the microphone is out of the way. Always capped:
 * a wait must never cost the user their words.
 *
 * Paid hearing is covered on an iPhone and an iPad, which share that code. The device's
 * own hearing only on an iPhone: an iPad's was never reported to do either.
 */
let iphoneCheck = () => platform.isIPhone();
export function _setIphoneCheckForTest(fn) { iphoneCheck = fn; }

let recognizerRunning = false;   // the device's own recognizer, between start and end
let deviceVoiceSounding = false; // the device's own voice is speaking, or about to
const MIC_FREE_CAP_MS = 2500;
const SETTLE_PAID_MS = 150;
const SETTLE_OWN_MS = 300;
const pauseFor = (ms) => new Promise((r) => setTimeout(r, ms));

function sourceStarting() {
    try { return !!(externalSource && externalSource.isStarting && externalSource.isStarting()); } catch { return false; }
}

/** Is a paid service's microphone still being opened? The audio monitor must leave the
 *  listening audio alone then: Listen is not lit yet, but it is in use (app.js). */
export function isOpening() { return sourceStarting(); }

async function waitUntil(done, capMs) {
    const started = Date.now();
    while (!done() && Date.now() - started < capMs) await pauseFor(25);
}

// Paid listening has stopped, so the audio goes to playback - but not while a microphone
// request is still out: changing it under the request is what stopped the clock.
function toPlayback() {
    let ios = false;
    try { ios = ipadCheck(); } catch { /* treat as not one */ }
    if (!ios || !sourceStarting()) { audioSession.forSpeaking(); return; }
    waitUntil(() => !sourceStarting(), 30000).then(() => {
        if (!sourceBusy() && (!listeningIntent || pausedForSpeech || suspendedForHidden)) audioSession.forSpeaking();
    });
}

function startRecognizer(rec = recognition) {
    try { rec.start(); recognizerRunning = true; } catch { /* already started */ }
}

/** Called by tts.js before a sound. `device`: it will be the device's own voice. */
export function beforeSound({ device = false } = {}) {
    if (externalSource) {
        try { if (!ipadCheck()) return null; } catch { return null; }
        if (!sourceStarting()) return null;
        return waitUntil(() => !sourceStarting(), MIC_FREE_CAP_MS).then(() => {
            if (!sourceBusy()) audioSession.forSpeaking();
            return pauseFor(SETTLE_PAID_MS);
        });
    }
    try { if (!recognition || !iphoneCheck()) return null; } catch { return null; }
    if (device) {
        deviceVoiceSounding = true;
        if (listeningIntent && !suspendedForHidden && !pausedForSpeech) {
            // stop(), not abort(): the words in progress still come back as a result.
            pausedForSpeech = true;
            try { recognition.stop(); } catch { /* not running */ }
            recordMicEvent('mic closed for speech');
        }
    }
    // A paid voice over the phone's own hearing plays fine while it stays on.
    if (!recognizerRunning || (listeningIntent && !pausedForSpeech)) return null;
    return waitUntil(() => !recognizerRunning, MIC_FREE_CAP_MS).then(() => {
        recognizerRunning = false;   // an iPhone does not always report the end
        return pauseFor(SETTLE_OWN_MS);
    });
}

/*
 * BACK FROM THE HOME SCREEN OR A LOCKED SCREEN (same test). The microphone reopened by
 * itself and Listen lit, but the listening audio's clock had stopped, so nothing was
 * ever heard; and only a tap can start new audio. So if a paid microphone reopened on
 * return brings no sound, listening is turned off and its audio thrown away: the button
 * tells the truth, and the next Listen tap makes new audio and works. A device whose
 * audio comes back is left alone, listening.
 */
const RETURN_SILENT_MS = 1500;
async function checkReturn(token) {
    const started = Date.now();
    let openSince = 0;
    while (Date.now() - started < 10000) {
        await pauseFor(100);
        if (token !== openToken || !listeningIntent || suspendedForHidden || !externalSource) return;
        if (micCheck.framesThisRun() > 0) return;             // it can hear
        let open = false;
        try { open = externalSource.isRunning(); } catch { /* not open */ }
        if (!open) { openSince = 0; continue; }
        if (!openSince) openSince = Date.now();
        if (Date.now() - openSince < RETURN_SILENT_MS) continue;
        recordMicEvent('no sound after coming back');
        stopListening();
        audioSession.discardCapture();
        return;
    }
}

function canPauseForSpeech() {
    if (!externalSource || !listeningIntent || suspendedForHidden || pausedForSpeech) return false;
    try { if (!ipadCheck()) return false; } catch { return false; }
    // ⚠ A START STILL WAITING FOR THE MICROPHONE COUNTS (problem 5 of the November 13
    // 2026 findings). Hold on, Say again or Ask them to repeat tapped during a holding
    // phrase speaks half a second after it ends, and the reopen is often still waiting
    // then. Only a RUNNING source used to be closed, so the reopen finished part-way
    // through the user's phrase and the phrase played with the microphone open.
    return sourceBusy();
}

function pauseForSpeech() {
    if (!canPauseForSpeech()) return;
    const wasRunning = (() => {
        try { return !externalSource.isRunning || externalSource.isRunning(); } catch { return false; }
    })();
    pausedForSpeech = true;
    resumingForSpeech = false;
    commitPendingInterim();          // keep what was on screen, as any stop does
    // pause(), not stop(): the phrase-at-a-time services keep the sentence the partner
    // was saying and anything still on its way back (problem 3).
    try { (externalSource.pause || externalSource.stop).call(externalSource); } catch { /* not running */ }
    toPlayback();                    // full volume while the app talks
    if (wasRunning && appShowsListening) recordMicEvent('mic closed for speech');
}

function resumeAfterSpeech() {
    if (!pausedForSpeech || reopenTimer) return;
    reopenTimer = setTimeout(reopenAfterSpeech, 0);
}

function reopenAfterSpeech() {
    reopenTimer = null;
    // Stopped, or sent to the background, in the meantime: nothing to reopen. Another
    // phrase began: stay closed, and its end reopens.
    if (!pausedForSpeech || appSpeaking) return;
    pausedForSpeech = false;
    if (!listeningIntent || suspendedForHidden) return;
    if (!externalSource) {
        // The iPhone's own hearing, closed for its own voice (beforeSound). If its stop
        // has not finished, onend restarts it as after any other end.
        if (!recognition) return;
        recordMicEvent('mic reopened after speech');
        if (recognizerRunning) return;
        noteListen('sessions');
        startRecognizer();
        return;
    }
    resumingForSpeech = true;
    micCheck.noteReopenAfterSpeech();
    micCheck.noteAsked({ kind: 'after speech' });
    audioSession.forListening();
    try { externalSource.start(); } catch { resumingForSpeech = false; }
}

/** Is the microphone closed right now for the app's own speech (iPad, paid hearing)? */
export function isClosedForSpeech() {
    return pausedForSpeech;
}

// Wired to tts speaking-state in app.js. noteSpokenStart(text) registers a
// phrase the app is now speaking; noteSpokenEnd() lets the active phrases
// expire after a tail window (they stay matchable until then).
export function noteSpokenStart(text) {
    appSpeaking = true;
    cancelReopen();                  // closed already, and staying closed for this one
    pauseForSpeech();
    deferredUsedThisUtterance = false;
    const norm = normalizeForEcho(text || '');
    if (!norm) return;
    // While speaking, the phrase never expires; noteSpokenEnd sets the deadline.
    // Pre-tokenize for the fuzzy slice matcher (isEcho).
    activePhrases.push({ text: norm, tokens: norm.split(' '), expires: Infinity });
}

export function noteSpokenEnd() {
    appSpeaking = false;
    deviceVoiceSounding = false;
    resumeAfterSpeech();
    speechSettleUntil = Date.now() + ECHO_TAIL_MS;      // checkpoint gate — short
    const deadline = Date.now() + ECHO_MATCH_MS;        // matchable window — longer
    for (const p of activePhrases) {
        if (p.expires === Infinity) p.expires = deadline;
    }
    // Partner words that arrived while we spoke get their checkpoint now (CR-050).
    setTimeout(() => {
        if (!heardDuringSpeech || !listeningIntent || speechActive() || deferredUsedThisUtterance) return;
        heardDuringSpeech = false;
        deferredUsedThisUtterance = true;
        resetSilenceTimer(false);
        if (onPartnerActivity) onPartnerActivity();
    }, ECHO_TAIL_MS + 10);
}

// Levenshtein distance, only meaningful for the small threshold we compare against
// (early-out when the lengths differ by more than 2 — too far for a mis-hearing).
function editDistance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
    for (let j = 1; j <= b.length; j++) {
        let prev = dp[0];
        dp[0] = j;
        for (let i = 1; i <= a.length; i++) {
            const tmp = dp[i];
            dp[i] = Math.min(dp[i] + 1, dp[i - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
            prev = tmp;
        }
    }
    return dp[a.length];
}

// Two tokens are "similar" if equal or a short mis-hearing apart — the recognizer
// swaps a vowel/consonant on our own playback ("still" → "steel"). Allow up to 2
// edits for words of length >= 4, 1 for length 3; short words must match exactly
// (too easy to collide otherwise).
function tokensSimilar(a, b) {
    if (a === b) return true;
    const minLen = Math.min(a.length, b.length);
    if (minLen < 3) return false;
    return editDistance(a, b) <= (minLen >= 4 ? 2 : 1);
}

// Is `needle` (tokens) a fuzzy CONTIGUOUS slice of `haystack` (tokens)? Slides the
// needle across the haystack; a window matches if at most ~1 token per 3 differs
// (a mis-heard word). This is what catches a partial echo — a suffix or middle
// slice of what we said, e.g. the recognizer returns only "had some time to relax"
// out of a longer response — which exact/prefix matching missed entirely.
function fuzzySlice(haystack, needle) {
    const nn = needle.length, hn = haystack.length;
    if (nn === 0 || nn > hn) return false;
    const maxMiss = Math.floor(nn / 3);
    for (let start = 0; start + nn <= hn; start++) {
        let miss = 0, ok = true;
        for (let k = 0; k < nn; k++) {
            if (!tokensSimilar(haystack[start + k], needle[k]) && ++miss > maxMiss) { ok = false; break; }
        }
        if (ok) return true;
    }
    return false;
}

// A captured segment is echo if, after normalizing, it matches an active spoken
// phrase. Empty-after-normalize segments (pure punctuation/noise) are treated
// as echo too. Expired phrases are pruned here.
//
// Matching, in increasing risk:
//   - exact:  the segment IS the phrase.
//   - prefix: the segment is a leading (sub-word) slice of the phrase — the
//             recognizer's interim results build up as a growing prefix ("give",
//             "give me", "give me a", …) of what we're saying.
//   - slice:  the segment fuzzily matches a CONTIGUOUS run of tokens ANYWHERE in
//             the phrase — a suffix or middle slice of our playback, tolerant of a
//             mis-heard word ("still"→"steel"). This catches the partial/lagged
//             echoes exact/prefix missed (Ken, July 13 2026). Multi-word only.
//   - embed:  our phrase fuzzily appears inside a longer captured segment — the
//             recognizer merged our playback with adjacent noise. Multi-word only,
//             so a short common token can't swallow real partner speech.
function isEcho(transcript, isFinal = false) {
    const now = Date.now();
    for (let i = activePhrases.length - 1; i >= 0; i--) {
        if (activePhrases[i].expires < now) activePhrases.splice(i, 1);
    }
    if (activePhrases.length === 0) return false;
    const t = normalizeForEcho(transcript);
    if (!t) return true;
    const segTokens = t.split(' ');
    const multiWord = segTokens.length >= 2;
    return activePhrases.some(({ text: p, tokens: pTokens }) => {
        if (p === t) return true;                                       // exact
        // An interim grows letter by letter ("giv", "give me"), so any prefix of our
        // phrase is our echo. A SETTLED result is a whole word, and only matches at a
        // word boundary: a partner's "No." is not the start of our "Nothing much"
        // (CR-159).
        if (isFinal ? p.startsWith(t + ' ') : p.startsWith(t)) return true;
        if (multiWord && fuzzySlice(pTokens, segTokens)) return true;  // echo is a slice of our phrase
        if (pTokens.length >= 2 && fuzzySlice(segTokens, pTokens)) return true; // our phrase inside a longer segment
        return false;
    });
}

/*
 * Does this settled text RE-SEND the last one rather than continue it?
 *
 * Measured on an Android tablet and phone (Chrome, August 31 2026): the recognizer
 * hands over the whole utterance-so-far on every update, so one sentence arrives as
 * a ladder of growing prefixes — "this" / "this is" / "this is a" / "this is a test"
 * — and filing each rung as its own statement produced
 *   "this this is this is a this is a test"
 * in the partner's turn, in the transcript, and in what was sent to the AI.
 * (Two mechanisms fit the captured data equally well: every rung marked final, or
 * the session ending and restarting between rungs so the flush in onend commits
 * each one. This rule neutralizes both, which is why it is not written against
 * either.)
 *
 * The rule: when settled text begins with the statement already recorded, it is a
 * fuller version of that statement, so it REPLACES it instead of being appended.
 * The ladder above collapses back to "this is a test".
 *
 * Deliberately UNCONDITIONAL rather than gated on Android. A well-behaved recognizer
 * sends only the new words, so this never fires on Windows or the iPad, and a rule
 * that is a no-op elsewhere is safer than a platform fork: it needs no detection, it
 * cannot drift out of step with the other platforms, and it stops doing anything on
 * its own the day Chrome changes. It also covers any future device that behaves the
 * same way, before anyone reports it.
 *
 * The cost, accepted: a partner who genuinely says "No." and then "No, I don't think
 * so." has the two merged into the second. Rare, and the merged turn still reads
 * correctly — against a garbled turn that reads as though the app is broken.
 *
 * Compared with punctuation and case stripped, so "This is a test." still recognizes
 * "this is a" as the rung below it.
 */
function resendsLastStatement(transcript) {
    if (!segments.length) return false;
    const prev = normalizeForEcho(segments[segments.length - 1]);
    const next = normalizeForEcho(transcript);
    if (!prev || !next) return false;
    return next === prev || next.startsWith(prev + ' ');
}

// What has been heard so far, live. An in-progress phrase that re-sends the last
// settled one (the Android "ladder") replaces it here too, as commitSegment does when
// it settles - joined as-is, "this is" and "this is a" read "this is this is a" in the
// pane and in what the AI was asked about (CR-277).
function currentText() {
    if (currentInterim && resendsLastStatement(currentInterim)) {
        return joinParts([...segments.slice(0, -1), currentInterim]);
    }
    return joinParts([accumulatedText, currentInterim]);
}

// Record a settled statement. Segment boundaries are what let Pardon drop just the
// last thing the partner said, so a re-sent statement must overwrite the rung it
// grew from rather than becoming a boundary of its own.
function commitSegment(transcript) {
    if (resendsLastStatement(transcript)) segments[segments.length - 1] = transcript;
    else segments.push(transcript);
    accumulatedText = joinParts(segments);  // single spaces between segments
}

/*
 * THE SHARED CORE — every backend feeds transcript text through these two, and
 * everything the conversation loop depends on lives here rather than in a backend:
 * accumulation into segments, the TTS-echo filter, the silence checkpoint that
 * fires generation, and the partner-resumed signal that cancels a placeholder.
 *
 * That placement is deliberate. The user's silence period is a setting, "Ask them
 * to repeat" drops the last segment, and interrupting a partner captures whatever
 * has been heard so far — none of which may behave differently because the audio
 * arrived from Deepgram rather than from the browser. A backend supplies text and
 * nothing else.
 *
 * `ingest` returns whether genuine (non-echo) partner content was heard.
 */
function ingest(transcript, isFinal) {
    if (String(transcript || '').trim()) hearStats.deliveries++;
    // Drop our own TTS echo (a placeholder/response/prompt) — it must not
    // accumulate or renew the partner's turn. Only unique partner content gets through.
    if (isEcho(transcript, isFinal)) { hearStats.echoDropped++; return false; }
    if (String(transcript || '').trim()) hearStats.partnerHeard++;
    if (speechActive() && novelWordCount(transcript) >= 2) heardDuringSpeech = true;
    if (isFinal) {
        commitSegment(transcript);
        currentInterim = '';
    } else {
        currentInterim = transcript;
    }
    return true;
}

function afterIngest(heardPartner, sawFinal) {
    // The question a backgrounding report has to answer: after the app came back, did
    // it hear anything at all? Counted here rather than at the recognizer, so it means
    // "real partner content reached the app", not merely "an event fired".
    if (heardPartner && listenStats.returnedToForeground > 0) noteListen('resultsAfterReturn');
    if (heardPartner && !heardThisRun && openedAt) {
        heardThisRun = true;
        if (firstHeardMs.length < 50) firstHeardMs.push(Date.now() - openedAt);
    }
    // The last step of a paid start (mic-check.js); only its first words count.
    if (heardPartner && externalSource) micCheck.noteStage('words');
    // Only renew the partner's turn (reset the silence checkpoint) when genuine
    // partner content was heard AND the app isn't currently speaking. Pure echo
    // leaves the checkpoint alone (content filter), and any audio captured while we
    // speak — including mis-transcribed echo the filter missed — must not renew the
    // turn either (trigger-level loop guard).
    if (heardPartner && !speechActive()) {
        // Genuine partner speech: restart the silence checkpoint AND tell the app
        // the partner is talking again. If the partner resumes after a pause that
        // already fired a checkpoint, the app cancels the pending placeholder so it
        // doesn't speak over the partner (Ken, July 2026).
        resetSilenceTimer(sawFinal);
        if (onPartnerActivity) onPartnerActivity();
    }
    // The second argument says whether this delivery carried the partner's speech,
    // rather than only the app's own words coming back (CR-125).
    if (onTranscript) onTranscript(currentText(), heardPartner && !speechActive());
}

/*
 * `opts.source` selects the backend:
 *   omitted / 'builtin' — the browser's own recognizer (free; the Windows path,
 *                         and the only one that costs nothing).
 *   'deepgram'          — a paid streaming service via the user's own key, for the
 *                         platforms where the built-in one silently delivers
 *                         nothing. `opts.getDeepgramKey` reads the key at start
 *                         time so pasting one into Settings takes effect without a
 *                         reload.
 *   'azure'             — a second paid service, on the user's own Azure Speech key
 *                         and region (`opts.getAzureKey` / `opts.getAzureRegion`,
 *                         read at start time for the same reason). It submits a
 *                         phrase at a time rather than streaming word by word — see
 *                         stt-azure.js for why, and for what would change that.
 *
 * Falls back to the built-in recognizer if a paid backend is asked for but cannot
 * be constructed — an app that can hear is better than one that refuses to try.
 *
 * ⚠ EVERY BACKEND FEEDS THE SAME CORE, and that is the whole design: accumulation,
 * the TTS-echo filter, the silence checkpoint and dropLastStatement all live below,
 * so the user's silence-period setting and "Ask them to repeat" behave identically
 * whichever service produced the words. A backend supplies text and nothing else.
 */
// Registered once per page, from the TOP of init(), so it covers a paid source too.
// It used to sit in the browser branch, after the paid branch had already returned,
// so an app launched on Deepgram, Azure or a REST service had no guard at all (CR-069).
function registerVisibilityGuard() {
    if (speechCfg.guardVisibility && typeof document !== 'undefined' && !visibilityGuarded) {
        visibilityGuarded = true;
        document.addEventListener('visibilitychange', () => {
            // ⚠ BOTH BACKENDS. This used to test `recognition` alone, so with a paid
            // backend selected - where `recognition` is null - the guard did nothing
            // at all. It was written when the browser recognizer was the only source,
            // and the gap became load-bearing the moment a platform was recommended
            // to use the paid one (Ken, Android, August 31 2026): the configuration
            // being recommended was the one configuration the guard did not cover.
            //
            // The paid path is not immune to this. It holds a microphone and a socket
            // of its own, and a backgrounded page has its audio pipeline suspended, so
            // it can just as easily come back deaf - and being paid, it fails in a way
            // the user has been told is the reliable option.
            if (!recognition && !externalSource) return;
            if (document.hidden) {
                if (listeningIntent && !suspendedForHidden) {
                    suspendedForHidden = true;
                    suspendSource();
                }
            } else if (suspendedForHidden) {
                suspendedForHidden = false;
                if (listeningIntent) {
                    openSource(0, 'back');
                    if (externalSource && ipadCheck()) checkReturn(openToken);
                }
            }
        });
    }

}

export function init({ onResult, onSilence, onStatus, onPartnerSpeech, source,
                       getDeepgramKey, getAzureKey, getAzureRegion, getRestKey,
                       getRestModel, onBilled, onMicEvent: micEventHook }) {
    speechCfg = platform.speechConfig();
    registerVisibilityGuard();
    initOpts = { onResult, onSilence, onStatus, onPartnerSpeech, source,
                 getDeepgramKey, getAzureKey, getAzureRegion, getRestKey,
                 getRestModel, onBilled, onMicEvent: micEventHook };
    // 'browser' is anything not recognized, so an unknown source degrades to the free
    // recognizer rather than to silence.
    const isPaidSource = source === 'deepgram' || source === 'azure' || !!STT_PROVIDERS[source];
    backend = isPaidSource ? source : 'browser';
    onTranscript = onResult;
    onSilencePeriod = onSilence;
    onStatusChange = onStatus;
    onPartnerActivity = onPartnerSpeech;
    onMicEvent = micEventHook || null;

    // The two paid backends differ only in what they are handed; everything they call
    // back into is identical, so it is written once. Routing them separately is what
    // would let the echo filter or the checkpoint quietly apply to one and not the
    // other.
    if (isPaidSource) {
        const wiring = {
            onText: (text, isFinal) => { afterIngest(ingest(text, isFinal), !!isFinal); },
            onStatus: (status, detail) => {
                // Timed even when the app is not told (a reopen after speech, below).
                if (status === 'listening') micCheck.noteStage('listening');
                if (status === 'error') {
                    pausedForSpeech = resumingForSpeech = false;
                    cancelReopen();
                    handleSourceError(detail);
                    return;
                }
                // Closed and reopened around the app's own speech on an iPad: not news
                // to the app, and the Listen button must not flicker (see pausedForSpeech).
                if (pausedForSpeech && (status === 'stopped' || status === 'idle')) return;
                if (status === 'listening' && resumingForSpeech) {
                    resumingForSpeech = false;
                    // ⚠ ONLY HIDDEN IF THE APP ALREADY SHOWS LISTENING (problem 2). When
                    // the close for speech came before the app was ever told - a phrase
                    // straight after the Listen tap, before Deepgram had connected -
                    // this is the 'listening' the app is still waiting for, and hiding it
                    // left the button dark while every word was sent and billed.
                    if (appShowsListening) { recordMicEvent('mic reopened after speech'); return; }
                }
                if (status === 'stopped' || status === 'idle') {
                    // A reopen that did not happen (the audio would not start): the next
                    // 'listening' is news, not the reopen's (problem 2). And nothing is
                    // recording now, so an iPad goes back to playback (problem 4a).
                    resumingForSpeech = false;
                    audioSession.forSpeaking();
                }
                report(status, detail);
            },
            onBilled,
        };
        if (source === 'deepgram') {
            externalSource = deepgram.createSource({
                getKey: getDeepgramKey || (() => ''), ...wiring,
            });
        } else if (source === 'azure') {
            externalSource = azure.createSource({
                getKey: getAzureKey || (() => ''),
                getRegion: getAzureRegion || (() => ''),
                ...wiring,
            });
        } else {
            // A catalog service (OpenAI, Google Cloud, ElevenLabs). A phrase at a time
            // rather than streaming - see stt-rest.js for why none of them can stream to
            // a browser holding the user's own key.
            externalSource = sttRest.createSource({
                provider: STT_PROVIDERS[source],
                getKey: getRestKey ? () => getRestKey(source) : (() => ''),
                getModel: getRestModel ? () => getRestModel(source) : (() => ''),
                ...wiring,
            });
        }
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    // Per-platform tuning (platform.js). On iPadOS continuous mode measured 2.4s
    // slower to a first result than non-continuous, and this app exists to beat the
    // ~4s awkward-silence threshold — so there it runs non-continuous and leans on
    // the restart-on-end loop below, which was already the shape of this code.
    speechCfg = platform.speechConfig();
    recognition.continuous = speechCfg.continuous;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
        // stop() makes the browser hand over a last result AFTER the stop (CR-098). The
        // words in it were already kept when listening stopped (see stopListening), and
        // the caller has usually cleared the buffer since, so taking them here put the
        // partner's last words back as if they had just been said.
        if (!listeningIntent && !suspendedForHidden) return;
        let heardPartner = false;   // any non-echo content this event?
        let sawFinal = false;       // did the recognizer settle a segment? (the 0s trigger)
        const before = normalizeForEcho(currentText());
        for (let i = event.resultIndex; i < event.results.length; i++) {
            if (ingest(event.results[i][0].transcript, event.results[i].isFinal)) heardPartner = true;
            if (event.results[i].isFinal) sawFinal = true;
        }
        // Closed for the app's own voice: the stop settles words already on screen, and
        // settling them is not the other person speaking again.
        if (pausedForSpeech && normalizeForEcho(currentText()) === before) return;
        afterIngest(heardPartner, sawFinal);
    };

    recognition.onend = () => {
        recognizerRunning = false;
        // A silence period no longer ends recording. While the user still
        // intends to listen, the browser may stop continuous recognition on
        // its own (e.g. after a pause) — restart it so the partner's floor
        // stays open across silences. accumulatedText persists across restarts.
        // While suspended for backgrounding, do NOT restart: the visibility guard
        // owns the restart and will do it when the page comes back.
        //
        // The words shown but not yet settled are kept whenever listening is meant to
        // carry on - INCLUDING when the app has just gone to the background. They used
        // to be kept only on the restart path, so a trip to the home screen in the
        // middle of the other person's sentence lost them (CR-278). The reasons for
        // keeping them, and for commitSegment rather than a bare push, are below.
        if (listeningIntent && currentInterim.trim()) {
            commitSegment(currentInterim);
            currentInterim = '';
        }
        if (listeningIntent && pausedForSpeech) return;   // reopened when the speech ends
        if (listeningIntent && !suspendedForHidden) {
            // currentInterim holds words the recognizer has NOT finalized yet.
            // Ending the session discards them and the restarted session does not
            // re-hear audio already spoken — so an interim shown live but not yet
            // final vanishes on restart. If the user then interrupts right after,
            // those words are lost from the captured turn (Ken, July 12 2026:
            // partner said ~10 words, all shown live, but only the one finalized
            // segment "I was" was recorded on interrupt). Flush the pending interim
            // into accumulatedText before restarting so it's retained. No
            // duplication: the fresh session only transcribes audio from now on.
            // commitSegment, not a bare push: where a session ends between rungs of a
            // re-sent utterance (see resendsLastStatement), the flushed interim is a
            // fuller copy of the statement already recorded, not a new one.
            // (Done just above this branch, so the background path keeps them too.)
            // A short beat before restarting where the platform needs it: with
            // continuous off, sessions end constantly by design, and restarting
            // synchronously into an immediately-ending session spins a tight loop.
            if (typeof document !== 'undefined' && document.hidden) noteListen('restartsWhileHidden');
            if (speechCfg.restartDelayMs > 0) {
                // The recognizer this session belonged to, so a timer cannot start a
                // different one after a change of service (CR-298); and not while the
                // app has gone to the background meanwhile - the visibility guard
                // restarts it on return (CR-297).
                const rec = recognition;
                setTimeout(() => {
                    if (!listeningIntent || suspendedForHidden || pausedForSpeech) return;   // stopped, or backgrounded, while we waited
                    if (recognition !== rec) return;
                    noteListen('sessions');
                    startRecognizer(rec);
                }, speechCfg.restartDelayMs);
            } else {
                noteListen('sessions');
                startRecognizer();
            }
            return;
        }
        clearSilenceTimer();
        report('stopped');
    };

    // iOS stops recognition when the page is backgrounded WITHOUT telling the app,
    // which would otherwise leave it showing a live microphone and silently
    // hearing nothing. Suspend deliberately on hide and resume on return, keeping
    // listeningIntent intact across the gap so the user's intent is not lost.
    // (If more benign per-restart errors turn up during device testing, the
    // onerror allow-list below is where they belong — 'no-speech' and 'aborted'
    // are already ignored, which covers normal session teardown.)
    recognition.onerror = (event) => {
        // Counted BEFORE the allow-list: 'aborted' is normal once, and hundreds of
        // them is a restart loop, which is the thing worth seeing.
        listenStats.errors[event.error] = (listenStats.errors[event.error] || 0) + 1;
        if (event.error === 'no-speech' || event.error === 'aborted') return;
        // A surfaced error (network / not-allowed / service-not-allowed /
        // audio-capture) is fatal for this session — see handleSourceError. Without
        // clearing the intent, onend would restart straight into the same error.
        handleSourceError(event.error);
    };
}

/** What init() would settle on for a given source name. */
function normalizeSource(source) {
    return (source === 'deepgram' || source === 'azure' || !!STT_PROVIDERS[source])
        ? source
        : 'browser';
}

/** Which service is listening right now, for diagnostics and for the turn stamp. */
export function currentSource() {
    return backend;
}

/*
 * Test a hearing service the way Listen uses it, for the problem report (Ken, November
 * 22 2026: test it at the moment of the report, so we know a problem with the service
 * is not in effect right now, rather than trusting that it was tested once).
 *
 * `readers` are the same key readers stt.init is handed, so the test uses exactly the
 * key, region and model Listen would. Each service's own test exercises the request the
 * app really makes, never a cheaper proxy, and none of them transcribes anything: a
 * socket opened and closed (Deepgram), or half a second of silence (the others).
 *
 * Returns { service, result, message, ms } where result is 'ok', 'failed', 'no key'
 * or 'not needed' (the device's own recognition: there is nothing to test). The
 * message never contains a key. Never throws.
 */
export async function testHearingService(source, readers = initOpts || {}, { timeoutMs = 10000 } = {}) {
    const service = normalizeSource(source);
    const started = Date.now();
    const done = (result, message) => ({ service, result, message, ms: Date.now() - started });
    if (service === 'browser') return done('not needed', "This device's own recognition - there is no key to test.");
    const read = (fn, ...a) => { try { return (fn && fn(...a)) || ''; } catch { return ''; } };
    try {
        let res;
        if (service === 'deepgram') {
            const key = read(readers.getDeepgramKey).trim();
            if (!key) return done('no key', 'No Deepgram key is set.');
            res = await deepgram.testKey(key, timeoutMs);
        } else if (service === 'azure') {
            const key = read(readers.getAzureKey).trim();
            if (!key) return done('no key', 'No Azure Speech key is set.');
            res = await azure.testKey(key, read(readers.getAzureRegion), timeoutMs);
        } else {
            const provider = STT_PROVIDERS[service];
            const key = read(readers.getRestKey, service).trim();
            if (!key) return done('no key', `No ${provider.label} key is set.`);
            res = await sttRest.testKey(provider, key, { model: read(readers.getRestModel, service), timeoutMs });
        }
        return done(res && res.ok ? 'ok' : 'failed', (res && res.message) || '(no answer)');
    } catch (err) {
        return done('failed', `The test itself failed: ${(err && err.message) || err}`);
    }
}

/*
 * Switch the hearing service without restarting the app.
 *
 * ⚠ WHY THIS EXISTS. init() built the capture source ONCE at startup, so changing the
 * service in Settings did nothing until the next launch. Settings said so, but the
 * message went beside a different service's key field, and the consequence was the one
 * that matters: a user could pick a service, be told it was saved, and go on being
 * heard by the previous one with nothing on screen disagreeing. Measured on Ken's own
 * report of September 30 2026 — his setting read OpenAI and across 107 days OpenAI had
 * never transcribed a single turn.
 *
 * ⚠ THE OLD SOURCE IS TORN DOWN FIRST. init() only assigns; it never stops what is
 * already running. Rebuilding without stopping would leave a microphone and a socket
 * open with nothing owning them, which is worse than the bug being fixed.
 *
 * Returns true when the service actually changed.
 */
export function setSource(source) {
    if (!initOpts) return false;                       // init() has not run yet
    const wanted = normalizeSource(source);
    if (wanted === backend) return false;
    // The device's own recognizer where the browser has none: building it would throw
    // AFTER the working source had been torn down, leaving no hearing at all (CR-037).
    if (wanted === 'browser' && !(window.SpeechRecognition || window.webkitSpeechRecognition)) return false;

    // Stop deliberately: this clears the user's intent to listen, which is right. A
    // service change is a change of what is listening, so it should not silently carry
    // an open microphone across to a different service.
    try { stopListening(); } catch { /* nothing was running */ }
    if (externalSource) {
        try { externalSource.stop(); } catch { /* already stopped */ }
    }
    externalSource = null;
    // Detach the old recognizer first, so a result it sends after stopping cannot
    // reach the new service's transcript (CR-098).
    if (recognition) {
        recognition.onresult = recognition.onend = recognition.onerror = null;
        // Abort rather than wait for it to finish stopping: pending results from the
        // old service are thrown away, which is what a switch wants (CR-298).
        try { if (typeof recognition.abort === 'function') recognition.abort(); } catch { /* not running */ }
    }
    recognition = null;
    recognizerRunning = false;
    // The words heard by the previous service belong to the previous service, and a
    // half-captured turn spanning two of them is a record nobody can read.
    resetTranscript();

    init({ ...initOpts, source });
    return true;
}

/*
 * "0 seconds" does NOT mean a zero-length timer, and the difference matters.
 *
 * This timer is restarted by every result the recognizer delivers — INTERIM ones
 * included, and those arrive mid-phrase, several a second. A zero-length timer would
 * therefore fire in the gap between two interim results, while the partner is still
 * mid-sentence, and would do it over and over: a generation call per fragment, all
 * but the last discarded by latest-wins. That is the opposite of what the setting is
 * asking for.
 *
 * What it asks for is: go the moment the recognizer itself reports that they have
 * stopped — which is exactly what a FINAL result is. So at 0 the checkpoint is driven
 * by the recognizer's own endpoint detection rather than by a clock, which is the
 * fastest honest answer available (Ken, August 9 2026).
 *
 * The fallback is not optional. A backend that is stingy with finals would otherwise
 * never fire a checkpoint at all — a silent dead end, the failure class this app has
 * been bitten by more than once. So an interim still arms a timer, just a short one.
 */
const ZERO_FALLBACK_MS = 1500;

function resetSilenceTimer(sawFinal) {
    clearSilenceTimer();
    if (silenceThreshold === 0) {
        silenceTimer = setTimeout(fireSilenceCheckpoint, sawFinal ? 0 : ZERO_FALLBACK_MS);
        return;
    }
    silenceTimer = setTimeout(fireSilenceCheckpoint, silenceThreshold);
}

/*
 * ⚠ WITH A PAID SERVICE, A PAUSE ALSO NEEDS A QUIET MICROPHONE (Ken, November 13 2026).
 *
 * The countdown above restarts with every result the service sends back, so on its own
 * it measures the gaps between DELIVERIES, not the other person's pauses. Deepgram sends
 * words in bursts, so a gap between two bursts could reach the silence period while they
 * were still talking. Ken's 0.15.10 report: three pauses counted inside a count with no
 * 1.5-second pause in it, each asking for new options mid-sentence.
 *
 * A paid service hears through the app's own microphone code, so its source can say how
 * long the microphone has been quiet (quietForMs, from vad.js). When the countdown runs
 * out first, the pause waits until the microphone has been quiet for the silence period
 * too - but never more than quietHoldMaxMs, so a room that is never quiet (people
 * talking nearby) delays the options by at most that and can never block them. It only
 * ever makes a pause LATER than before, never earlier. The device's own recognizer
 * passes the app words but no sound (no quietForMs), so it is unchanged, as is the
 * 0-second setting, which follows the service's own end-of-speech instead of a clock.
 */
let quietHoldMaxMs = 2000;
let quietHoldStartedAt = 0;      // when this pause started waiting for the microphone
export function _setQuietHoldMaxForTest(ms) { quietHoldMaxMs = ms; }

// How much longer to wait for the microphone to go quiet; 0 = count the pause now.
function quietWaitMs() {
    if (!externalSource || typeof externalSource.quietForMs !== 'function') return 0;
    if (silenceThreshold <= 0) return 0;
    let quiet;
    try { quiet = Number(externalSource.quietForMs()); } catch { return 0; }
    if (!(quiet < silenceThreshold)) return 0;   // quiet long enough, or nothing heard yet
    const now = Date.now();
    if (!quietHoldStartedAt) quietHoldStartedAt = now;
    const held = now - quietHoldStartedAt;
    if (held >= quietHoldMaxMs) return 0;        // never quiet: count it anyway, this late at most
    return Math.max(20, Math.min(silenceThreshold - quiet, quietHoldMaxMs - held));
}

function fireSilenceCheckpoint() {
    // The partner has gone quiet for the silence period. Hand the speech
    // collected so far to the app for response generation, but keep recording —
    // if the partner resumes, the next silence period will fire again with the
    // combined speech. Never fire while the app is speaking (or within the echo
    // tail): our own playback could otherwise drive a checkpoint. Re-check soon.
    if (speechActive()) {
        silenceTimer = setTimeout(fireSilenceCheckpoint, 200);
        return;
    }
    // With a paid service: and not while the microphone still hears them (see above).
    const wait = quietWaitMs();
    if (wait > 0) {
        silenceTimer = setTimeout(fireSilenceCheckpoint, wait);
        return;
    }
    silenceTimer = null;
    quietHoldStartedAt = 0;
    const text = currentText();
    if (text && onSilencePeriod) onSilencePeriod(text);
}

function clearSilenceTimer() {
    if (silenceTimer) {
        clearTimeout(silenceTimer);
        silenceTimer = null;
    }
    quietHoldStartedAt = 0;
}

// A surfaced error is fatal for this listening session whichever backend produced
// it: clear the intent so nothing restarts into the same failure (a tight loop when
// offline, since both backends are network services). The user re-taps to try again.
function handleSourceError(detail) {
    {
        const kind = String(detail || 'unknown').slice(0, 60);
        hearStats.sourceErrors[kind] = (hearStats.sourceErrors[kind] || 0) + 1;
    }
    listeningIntent = false;
    pausedForSpeech = resumingForSpeech = false;
    cancelReopen();
    clearSilenceTimer();
    // ⚠ A PAID SOURCE IS TORN DOWN HERE (CR-007). None of them stop themselves on a
    // fatal error, so the microphone stayed open, a Deepgram socket stayed closed, and
    // the next Listen tap found the source "already running" and lit the button on a
    // dead connection that would never hear anything. Stopped BEFORE the error is
    // reported, so the last status the app sees is 'error'. The browser recognizer
    // path reaches here too, with no external source.
    if (externalSource) {
        try { externalSource.stop(); } catch { /* already stopped */ }
        audioSession.forSpeaking();
    }
    report('error', detail);
}

// Open the microphone. Shared by startListening (a NEW partner turn) and
// resumeListening (a turn already in progress) — the only difference between the
// two is whether the accumulated transcript survives, so the recognizer/socket
// handling lives here once and cannot drift between them.
// Stop capturing WITHOUT clearing the user's intent to listen - the guard has to be
// able to put it back. stopListening() is the deliberate, user-driven stop and does
// clear the intent; conflating the two would turn a trip to the home screen into the
// user having switched listening off.
// Words a paid source showed but had not settled. Its stop sends no final, and the
// next session's first interim would overwrite them - so a pause mid-sentence lost
// what was on screen (CR-060). Kept as heard. NOT for the built-in recognizer, whose
// own stop delivers a final: doing it there too would record the words twice.
function commitPendingInterim() {
    if (currentInterim.trim()) commitSegment(currentInterim);
    currentInterim = '';
}

function suspendSource() {
    pausedForSpeech = resumingForSpeech = false;   // the background guard owns reopening now
    cancelReopen();
    if (externalSource) {
        commitPendingInterim();
        try { externalSource.stop(); } catch { /* not running */ }
        toPlayback();
        return;
    }
    try { recognition.stop(); } catch { /* not running */ }
}

// Bumped by every open and every stop, so a delayed open (below) that has been
// overtaken does nothing.
let openToken = 0;

function openSource(delayMs = 0, kind = 'start') {
    listeningIntent = true;
    suspendedForHidden = false;   // a deliberate (re)start clears any backgrounded state
    const mine = ++openToken;
    if (externalSource) {
        // The clock for each step of this start (mic-check.js) begins here, at the
        // moment listening was asked for, tone included: that is when the user or the
        // other person can start talking.
        micCheck.noteAsked({ kind, toneMs: delayMs });
        // CONNECT DURING ANY WAIT (Ken's iPad report, November 23 2026): a connection to
        // the service does not touch the device's sound, so a delayed open makes it
        // during the wait instead of after it. Only services that keep a connection open
        // offer prepare(). Since the same day a paid service on an iPhone or iPad no
        // longer waits for the tone (chime.playsBeforeMicrophone), so nothing passes a
        // delay with one today; this keeps any future wait from costing a connection.
        if (delayMs > 0 && typeof externalSource.prepare === 'function') {
            try { externalSource.prepare(); } catch { /* the start connects instead */ }
        }
    }
    // ⚠ A DELAYED OPEN, for the listening tone on an iPhone or iPad using its own
    // listening (see chime.playBeforeListening): the tone has to finish before the
    // microphone takes the sound. The intent is set NOW, so the app counts as listening and a Stop tap
    // during the wait cancels the open rather than starting a second one. The built-in
    // recognizer reports 'listening' now too, exactly as it did when it opened at once;
    // a paid source still reports it itself once it is really up.
    if (delayMs > 0) {
        if (!externalSource) report('listening');
        setTimeout(() => {
            if (mine !== openToken || !listeningIntent || suspendedForHidden) return;
            reallyOpen(true);
        }, delayMs);
        return;
    }
    reallyOpen(false);
}

function reallyOpen(alreadyReported) {
    // Counted for the paid services too, so a report can say how long they took to hear
    // anything (CR-160).
    noteListen('sessions');
    // Only the FIRST open of a run starts the clock: the restart-on-end loop reopens
    // the recognizer constantly, and timing from the latest reopen would measure the
    // gap since the last restart rather than how long the user waited.
    if (!openedAt) { openedAt = Date.now(); heardThisRun = false; }
    // The app is still saying something (a second reply tapped before the first finished):
    // the microphone opens when it ends, not over it.
    if (appSpeaking && (externalSource ? ipadCheck() : deviceVoiceSounding && iphoneCheck())) {
        pausedForSpeech = true;
        resumingForSpeech = false;
        if (!externalSource && !alreadyReported) report('listening');
        return;
    }
    if (externalSource) {
        // Async: the paid backend needs microphone permission and a socket. Its own
        // status callback reports 'listening' once it is actually up, so the button
        // does not claim to be listening before anything can be heard.
        // On an iPad, hand the audio type back to Safari first (audio-session.js).
        audioSession.forListening();
        externalSource.start();
        return;
    }
    startRecognizer();
    if (!alreadyReported) report('listening');
}

// Begin a NEW partner turn: whatever was captured before is gone. `delayMs` holds the
// microphone back that long (the listening tone on an iPhone or iPad).
export function startListening({ delayMs = 0 } = {}) {
    hearStats.listenRequests++;
    if (!recognition && !externalSource) { hearStats.noSource++; return; }
    resetTranscript();
    openSource(delayMs, 'start');
}

// Reopen the microphone on a turn that is STILL IN PROGRESS, keeping what the
// partner has already said (Ken, August 5 2026).
//
// WHY THIS IS A SEPARATE ENTRY POINT. The buffer clear used to live inside
// startListening(), so a stop/start of the Listen button mid-turn erased the
// partner's uncommitted speech — the app then overwrote the already-written
// transcript line with the shorter text, losing it twice over. Deleting the clear
// outright was the other option, but that would make correctness depend on every
// future caller remembering to reset; naming the two intentions instead keeps the
// invariant visible at the call site.
//
// THE INVARIANT: the partner's turn ends at a FLOOR CHANGE — the user picks a
// response, asks for a pardon, or ends the conversation — never at a microphone
// toggle. Each of those paths already calls resetTranscript() explicitly, so they
// are unaffected by this split.
export function resumeListening({ delayMs = 0 } = {}) {
    hearStats.listenRequests++;
    if (!recognition && !externalSource) { hearStats.noSource++; return; }
    openSource(delayMs, 'resume');
}

export function stopListening() {
    if (!recognition && !externalSource) return;
    listeningIntent = false;
    openToken++;                  // a delayed open still waiting must not happen
    suspendedForHidden = false;   // a deliberate stop outranks a backgrounded suspend
    openedAt = 0;                 // the run is over; the next Listen starts a new clock
    clearSilenceTimer();
    if (externalSource) {
        commitPendingInterim();
        pausedForSpeech = resumingForSpeech = false;
        cancelReopen();
        const r = externalSource.stop();
        // ⚠ A STOP ALWAYS LEAVES THE APP SHOWING LISTENING OFF (problem 1 of the November
        // 13 2026 findings). A source that is not running - closed for the app's own
        // speech, or still waiting for the microphone - says nothing when it is stopped.
        // Only the closed-for-speech case used to be covered, so a reopen caught by a
        // trip to the home screen left the button lit with nothing listening, and every
        // tap on it stopped nothing and reported nothing. A running source says
        // 'stopped' itself, and then there is nothing left to say here.
        if (appShowsListening) report('stopped');
        // An iPad left the voice very quiet once the microphone closed (Ken, November
        // 13 2026); say it is ordinary playback now. Nothing happens off an iPad.
        toPlayback();
        return r;
    }
    // Keep what was heard up to this moment: the late result the browser sends after a
    // stop is now ignored, so the in-progress words are kept here instead (CR-098).
    commitPendingInterim();
    pausedForSpeech = false;
    cancelReopen();
    recognition.stop();
    // ⚠ SAY "STOPPED" NOW, DON'T WAIT FOR THE BROWSER'S 'end' (Ken's iPad, October 1
    // 2026). Where sessions are short and restarted after a pause (iPadOS), a stop that
    // lands in that pause finds nothing running, and the browser sends no 'end' - so the
    // Listen button stayed lit after End conversation. Reporting it twice is harmless:
    // handleSttStatus only acts when the state actually changes.
    report('stopped');
}

// The partner's speech heard so far this listening session — the finalized
// segments plus the in-progress interim. Lets the app capture what the partner
// had said the instant the user interrupts them (before a silence checkpoint has
// pushed it to the app), so an interruption doesn't lose their partial speech (Ken).
export function getCurrentTranscript() {
    return currentText();
}

// Discard the speech collected so far without stopping recording. Used when the
// user asks the partner to repeat — the current exchange's text is thrown away
// and the system keeps listening for the partner's restated utterance.
export function resetTranscript() {
    heardDuringSpeech = false;
    accumulatedText = '';
    segments = [];
    currentInterim = '';
    clearSilenceTimer();
}

// Discard only the partner's most recent statement (the last finalized segment
// plus any in-progress interim), keeping earlier statements in the same turn.
// Used by Pardon? when only the last thing the partner said was garbled — the
// good earlier sentences shouldn't be thrown away. A "statement" is one final
// recognition result (≈ one utterance separated by a pause); if the recognizer
// split one sentence across results this drops only the last piece. Returns the
// remaining accumulated text. The silence timer is cleared so the dropped
// fragment can't fire a checkpoint; recording continues.
export function dropLastStatement() {
    currentInterim = '';
    if (segments.length) segments.pop();
    accumulatedText = joinParts(segments);
    clearSilenceTimer();
    return accumulatedText;
}
