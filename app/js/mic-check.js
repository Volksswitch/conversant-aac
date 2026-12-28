/*
 * mic-check.js - did any SOUND reach the app while a paid service was listening?
 *
 * WHY IT EXISTS (Ken, November 12 2026). The first beta problem report from an iPad
 * said "the microphone isn't working", and the report could not say why. Seven
 * listening sessions, no errors, and not one second of audio sent to the service -
 * which fits two very different faults:
 *
 *   NO SOUND AT ALL   - the iPad's audio never started (it can be left "suspended",
 *                       and nothing reports it), or the input is a device that is
 *                       muted or not the one the user thinks.
 *   SOUND, TOO QUIET  - frames arrived but never rose above the voice gate's
 *                       threshold (vad.js), so nothing was treated as speech.
 *
 * Those need opposite fixes, and the old report could not tell them apart. This
 * records just enough to: whether the audio system was running at each start,
 * whether any sound arrived, how loud the loudest moment was against the gate's
 * threshold, how often speech was detected, and what KIND of input was in use.
 *
 * Used by every paid hearing service (Deepgram, Azure, and the REST services), which
 * all capture the microphone the same way. The browser's own recognizer does its own
 * capture and exposes no levels, so it reports nothing here.
 *
 * Counts and levels only - never sound, never words. The input device's NAME is not
 * kept either: a headset or hearing aid is often named after its owner ("Kenny's
 * AirPods"), and this goes out in the weekly report. It is reduced to a kind.
 */

import { DEFAULTS as GATE } from './vad.js';

const stats = {
    starts: 0,
    // Of those, how many reopened the microphone after the app spoke (on an iPad it
    // closes for every holding phrase). Counted apart so a report can tell a session
    // the user restarted many times from one with many holding phrases.
    reopensAfterSpeech: 0,
    notRunning: {},        // audio system state at start, when it was not "running"
    runsWithNoSound: 0,    // finished runs in which not one frame of audio arrived
    frames: 0,
    loudest: 0,
    speechSpans: 0,        // times the voice gate opened
    connected: 0,          // service connections that opened (streaming services)
    mutedAtStart: 0,
    inputs: {},            // kind of input device -> count of starts
    stuck: {},             // starts that could not finish, by where they stopped
    levels: new Array(8).fill(0),   // frames by loudness band (LEVEL_BANDS)
    gate: null,            // the voice gate's latest { floor, open }
    settings: null,        // what the device applied to the microphone, at the last start
};
// Loudness bands for the report. Each band doubles; speech from a normal microphone
// at conversation distance sits in the top three, a quiet room in the bottom two.
// Added November 13 2026, after one iPad's loudest moment was 0.008: a band count
// tells "quiet speech" (a cluster in the middle) from "no speech" (only the bottom).
const LEVEL_BANDS = [0.001, 0.002, 0.004, 0.008, 0.016, 0.032, 0.064];
let runFrames = null;      // frames in the current run; null when not listening

/*
 * HOW LONG EACH START TOOK, STEP BY STEP (Ken's iPad problem report, November 23 2026:
 * "Listening has a several second delay which misses the beginning of the statement of
 * the communication partner").
 *
 * Nothing said before sound starts arriving from the microphone can be kept: the speech
 * gate's look-back (vad.js) only reaches into sound the app already has. On an iPad
 * several steps stand between asking to listen and that moment - the listening tone's
 * wait, the switch to recording, the microphone itself - and the report could not say
 * how long any of them took, only how long until the first WORDS came back, which also
 * counts however long the other person waited before speaking.
 *
 * So each start records, in ms after listening was asked for (stt.js, noteAsked):
 *   tone       the wait for the listening tone before the microphone is asked for
 *   mic        the microphone handed over and the listening audio awake (noteStart)
 *   sound      the first sound arriving: from here on, what is said is kept
 *   connected  the service's connection open (Deepgram)
 *   listening  the app told it is listening (the Listen button lights)
 *   words      the first of the other person's words back
 * Timings only, never sound or words, like everything else here.
 */
const MAX_STARTS = 12;
const startLog = [];       // the last MAX_STARTS starts, oldest first
let currentStart = null;   // the start whose steps are being filled in
const STAGES = ['tone', 'mic', 'sound', 'connected', 'listening', 'words'];

/** stt.js has asked a paid service to listen: the clock for the steps above starts. */
export function noteAsked({ kind = 'start', toneMs = 0, at = Date.now() } = {}) {
    currentStart = { at, kind };
    if (toneMs > 0) currentStart.tone = toneMs;
    // Asked while the microphone is already open (the app's view of listening had
    // drifted): nothing reopens, so there are no steps to time.
    if (runFrames !== null) currentStart.already = true;
    startLog.push(currentStart);
    while (startLog.length > MAX_STARTS) startLog.shift();
}

/** One step of the current start was reached (the first time only counts). */
export function noteStage(stage, at = Date.now()) {
    if (!currentStart || currentStart.already || typeof currentStart[stage] === 'number') return;
    currentStart[stage] = Math.max(0, at - currentStart.at);
}

function clockTime(ms) {
    try { return new Date(ms).toISOString().slice(11, 23); } catch { return '?'; }
}

function startLine(s) {
    const steps = STAGES.filter((k) => typeof s[k] === 'number').map((k) => `${k} ${s[k]}`);
    let what;
    if (s.already) what = '(already listening)';
    else if (typeof s.sound !== 'number') what = [...steps, 'no sound'].join(', ');
    else what = steps.join(', ');
    return `      ${clockTime(s.at)} ${s.kind.padEnd(12)} ${what}`;
}

/** Kind of input from the device's name, without keeping the name. */
export function inputKind(label) {
    const l = String(label || '').toLowerCase();
    if (!l) return 'unnamed';
    if (/airpod|bluetooth|headset|hands-?free|hearing|beats|bose|jbl|sony|speaker|earbud|buds/.test(l)) {
        return 'Bluetooth or headset';
    }
    if (/usb|external|line in|interface/.test(l)) return 'plugged-in';
    if (/ipad|iphone|built-?in|internal|default|microphone array|front|back|bottom|top/.test(l)) {
        return 'built-in';
    }
    return 'other';
}

/*
 * ⚠ NO SOUND AT ALL IS NOW LOGGED AS AN ERROR (Ken, November 24 2026). A borrowed
 * iPhone's problem report showed a Deepgram listening run that connected, lit the Listen
 * button, and received not one sample of sound in 22 seconds. It was only COUNTED here,
 * so nothing logged it, nothing turned the transcript red, and it was found by reading
 * the counts. A run that has had no sound NO_SOUND_MS after the microphone was handed
 * over now calls the reporter (app.js logs it and tries to put it right). Any real microphone in any room
 * delivers sound within a fraction of a second, even silence, so this cannot fire on a
 * quiet room - only on sound that never arrives.
 *
 * ⚠ LOGGED ONCE, BUT REPORTED EVERY TIME (December 28 2026). A phone in this state fails
 * every run, and an iPad reopens the microphone after every holding phrase, so one error
 * per run would bury the error log. But the reporter also REPLACES sound that has stopped,
 * and stopping after the first report meant a second failure in the same session left
 * Listen lit and deaf until the app was closed. So it is called for every silent run, and
 * `first` says whether this is the one to log. Every silent run is counted in
 * startsWithNoSound.
 */
export const NO_SOUND_MS = 5000;
let noSoundReporter = null;
let noSoundTimer = null;
let noSoundReported = false;
let noSoundMs = NO_SOUND_MS;

/** app.js: what to do when a run gets no sound. Receives a short description, and
 *  { first }: true only for the first silent run since the app opened. */
export function setNoSoundReporter(fn) { noSoundReporter = typeof fn === 'function' ? fn : null; }

function clearNoSoundTimer() {
    if (noSoundTimer !== null) { clearTimeout(noSoundTimer); noSoundTimer = null; }
}

function armNoSoundTimer(details) {
    clearNoSoundTimer();
    if (!noSoundReporter) return;
    noSoundTimer = setTimeout(() => {
        noSoundTimer = null;
        if (runFrames !== 0) return;
        const first = !noSoundReported;
        noSoundReported = true;
        try {
            noSoundReporter(`no sound arrived from the microphone in ${Math.round(noSoundMs / 1000)} s ` +
                `of paid listening (${details()})`, { first });
        } catch { /* a diagnostic must never break capture */ }
    }, noSoundMs);
}

/** Pieces of sound this listening run has had; 0 before any, or with no run open. */
export function framesThisRun() { return runFrames || 0; }

function closeRun() {
    clearNoSoundTimer();
    if (runFrames === 0) stats.runsWithNoSound++;
    runFrames = null;
}

/** A paid service has the microphone and its audio system: call once per start. */
export function noteStart({ stream, audioCtx } = {}) {
    closeRun();
    stats.starts++;
    runFrames = 0;
    noteStage('mic');
    const state = audioCtx && audioCtx.state;
    if (state && state !== 'running') stats.notRunning[state] = (stats.notRunning[state] || 0) + 1;
    let kindAtStart = 'unknown';
    let mutedNow = false;
    try {
        const track = stream && stream.getAudioTracks && stream.getAudioTracks()[0];
        if (track) {
            const kind = inputKind(track.label);
            kindAtStart = kind;
            mutedNow = !!track.muted;
            stats.inputs[kind] = (stats.inputs[kind] || 0) + 1;
            if (track.muted) stats.mutedAtStart++;
            // Whether the device actually applied echo cancellation, noise filtering
            // and automatic volume: an app ASKS for them, and the device decides.
            // These are the processing Voice Memos does without, so they are the
            // first suspect when the app hears far less than Voice Memos does.
            const st = track.getSettings ? track.getSettings() : {};
            const on = (v) => (v === true ? 'on' : v === false ? 'off' : '?');
            stats.settings = `echoCancellation=${on(st.echoCancellation)} ` +
                `noiseSuppression=${on(st.noiseSuppression)} autoGainControl=${on(st.autoGainControl)} ` +
                `micRate=${st.sampleRate || '?'} audioRate=${(audioCtx && audioCtx.sampleRate) || '?'}`;
        }
    } catch { /* a diagnostic must never break capture */ }
    // The audio's state is read again when the timer fires: it may have changed since.
    armNoSoundTimer(() => {
        let nowState = 'unknown';
        try { nowState = (audioCtx && audioCtx.state) || 'unknown'; } catch { /* ignore */ }
        return `audio ${state || 'unknown'} at start and ${nowState} now, input ${kindAtStart}` +
            `${mutedNow ? ', muted at start' : ''}`;
    });
}

/** One frame of audio arrived, at this loudness (RMS, 0-1), with the gate's current levels. */
export function noteFrame(level, gate) {
    if (runFrames !== null && ++runFrames === 1) { noteStage('sound'); clearNoSoundTimer(); }
    stats.frames++;
    if (level > stats.loudest) stats.loudest = level;
    let band = LEVEL_BANDS.findIndex((b) => level < b);
    if (band < 0) band = LEVEL_BANDS.length;
    stats.levels[band]++;
    if (gate) stats.gate = gate;
}

function levelBands() {
    const parts = [];
    stats.levels.forEach((n, i) => {
        if (!n) return;
        const lo = i === 0 ? null : LEVEL_BANDS[i - 1];
        const hi = LEVEL_BANDS[i];
        const name = lo === null ? `under ${hi}` : hi === undefined ? `over ${lo}` : `${lo}-${hi}`;
        parts.push(`${name}:${n}`);
    });
    return parts.join(' ') || 'none';
}

export function noteSpeech() { stats.speechSpans++; }
/** The microphone is reopening after the app spoke (stt.js, iPad with paid hearing). */
export function noteReopenAfterSpeech() { stats.reopensAfterSpeech++; }
/** A start that could not finish (Ken's iPad, 0.15.7: the audio never woke). */
export function noteStuck(where) { stats.stuck[where] = (stats.stuck[where] || 0) + 1; }
export function noteConnected() { stats.connected++; noteStage('connected'); }
export function noteStop() { closeRun(); }

/** One line for the problem report. */
export function summary() {
    const stuck = Object.entries(stats.stuck).map(([k, n]) => `${k} x${n}`).join(', ');
    if (!stats.starts) {
        const head = stuck ? `no paid listening started; stuck: ${stuck}` : 'no paid listening this session';
        return head + startsBlock();
    }
    const noSound = stats.runsWithNoSound + (runFrames === 0 ? 1 : 0);
    const notRunning = Object.entries(stats.notRunning).map(([k, n]) => `${k}x${n}`).join(',') || 'none';
    const inputs = Object.entries(stats.inputs).map(([k, n]) => `${k}x${n}`).join(',') || 'unknown';
    const bar = stats.gate ? stats.gate.open : GATE.openLevel;
    const room = stats.gate && stats.gate.floor !== null && stats.gate.floor !== undefined
        ? stats.gate.floor.toFixed(4) : 'not measured';
    return `starts=${stats.starts} reopensAfterSpeech=${stats.reopensAfterSpeech} ` +
           `audioNotRunningAtStart=${notRunning} ` +
           `startsWithNoSound=${noSound} frames=${stats.frames} ` +
           `loudest=${stats.loudest.toFixed(3)} (speech starts at ${bar.toFixed(3)}) ` +
           `quietRoom=${room} ` +
           `speechDetected=${stats.speechSpans} connected=${stats.connected} ` +
           `mutedAtStart=${stats.mutedAtStart} input=${inputs}\n` +
           `    levels: ${levelBands()}\n` +
           `    settings: ${stats.settings || 'unknown'}` +
           (stuck ? `\n    stuck: ${stuck}` : '') +
           startsBlock();
}

// The steps of each start (see noteAsked), one line per start, oldest first. Times are
// UTC, like the rest of the report, so a line can be matched to the event list.
function startsBlock() {
    if (!startLog.length) return '';
    return '\n    starts (ms after listening was asked for, UTC):\n' + startLog.map(startLine).join('\n');
}

/** The same counts as numbers, for listening-diagnosis.js. */
export function facts() {
    return {
        starts: stats.starts,
        reopensAfterSpeech: stats.reopensAfterSpeech,
        notRunning: { ...stats.notRunning },
        startsWithNoSound: stats.runsWithNoSound + (runFrames === 0 ? 1 : 0),
        frames: stats.frames,
        loudest: stats.loudest,
        speechStartsAt: stats.gate ? stats.gate.open : GATE.openLevel,
        speechSpans: stats.speechSpans,
        connected: stats.connected,
        mutedAtStart: stats.mutedAtStart,
        stuck: { ...stats.stuck },
        listeningNow: runFrames !== null,
        // The steps of each recent start (see noteAsked), for "the microphone started
        // quickly" in listening-diagnosis.js.
        startTimes: startLog.map((e) => ({ ...e })),
    };
}

/** For tests only. */
export function _reset() {
    Object.assign(stats, { starts: 0, reopensAfterSpeech: 0, notRunning: {}, runsWithNoSound: 0, frames: 0, loudest: 0,
        speechSpans: 0, connected: 0, mutedAtStart: 0, inputs: {}, stuck: {},
        levels: new Array(8).fill(0), gate: null, settings: null });
    runFrames = null;
    startLog.length = 0;
    currentStart = null;
    clearNoSoundTimer();
    noSoundReported = false;
    noSoundReporter = null;
    noSoundMs = NO_SOUND_MS;
}

/** For tests only: a shorter wait. */
export function _setNoSoundMs(ms) { noSoundMs = ms; }
