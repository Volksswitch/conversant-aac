/*
 * tts-rest.js — speaking through any REST voice service described in speech-catalog.js.
 *
 * WHY ONE MODULE AND NOT THREE (Ken, September 8 2026, asking for OpenAI, Google Cloud
 * and ElevenLabs). tts-azure.js is a complete, on-device-proven REST voice backend, and
 * the three new services differ from it in a URL, a header name and where the audio sits
 * in the reply. Copying it three times would have copied its bugs three times too, and
 * every future fix would need finding in four places. So the differences are DATA
 * (speech-catalog.js) and this is the one implementation.
 *
 * ⚠ EVERY HARD-WON DETAIL FROM tts-azure.js AND tts-deepgram.js IS REPRODUCED HERE ON
 * PURPOSE, and none of it is decoration:
 *   - the AudioContext RESUME IS AWAITED BEFORE ANY AUDIO STARTS. A browser suspends an
 *     idle context, resume() is asynchronous, and a buffer started against a context
 *     that is still waking loses whatever the browser considers already past. It is
 *     heard as THE FIRST WORD GOING MISSING, intermittently, most often on a statement
 *     typed in the compose pane — which is where the app is quiet longest.
 *   - decodeAudioData is wrapped for BOTH its callback and promise forms, because older
 *     WebKit only has the first and a silent no-op there would land on exactly the
 *     platform the paid voice exists for.
 *   - a playToken so a cancel() during the resume wait is not overtaken by playback.
 *   - billing counted only once a request has been ACCEPTED, so a refused call cannot
 *     overstate what the user owes.
 *   - the cache, because placeholders, control phrases and Express buttons repeat
 *     constantly and are most of what the app says.
 *
 * ⚠ AZURE AND DEEPGRAM ARE DELIBERATELY NOT MOVED ONTO THIS. Deepgram speaks a
 * WebSocket protocol and streams its audio, so it is a genuinely different thing. Azure
 * would fold in cleanly — but it is the one REST path proven against a real key, and
 * refactoring a working, unverifiable-here path to save a file is the trade this project
 * has learned not to make. Fold it in the day somebody has an Azure key and can re-run
 * its Test button.
 *
 * ⚠ NOTHING IN THIS FILE HAS BEEN RUN AGAINST A REAL KEY. There is none on this machine
 * for any of the three services. The Settings Test button is the confirmation.
 */
import * as speakerWake from './speaker-wake.js';
import * as audioClock from './audio-clock.js';
import { timeLimited } from './time-limit.js';
import { describeFailure } from './speech-catalog.js';

// Wake the audio before anything plays, but never wait for ever (CR-280). On an iPad a
// resume asked for outside a tap can stay pending until the next tap, and a holding
// phrase fired by a timer then hung: the app stayed "speaking", which holds back new
// suggestions, and every later sentence queued behind it. "interrupted" (iOS) counts
// as not running too. If the audio has not woken within the limit this throws, and
// tts.js says the sentence in the device's own voice instead.
const WAKE_LIMIT_MS = 1500;
async function wake(c) {
    if (c.state === 'running') return;
    let timer;
    try {
        await Promise.race([
            Promise.resolve(c.resume()).catch(() => { /* judged below */ }),
            new Promise((res) => { timer = setTimeout(res, WAKE_LIMIT_MS); }),
        ]);
    } finally { clearTimeout(timer); }
    if (c.state !== 'running') throw new Error('Audio could not start on this device.');
}

/*
 * The refusal body, or '' if it cannot be read.
 *
 * ⚠ NEVER LET READING THE EXPLANATION BECOME THE FAILURE. A body can be absent,
 * already consumed, or a stream that errors; throwing here would replace a clear
 * "the service refused this" with an unrelated error from the code trying to say why.
 */
async function bodyText(res) {
    try { return await res.text(); } catch { return ''; }
}

// Generous enough for a cold connection on tablet wifi, short enough that a dead network
// does not leave the user in silence with a partner waiting. Same value as Azure's.
const SYNTH_TIMEOUT_MS = 6000;
// Once the service has started to answer, how long the audio itself may take to arrive.
// Longer than the wait for an answer because a slow connection really does deliver it.
const DOWNLOAD_TIMEOUT_MS = 10000;

// Capped by count rather than bytes for the same reason as the other backends: entries
// are short phrases, and a count is something a reader can reason about.
const MAX_CACHE_ENTRIES = 300;

// Only SHORT phrases are kept (CR-213). The cache exists for what repeats -
// placeholders, control phrases, Express buttons - and those are all short. A one-off
// AI response or composed sentence never repeats, and a decoded sentence is hundreds
// of kilobytes, so keeping 300 of them could reach ~200 MB on a tablet over a day.
export const MAX_CACHED_CHARS = 120;

/** voice + text — the two things that change what comes back. */
export function cacheKey(voice, text) {
    // ⚠ THE SEPARATOR IS A NUL WRITTEN AS AN ESCAPE, never as a raw byte - the same
    // point tts-azure.js makes and for the same reason: a literal NUL makes git and
    // grep treat the whole file as binary, so its diffs stop being reviewable. This
    // file was written with the raw byte and it took a control-byte scan to notice.
    return `${voice}\0${text}`;
}

/** What the user is billed for. Every one of these services charges by character. */
export function billableCharacters(text) {
    return (text || '').length;
}

/**
 * The Settings key Test: does this service accept this key?
 *
 * ⚠ IT DOES NOT SPEAK, AND THAT IS THE POINT (Ken, September 8 2026: "the actions taken
 * when pressing the Test button for each service are not consistent. Follow the Deepgram
 * pattern for all services."). These three used to speak a phrase, where Deepgram's key
 * Test opens its socket and closes it again and Azure's submits half a second of
 * silence - so the same button next to five key boxes did two different things, one of
 * which talked out loud and billed for the characters. The key box asks about the KEY;
 * the voice picker's own "Test this voice" is where the full path is heard.
 *
 * ⚠ WHAT IT PROVES AND WHAT IT DOES NOT, stated because a diagnostic that overstates
 * itself sends somebody looking in the wrong place - the lesson Azure's testKey comment
 * records. It uses the SAME HOST and the SAME AUTH HEADER as the speech call, so a
 * mistyped, revoked or wrong-service key is caught. It cannot catch a key that is valid
 * but not permitted to reach audio - a scoped project key, or a Google key restricted to
 * the wrong APIs. Only speaking settles that, which is what the voice Test is for.
 */
export async function verifyKey(provider, key, timeoutMs = 10000) {
    if (!provider || !provider.verify) throw new Error('No way to check that key.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(provider.verify.url({ key }), {
            headers: provider.verify.headers({ key }),
            signal: controller.signal,
        });
        if (!res.ok) throw new Error(describeFailure(res.status, provider.label, await bodyText(res)));
    } catch (err) {
        // An abort is our own timeout; a dropped connection looks identical to fetch.
        // Name both rather than claiming to know which, and never report either as a
        // bad key - telling somebody their key is wrong when the wifi is down costs
        // them an hour making a new one.
        if (err && err.name === 'AbortError') {
            throw new Error(`${provider.label} took too long to answer, or the connection dropped.`);
        }
        throw err;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Fetch the provider's real voice list, where it has one.
 *
 * Returns [] for a provider with no catalog endpoint (OpenAI publishes none), so a
 * caller can treat "no catalog" and "catalog fetch found nothing" the same way: keep
 * showing the built-in starter list.
 */
export async function fetchVoices(provider, key, timeoutMs = 10000) {
    if (!provider || !provider.catalog || !key) return [];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(provider.catalog.url({ key }), {
            headers: provider.catalog.headers({ key }),
            signal: controller.signal,
        });
        if (!res.ok) throw new Error(describeFailure(res.status, provider.label, await bodyText(res)));
        return provider.catalog.read(await res.json()) || [];
    } finally {
        clearTimeout(timer);
    }
}

/**
 * A voice backend for one provider. The contract matches tts-deepgram.js and
 * tts-azure.js exactly — { speak, cancel, isSpeaking, unlock, test, reset } — so tts.js
 * routes to any of them without knowing which is which.
 */
export function createVoice({ provider, getKey, getModel, onBilled, onAudio } = {}) {
    let ctx = null;
    let active = 0;   // sentences being fetched or played
    audioClock.register(`${provider.label} voice`, () => ctx, { inUse: () => active > 0 || sources.size > 0 });   // for the clock check
    const sources = new Set();   // playback nodes started but not yet finished
    let playToken = 0;
    let inFlight = null;
    let chain = Promise.resolve();
    let cancelGen = 0;   // bumped by cancel(); see speak() (CR-217)
    const cache = new Map();
    // Set only while the Settings Test button exercises a key the user has typed but not
    // yet saved, so Test reports on what is on screen rather than on what is stored.
    let override = null;

    const currentKey = () => (override ? override.key : (getKey && getKey())) || '';
    const currentModel = () => (override && override.model)
        || (getModel && getModel())
        || provider.defaultModel;

    function audioContext() {
        // A context closed because its clock stopped (audio-clock.js) is replaced.
        if (!ctx || ctx.state === 'closed') {
            const Ctor = window.AudioContext || window.webkitAudioContext;
            if (!Ctor) throw new Error('This browser cannot play audio.');
            ctx = new Ctor();
        }
        return ctx;
    }

    /*
     * iOS starts an AudioContext suspended and resumes it only inside a user gesture.
     * Placeholders fire on TIMERS, so without an unlock during some earlier tap the app
     * goes silent exactly when it is trying to hold the floor. Cheap and idempotent.
     */
    function unlock() {
        try {
            const c = audioContext();
            // "interrupted" (iOS, after a call or Siri) needs a tap to resume too.
            // A refusal arrives LATER, so the catch below never sees it: uncaught, it was
            // reported as Conversant failing to start (December 28 2026).
            if (c.state !== 'running') Promise.resolve(c.resume()).catch(() => { /* speak() will report it */ });
        } catch { /* no audio at all — speak() will report it */ }
    }

    async function fetchAudio(voice, text, { track = true } = {}) {
        const key = currentKey();
        if (!key) throw new Error(`No ${provider.label} key is set.`);
        const model = currentModel();

        // ⚠ THE LIMIT, AND inFlight, STAY UNTIL THE AUDIO HAS ARRIVED, not until the
        // service starts to answer (see time-limit.js): a download that stalled was
        // beyond both, and silenced every sentence after it.
        const t = timeLimited(SYNTH_TIMEOUT_MS);
        if (track) inFlight = t.controller;
        try {
            return await request(t, key, voice, text, model);
        } catch (err) {
            // Either our own limit or a cancel(); the browser cannot say which.
            if (err && err.name === 'AbortError') throw new Error('The voice service took too long, or the connection dropped.');
            throw err;
        } finally {
            t.done();
            if (inFlight === t.controller) inFlight = null;
        }
    }

    async function request(t, key, voice, text, model) {
        let res;
        try {
            res = await t.within(fetch(provider.url({ key, voice }), {
                method: 'POST',
                headers: provider.headers({ key }),
                body: provider.body({ voice, text, model }),
                signal: t.signal,
            }));
        } catch (err) {
            if (err && err.name === 'AbortError') throw err;
            throw new Error('Could not reach the voice service — check your internet connection.');
        }
        t.limit(DOWNLOAD_TIMEOUT_MS);
        /*
         * ⚠ THE VOICE AND MODEL ARE NAMED, and that is not decoration.
         *
         * The Settings voice Test and a live utterance reach this function by different
         * routes: the Test hands over a voice and model worked out on screen, an
         * utterance uses the stored pair. When those disagree, a Test passes and every
         * real sentence is refused - which is exactly what Ken hit on September 30 2026,
         * and the message said nothing that could tell the two apart.
         */
        if (!res.ok) {
            throw new Error(`${describeFailure(res.status, provider.label, await t.within(bodyText(res)))}`
                + ` (voice ${voice || 'not set'}, model ${model || 'not set'})`);
        }

        // Only once accepted: billing a refused request would overstate the bill, which
        // is the one direction that matters in a product whose premise is "pay for what
        // you use".
        if (onBilled) onBilled(billableCharacters(text));

        // Most services hand back raw audio; Google wraps base64 in JSON, and says so by
        // supplying its own reader.
        const blob = await t.within(provider.audioFrom
            ? provider.audioFrom(res, provider.mimeType)
            : res.blob());
        const bytes = await t.within(blob.arrayBuffer());
        if (!bytes || !bytes.byteLength) throw new Error('The voice service returned no audio.');
        return bytes;
    }

    // Callback-based on older WebKit, promise-based everywhere else. Wrapping both is
    // three lines and avoids a silent no-op on the platform this path exists for.
    function decode(c, bytes) {
        return new Promise((resolve, reject) => {
            const fail = () => reject(new Error('The audio from the voice service could not be played.'));
            let out;
            try {
                out = c.decodeAudioData(bytes, resolve, fail);
            } catch {
                return fail();
            }
            if (out && typeof out.then === 'function') out.then(resolve, fail);
        });
    }

    // `at` is the earliest context time to start: speaker-wake.js holds the first
    // sound after a quiet spell back a moment so a Bluetooth speaker can wake.
    // A time limit on the sound (audio-clock.js): if the device's audio clock has
    // stopped, the sound never starts or ends, so this rejects and tts.js says the
    // sentence in the device's own voice instead of waiting for ever.
    function play(c, buffer, at = 0) {
        return new Promise((resolve, reject) => {
            const node = c.createBufferSource();
            node.buffer = buffer;
            node.connect(c.destination);
            sources.add(node);
            speakerWake.soundStarted(c);
            let unguard = () => {};
            const finish = () => { unguard(); sources.delete(node); speakerWake.soundEnded(c); resolve(); };
            node.onended = finish;
            const startAt = Math.max(at, c.currentTime);
            node.start(startAt);
            unguard = audioClock.guardPlayback(c, startAt + buffer.duration, {
                onOverdue: finish,
                onStopped: () => {
                    node.onended = null;
                    try { node.stop(); } catch { /* never started */ }
                    sources.delete(node);
                    speakerWake.soundEnded(c);
                    audioClock.retire(c);   // the next sound gets a new context
                    reject(new Error(audioClock.STOPPED_MESSAGE));
                },
            });
        });
    }

    function remember(k, buffer) {
        cache.set(k, buffer);
        while (cache.size > MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
    }

    /*
     * Speak, resolving when the audio has finished. Throws on any failure so tts.js can
     * fall back to the browser's own voice — never swallow an error here, because a
     * silent failure means the user pressed a button and nothing happened.
     */
    function speak(text, { model = provider.defaultVoice } = {}) {
        // A sentence lined up behind the one playing is dropped by cancel() too: it
        // takes its place in the queue NOW, so a stop that lands before it starts still
        // applies to it (CR-217). A speak() made after the cancel still plays.
        const gen = cancelGen;
        const run = async () => {
            if (gen !== cancelGen) return;
            const trimmed = (text || '').trim();
            if (!trimmed) return;

            const c = audioContext();      // throws if this browser cannot play audio
            const mine = ++playToken;
            if (c.state !== 'running') {
                // Woken with a time limit; if it will not wake, the device voice says it
                // instead (see wake() at the top of this file, CR-280).
                await wake(c);
                if (mine !== playToken) return;
            }

            // Wake a sleeping Bluetooth speaker now; a fetch below outlasts the wait.
            const at = speakerWake.wakeSpeaker(c);
            const k = cacheKey(model, trimmed);
            let buffer = cache.get(k);
            if (!buffer) {
                const bytes = await fetchAudio(model, trimmed);
                if (mine !== playToken) return;
                if (onAudio && !override) onAudio(model, trimmed, bytes.slice(0));
                buffer = await decode(c, bytes);
                if (mine !== playToken) return;
                if (trimmed.length <= MAX_CACHED_CHARS) remember(k, buffer);
            }
            await play(c, buffer, at);
        };
        // Counted while it runs, so the audio monitor (audio-clock.js) never replaces
        // the audio of a sentence being fetched or played.
        const tracked = async () => { active++; try { return await run(); } finally { active--; } };
        chain = chain.then(tracked, tracked);      // one failure must not wedge the queue
        return chain;
    }

    function cancel() {
        playToken++;
        cancelGen++;
        if (inFlight) { try { inFlight.abort(); } catch { /* already done */ } inFlight = null; }
        if (ctx) speakerWake.stopWake(ctx);
        for (const node of sources) {
            try { node.stop(); } catch { /* already stopped */ }
        }
        sources.clear();
    }

    function isSpeaking() {
        return sources.size > 0;
    }

    /*
     * The Settings Test button. It deliberately SPEAKS rather than merely checking the
     * key: a rejected key, a voice that does not exist, a model name the service does
     * not know and a blocked audio context all fail differently, and hearing it is the
     * only check that covers all four.
     *
     * ⚠ FOR THESE THREE SERVICES THIS IS NOT A CONVENIENCE, IT IS THE ONLY PROOF THE
     * PATH WORKS AT ALL — nothing here has been run against a real key.
     */
    async function test(key, model, voice, phrase) {
        try {
            override = { key, model };
            await speak(phrase, { model: voice });
            return { ok: true, message: '✓ That voice is working' };
        } catch (err) {
            return { ok: false, message: `✗ ${(err && err.message) || 'The voice could not be used.'}` };
        } finally {
            override = null;
        }
    }

    /*
     * Fetch a phrase WITHOUT playing it, for keeping between sessions (phrase-audio.js).
     * Its request is not tracked as the one in flight, so cancelling the user's speech
     * never lands on it, and it never touches the queue of things being said.
     */
    async function fetchForStore(text, model = provider.defaultVoice) {
        const trimmed = (text || '').trim();
        if (!trimmed) return null;
        const bytes = await fetchAudio(model, trimmed, { track: false });
        const keep = bytes.slice(0);   // decoding takes ownership of the buffer it is given
        remember(cacheKey(model, trimmed), await decode(audioContext(), bytes));
        return keep;
    }

    /** Make a stored recording ready to play at once. */
    async function preload(text, model, bytes) {
        const trimmed = (text || '').trim();
        if (!trimmed || !bytes) return;
        remember(cacheKey(model, trimmed), await decode(audioContext(), bytes.slice(0)));
    }

    /** Drop the cache and any context — used when the key or provider changes. */
    function reset() {
        cancel();
        cache.clear();
        chain = Promise.resolve();
    }

    return { speak, cancel, isSpeaking, unlock, test, reset, fetchForStore, preload, variant: () => currentModel() || '' };
}
