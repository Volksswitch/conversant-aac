import * as aura from './tts-deepgram.js';
import * as azure from './tts-azure.js';
import * as rest from './tts-rest.js';
import { TTS_PROVIDERS } from './speech-catalog.js';

const synth = window.speechSynthesis;
let selectedVoiceURI = null;

// --- Voice provider (Ken, July 31 2026; Azure added September 6 2026) ---
//
// Three backends behind ONE seam, on the same reasoning as stt.js: the browser's own
// speechSynthesis (free, works everywhere, the default), and two paid services on the
// user's own key — Deepgram Aura and Azure Speech — for platforms whose built-in
// voices are unusable. Measured on iPadOS: the only ordinary en-US voice on offer is
// Samantha, and everything else is a novelty voice or a one-per-language
// minimum-quality voice, with no upgrade reachable from a web app at any price.
//
// EVERYTHING THAT MATTERS STAYS IN THIS FILE, not in the backend: the speaking-state
// broadcast that the STT echo filter depends on, the token that stops a superseded
// utterance reporting a spurious end, and the fallback to the browser's own voice. A
// backend only produces sound.
//
// ⚠ THE TWO PAID BACKENDS EXPOSE AN IDENTICAL SHAPE — { speak, cancel, isSpeaking,
// unlock, test, reset } — so everything below treats them interchangeably and none of
// the routing has to know which is which. Adding a fourth means adding a factory to
// the table and nothing else. Where they genuinely differ is the SHAPE OF THEIR
// CREDENTIAL: Deepgram takes a key, Azure takes a key AND a region, which is why the
// readers below are passed through rather than being one getKey.
let provider = 'builtin';
// The chosen voice id per paid service, kept SEPARATELY rather than as one "paid
// voice" value. The two id namespaces have nothing in common ('aura-2-thalia-en' vs
// 'en-US-AvaMultilingualNeural'), so one cannot stand in for the other, and sharing a
// slot would mean switching services back and forth silently discarded the choice
// made in each.
const models = { deepgram: aura.DEFAULT_VOICE, azure: azure.DEFAULT_VOICE };
const backends = { deepgram: null, azure: null };
// The REST services (OpenAI, Google Cloud, ElevenLabs) join the same two tables rather
// than getting their own, so everything below - unlockAudio, the fallback, the speaking
// broadcast - covers them without knowing they exist.
for (const id of Object.keys(TTS_PROVIDERS)) {
    models[id] = TTS_PROVIDERS[id].defaultVoice;
    backends[id] = null;
}

// ⚠ EACH SERVICE HAS ITS OWN KEY, so one getKey cannot serve them all. The reader is
// per provider and set alongside the provider choice; a backend reads through it on
// every utterance, so changing a key never needs the backend rebuilding.
const keyReaders = {};
const modelReaders = {};

export function setProviderCredentials(name, { getKey: gk, getModel: gm } = {}) {
    if (gk) keyReaders[name] = gk;
    if (gm) modelReaders[name] = gm;
}
// Reported when a paid voice fails and the browser voice speaks instead. The app
// wires this to the error log, so a silent downgrade is still visible afterwards.
let onFallback = null;

// Held at module scope rather than captured when a backend is built: a backend is
// created ONCE and reused, so wiring these in at creation time would silently pin the
// first key source forever and a later setProvider() call would appear to do nothing.
// A backend reads through these on every utterance instead.
let getKey = () => '';
let getRegion = () => '';
let onBilled = () => {};

function isPaid(name) {
    return name === 'deepgram' || name === 'azure' || !!TTS_PROVIDERS[name];
}

// Recordings of fixed phrases are kept between sessions (phrase-audio.js). A backend
// hands every freshly fetched recording here; the keeper decides whether it is one of
// the phrases worth keeping. Never allowed to break speaking.
let audioKeeper = null;
export function setAudioKeeper(fn) { audioKeeper = typeof fn === 'function' ? fn : null; }
function keepAudio(name, voice, text, bytes) {
    if (!audioKeeper) return;
    try {
        const b = backends[name];
        audioKeeper(name, voice, b && b.variant ? b.variant() : '', text, bytes);
    } catch { /* keeping a copy must never stop the voice */ }
}

/* The paid voice in use, for keeping recordings - or null for the device's own voice,
 * which hands the app no recording to keep. */
export function paidVoiceInfo() {
    const backend = backendFor(provider);
    if (!backend || !backend.fetchForStore) return null;
    return { provider, voice: models[provider], variant: backend.variant ? backend.variant() : '', backend };
}

/**
 * Fetch a sentence AHEAD of saying it, so it plays without a wait (November 9 2026).
 * A talk answer is spoken one sentence at a time so it can be paused, and on a paid
 * voice each sentence is a separate request: measured from here, Azure took 0.4 to 1.0
 * seconds per sentence, which is a gap the listener hears. Fetching the next sentence
 * while the current one plays hides it. Uses the same fetch-without-playing step that
 * keeps fixed phrases ready, which leaves the result ready in the voice's own memory.
 *
 * Does nothing on the device's own voice, which needs no fetch. Never throws: a
 * sentence that is not ready is simply fetched when it is said, as before. Deepgram
 * gains nothing (its one connection takes one sentence at a time) and loses nothing.
 */
export async function prepare(text) {
    try {
        const info = paidVoiceInfo();
        const said = pronounce(text || '').trim();
        if (!info || !said) return;
        await info.backend.fetchForStore(said, info.voice);
    } catch { /* fetched when said instead */ }
}

/*
 * Test the paid voice in use WITHOUT A SOUND, for the problem report (Ken, November 22
 * 2026). The Settings voice Test speaks, which a report must not do: it is prepared
 * while somebody may be mid-conversation. So this asks the service for one short word
 * through the same fetch-without-playing step that gets phrases ready ahead of time,
 * using the key, voice and model the app would speak with right now. That exercises
 * everything the spoken test does except the speaker itself.
 *
 * Returns { service, voice, result, message, ms }, result being 'ok', 'failed',
 * 'no key' or 'not needed' (the device's own voice). Never throws, never contains a key.
 */
export async function testPaidVoice({ phrase = 'Test.', timeoutMs = 15000 } = {}) {
    const service = provider;
    const voice = isPaid(service) ? (models[service] || null) : null;
    const started = Date.now();
    const done = (result, message) => ({ service, voice, result, message, ms: Date.now() - started });
    if (!isPaid(service)) return done('not needed', "This device's own voice - there is no key to test.");
    let key = '';
    try { key = String((keyReaders[service] ? keyReaders[service]() : getKey()) || '').trim(); } catch { key = ''; }
    if (!key) return done('no key', 'No key is set for this voice service.');
    const scrub = (m) => String(m || '').split(key).join('<key removed>');
    let timer;
    try {
        const backend = backendFor(service);
        const bytes = await Promise.race([
            backend.fetchForStore(phrase, voice),
            new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('The voice service did not answer in time.')), timeoutMs); }),
        ]);
        if (!bytes || !bytes.byteLength) return done('failed', 'The voice service sent back no audio.');
        return done('ok', `✓ The voice answered (${bytes.byteLength} bytes of audio)`);
    } catch (err) {
        return done('failed', `✗ ${scrub((err && err.message) || 'The voice could not be used.')}`);
    } finally {
        clearTimeout(timer);
    }
}

/** The words exactly as the voice is given them, after any "How to say it" respelling. */
export function spokenForm(text) { return pronounce(text); }

// Build on first use, so a user who never chooses a paid voice never constructs one.
function backendFor(name) {
    if (!isPaid(name)) return null;
    if (!backends[name]) {
        if (name === 'deepgram') {
            backends[name] = aura.createVoice({
                getKey: () => getKey(), onBilled: (n) => onBilled(n),
                onAudio: (model, text, bytes) => keepAudio(name, model, text, bytes),
            });
        } else if (name === 'azure') {
            backends[name] = azure.createVoice({
                getKey: () => getKey(),
                getRegion: () => getRegion(),
                onBilled: (n) => onBilled(n),
                onAudio: (model, text, bytes) => keepAudio(name, model, text, bytes),
            });
        } else {
            // A catalog service. Its key reader is its own, falling back to the shared
            // one so a caller that only ever set the current provider's key still works.
            backends[name] = rest.createVoice({
                provider: TTS_PROVIDERS[name],
                getKey: () => (keyReaders[name] ? keyReaders[name]() : getKey()),
                getModel: () => (modelReaders[name] ? modelReaders[name]() : ''),
                onBilled: (n) => onBilled(n),
                onAudio: (model, text, bytes) => keepAudio(name, model, text, bytes),
            });
        }
    }
    return backends[name];
}

export function setProvider(name, opts = {}) {
    provider = isPaid(name) ? name : 'builtin';
    // A voice no longer in use lets go of any open connection, which otherwise kept
    // pinging Deepgram every few seconds for the rest of the session (CR-086).
    for (const [id, b] of Object.entries(backends)) {
        if (b && id !== provider && b.release) b.release();
    }
    // ⚠ THROUGH setPaidVoice, NOT STRAIGHT INTO THE TABLE. This assignment is the one
    // that gave OpenAI a Deepgram voice: the caller worked the voice out by exclusion
    // and this line took it without a word. Going through the setter means the same
    // check covers both ways a voice can be chosen.
    if (opts.model) setPaidVoice(provider === 'builtin' ? 'deepgram' : provider, opts.model);
    if (opts.getKey) getKey = opts.getKey;
    if (opts.getRegion) getRegion = opts.getRegion;
    if (opts.onBilled) onBilled = opts.onBilled;
    if (isPaid(provider)) backendFor(provider);
}

export function getProvider() {
    return provider;
}

/*
 * Does this voice id demonstrably belong to a DIFFERENT service?
 *
 * ⚠ THE CROSSOVER THIS EXISTS TO STOP (Ken, September 30 2026). A caller handed the
 * OpenAI voice slot a Deepgram voice id, "aura-2-thalia-en", and OpenAI refused every
 * utterance for a fortnight's worth of conversations while the Settings Test button --
 * which computes the voice itself -- went on passing. Nothing here could tell, because
 * this function took whatever it was given.
 *
 * ⚠ IT REFUSES ONLY WHAT IT CAN PROVE. Azure's voices are fetched rather than listed,
 * and the REST services can return voices the starter list does not carry, so an id
 * nobody claims is ALLOWED. Only an id that another service's own list claims, and
 * this one's does not, is a crossover. A guard that refused anything it did not
 * recognize would break every voice the app has not been told about, which is the
 * larger and quieter failure.
 */
function belongsToAnotherService(name, voice) {
    // Azure's starter list counts too (CR-194): its catalog is fetched, so a name it
    // does not list is still allowed, but one it DOES list is plainly Azure's.
    const listFor = (id) => (id === 'deepgram' ? aura.VOICES.map((v) => v.id)
        : id === 'azure' ? (azure.VOICES || []).map((v) => v.id)
            : (TTS_PROVIDERS[id] && TTS_PROVIDERS[id].voices || []).map((v) => v.id));
    const mine = listFor(name);
    if (mine.includes(voice)) return false;              // its own, whatever else says
    for (const id of ['deepgram', 'azure', ...Object.keys(TTS_PROVIDERS)]) {
        if (id !== name && listFor(id).includes(voice)) return id;
    }
    return false;
}

// The voice for a named paid service, or for the one currently in use.
export function setPaidVoice(name, model) {
    if (!model || !isPaid(name)) return;
    const owner = belongsToAnotherService(name, model);
    if (owner) {
        // Ignored rather than thrown: the caller is wrong, and the service's own
        // default still speaks, so the user hears their words in a voice they did not
        // pick instead of hearing nothing at all.
        console.warn(`[tts] refusing to give ${name} the voice "${model}", which is ${owner}'s`);
        return;
    }
    models[name] = model;
}

export function getPaidVoice(name = provider) {
    return models[name] || null;
}

/**
 * The caller's one-utterance voice override for a named service, if it gave one.
 *
 * Exported so it can be tested on its own: the routing it replaces was a two-way test
 * that handed three services another service's voice id, and that fault is invisible
 * from inside any single service. See the note at the call site in speak().
 */
export function voiceOverrideFor(service, opts = {}) {
    return (opts.voiceFor && opts.voiceFor[service]) || undefined;
}

// Kept under the old names because the Deepgram wiring and its tests call them; they
// are now the Deepgram-shaped view of the table above.
export function setAuraModel(model) {
    setPaidVoice('deepgram', model);
}

export function getAuraModel() {
    return models.deepgram;
}

export function onFallbackToBrowser(cb) {
    onFallback = cb;
}

// iOS will not start audio outside a user gesture, and placeholders fire on timers,
// so the audio path has to be unlocked during some earlier tap or the app goes silent
// exactly when it is trying to hold the floor. Safe to call on any tap. Unlocks EVERY
// constructed backend rather than the current one, because the setting can change
// between the unlocking tap and the first thing the app says.
export function unlockAudio() {
    for (const b of Object.values(backends)) if (b) b.unlock();
}

const SAMPLE_PHRASE = 'This is how I will sound during our conversation.';

/*
 * A time limit on the Settings voice Test (Ken, November 23 2026).
 *
 * ⚠ THE TEST HAD NONE. It waited for the voice to finish speaking, so a service that
 * never answered left "Speaking…" on screen for good, with nothing saying what had
 * happened or what to do. Seen on an iPad mini, where the problem report's own check
 * of the same service timed out at 15 seconds while the Test button just sat there.
 *
 * So the Test gets the same 15 seconds, and when they run out it stops the attempt
 * (so a late answer cannot start talking after the user has been told it failed) and
 * says so in plain words, with steps to try. It names the SERVICE, not "the voice",
 * because the next step is often that service's own status page.
 */
export const VOICE_TEST_LIMIT_MS = 15000;

const SERVICE_NAMES = { deepgram: 'Deepgram', azure: 'Azure' };
function serviceName(service) {
    return SERVICE_NAMES[service] || (TTS_PROVIDERS[service] && TTS_PROVIDERS[service].label) || 'The voice service';
}

export function voiceTestTimeoutMessage(service, limitMs = VOICE_TEST_LIMIT_MS) {
    const name = serviceName(service);
    const secs = Math.round(limitMs / 1000);
    return `✗ ${name}'s voice service didn't answer within ${secs} seconds. Things to try:\n`
        + '1. Check that this device is connected to the internet.\n'
        + '2. Tap Test again. A first try after the app opens sometimes stalls.\n'
        + '3. Close Conversant completely, open it again, and tap Test.\n'
        + `4. If it still fails, ${name} may be having trouble. Try again later, or send a problem report.`;
}

export async function withTestLimit(service, run, limitMs = VOICE_TEST_LIMIT_MS) {
    let timer;
    const limit = new Promise((resolve) => { timer = setTimeout(() => resolve(null), limitMs); });
    const attempt = Promise.resolve()
        .then(run)
        .catch((err) => ({ ok: false, message: `✗ ${(err && err.message) || 'The voice could not be used.'}` }));
    const res = await Promise.race([attempt, limit]);
    clearTimeout(timer);
    if (res) return res;
    // Stop the attempt, so an answer that arrives later is not spoken after the user
    // has been told the test failed.
    try { const b = backendFor(service); if (b) b.cancel(); } catch { /* nothing to stop */ }
    return { ok: false, timedOut: true, message: voiceTestTimeoutMessage(service, limitMs) };
}

export function testAuraVoice(key, model, phrase = SAMPLE_PHRASE, limitMs) {
    return withTestLimit('deepgram', () => backendFor('deepgram').test(key, model, phrase), limitMs);
}

export function testAzureVoice(key, region, model, phrase = SAMPLE_PHRASE, limitMs) {
    return withTestLimit('azure', () => backendFor('azure').test(key, region, model, phrase), limitMs);
}

/*
 * Test a catalog service (OpenAI, Google Cloud, ElevenLabs).
 *
 * ⚠ FOR THOSE THREE THIS IS THE ONLY PROOF THE PATH WORKS. Their request shapes come
 * from the provider bench and, for ElevenLabs transcription, from documentation alone -
 * nothing has been run against a real key from inside the app. It speaks rather than
 * merely checking the key, because a rejected key, an unknown voice, an unknown model
 * and a blocked audio context all fail differently.
 */
export function testRestVoice(name, key, model, voice, phrase = SAMPLE_PHRASE, limitMs) {
    const backend = backendFor(name);
    if (!backend) return Promise.resolve({ ok: false, message: '✗ Unknown voice service.' });
    return withTestLimit(name, () => backend.test(key, model, voice, phrase), limitMs);
}

/** Every paid voice service the app can use, for the Settings pickers. */
export function paidVoiceServices() {
    return ['deepgram', 'azure', ...Object.keys(TTS_PROVIDERS)];
}

// Speaking-state broadcast. Anything that needs to know when the app is
// producing audio subscribes here — notably the STT layer, which uses the
// spoken text to recognize and discard its own TTS echo (placeholder tokens, the
// spoken response, prompts) so our own speech isn't mistaken for the partner
// and doesn't renew the partner's turn. Listeners get (speaking, text): text
// is the phrase on a start, null on an end. A monotonic token guards against a
// superseded utterance's late onend/onerror reporting a spurious end while a
// newer utterance is still going.
let speaking = false;
let speakToken = 0;
const speakingListeners = [];

function notifySpeaking(text) {
    speakingListeners.forEach(cb => cb(speaking, text));
}

export function isSpeaking() {
    return speaking;
}

// Which utterance is current. A caller that keeps the value from just after its own
// speak() can later tell whether what is playing is still THEIRS (CR-046).
export function currentUtterance() {
    return speakToken;
}

export function onSpeakingChange(callback) {
    speakingListeners.push(callback);
}

export function setVoice(voiceURI) {
    selectedVoiceURI = voiceURI;
}

export function getSelectedVoiceURI() {
    return selectedVoiceURI;
}

function findVoice(voiceURI) {
    const uri = voiceURI || selectedVoiceURI;
    if (!uri) return null;
    return synth.getVoices().find(v => v.voiceURI === uri) || null;
}

// ⚠ TWO iPHONE FAULTS IN THE DEVICE VOICE, found together (Ken's iPhone testing,
// November 8 2026). A holding phrase started while the microphone was open never
// reported that it had finished, so the app waited the full 8 seconds before it would
// close the microphone. Then the user tapped a response option and NOTHING WAS SAID:
// to start it, the app stopped the stuck phrase and spoke the new one in the same
// instant, and the iPhone drops a sentence started that way. The second tap worked.
//
// (1) A GAP AFTER A CANCEL. Nothing new starts until CANCEL_GAP_MS after the last
//     cancel. It costs nothing on the ordinary path, where there was nothing to cancel.
// (2) A TIME LIMIT ON EVERY PHRASE. If a phrase has not reported its end well after
//     it should have, it is treated as finished, so a stuck phrase cannot hold the
//     microphone open, hold back the next sentence, or tell the echo filter the app is
//     still talking. Deliberately generous (about twice normal speaking time, timed
//     from when the sound actually starts): firing early is the opposite failure,
//     where the app takes its own speech for the other person's.
const CANCEL_GAP_MS = 150;
const STUCK_BASE_MS = 2000;
const STUCK_PER_CHAR_MS = 120;
let lastSynthCancel = -Infinity;
let onStuck = null;
/** Called when the device voice is given up on (for the counts; never shown). */
export function onDeviceVoiceStuck(cb) { onStuck = typeof cb === 'function' ? cb : null; }

function cancelSynth() {
    try { synth.cancel(); } catch { /* nothing to cancel */ }
    lastSynthCancel = Date.now();
}

/** How long a phrase may run before it counts as stuck. Exported for the tests. */
export function stuckLimitMs(text) {
    return STUCK_BASE_MS + STUCK_PER_CHAR_MS * String(text || '').length;
}

// The browser's own voice. Kept as its own function because it is BOTH one of the
// two providers and the fallback for the other one.
function speakBuiltin(text, opts, myToken) {
    return new Promise((resolve) => {
        if (synth.speaking || synth.pending) cancelSynth();
        const utterance = new SpeechSynthesisUtterance(text);
        const voice = findVoice(opts.voiceURI);
        // Assigning a voice the engine rejects throws. It must not escape: this
        // function is the last resort, and an exception here would leave `speaking`
        // true forever with no matching end event — which would tell the STT echo
        // filter the app is permanently talking and suppress every silence
        // checkpoint from then on. Better a voice we did not ask for than a mic that
        // never fires again.
        try {
            if (voice) utterance.voice = voice;
        } catch { /* fall through with the engine's default voice */ }
        let done = false;
        let watchdog = null;
        const finish = () => {
            if (done) return;
            done = true;
            clearTimeout(watchdog);
            // Only report the end if no newer speak()/cancel() superseded this
            // utterance — otherwise we'd report "not speaking" mid-utterance.
            if (myToken === speakToken && speaking) {
                speaking = false;
                notifySpeaking(null);
            }
            resolve();
        };
        const arm = () => {
            clearTimeout(watchdog);
            watchdog = setTimeout(() => {
                if (done) return;
                // Clear it out of the engine too, or a phrase that was only queued could
                // play much later, out of nowhere. Only while it is still the current
                // utterance: a newer one owns the engine now.
                if (myToken === speakToken) cancelSynth();
                try { if (onStuck) onStuck(text); } catch { /* counting must not break speech */ }
                finish();
            }, stuckLimitMs(text));
        };
        utterance.onend = finish;
        utterance.onerror = finish;
        utterance.onstart = arm;   // timed from when the sound actually begins
        const start = () => {
            // Superseded while waiting out the gap: say nothing.
            if (myToken !== speakToken) { finish(); return; }
            try { if (synth.paused) synth.resume(); } catch { /* not paused */ }
            arm();
            // Same reasoning: if the engine refuses the utterance outright, report the
            // end rather than leaving the speaking state latched on.
            try {
                synth.speak(utterance);
            } catch {
                finish();
            }
        };
        const wait = lastSynthCancel + CANCEL_GAP_MS - Date.now();
        if (wait > 0) setTimeout(start, wait); else start();
    });
}

/*
 * speak(text, opts). opts.voiceURI overrides the user's selected browser voice for
 * this utterance; opts.auraModel and opts.azureVoice do the same for the two paid
 * voices. Practice Mode passes all three, so the AI partner sounds distinct from the
 * user whichever provider is in use — and the same is true of the spoken Settings
 * help, which borrows the practice partner's voice for exactly that reason.
 *
 * The speaking-state broadcast happens HERE, once, around whichever backend runs —
 * including a fallback. The STT echo filter uses that text to recognize and discard
 * the app's own speech, so a path that spoke without announcing itself would make
 * the app transcribe itself as the partner.
 */
/*
 * WHICH VOICE ACTUALLY SPOKE the last utterance — recorded against each turn in the
 * conversation log so a replay can reproduce it (Ken, August 8 2026).
 *
 * ⚠ This reports what was USED, not what is SET, and the difference is the whole
 * reason it exists: the paid voice falls back to the device voice on any failure,
 * per utterance, while Settings goes on saying Deepgram. Reading the setting would
 * therefore record a voice the user never heard — and would hide the one event most
 * worth being able to see afterwards.
 */
let lastUsed = { provider: 'browser', voice: null };
export function lastVoiceUsed() { return { ...lastUsed }; }

/*
 * Asked just before any sound starts: is there something to wait for? app.js sets it to
 * stt.beforeSound, which on an iPhone or iPad gets the microphone out of the way first.
 * Returns null for "nothing", so everywhere else speech starts exactly as it did.
 */
let beforeSound = null;
export function setBeforeSound(fn) { beforeSound = typeof fn === 'function' ? fn : null; }
function whenClear(device) {
    try {
        const p = beforeSound ? beforeSound({ device }) : null;
        return p && typeof p.then === 'function' ? p.catch(() => {}) : null;
    } catch { return null; }   // a check must never cost the user their voice
}

// The device's voice, once nothing is in its way. Says nothing if it was overtaken.
function speakDevice(said, opts, myToken) {
    const clear = whenClear(true);
    if (!clear) return speakBuiltin(said, opts, myToken);
    return clear.then(() => (myToken === speakToken ? speakBuiltin(said, opts, myToken) : undefined));
}

export function speak(text, opts = {}) {
    const myToken = ++speakToken;
    // Announce the phrase on every start (even back-to-back placeholders) so the
    // STT echo filter always knows the current spoken text.
    speaking = true;
    // ⚠ The DISPLAY form is what is announced, and `said` is what the voice is given.
    // This one line is the whole display-vs-spoken split for names: everything
    // upstream of the synthesiser — the transcript, the saved conversation file, the
    // "now playing" line, and the echo filter, which all read the announced text —
    // keeps the real name, and only the synthesiser sees the respelling. See
    // pronunciation.js for why each of those must not.
    //
    // An Express phrase carries its OWN respelling and arrives here already respelled,
    // so its caller names the real words in `opts.display` (CR-195). Without it the echo
    // filter would listen for the made-up spelling, which the recognizer never returns.
    notifySpeaking(opts.display || text);
    const said = pronounce(text);

    const paid = backendFor(provider);
    if (!paid) {
        lastUsed = { provider: 'browser', voice: opts.voiceURI || selectedVoiceURI || null };
        return speakDevice(said, opts, myToken);
    }

    /*
     * Each caller may override the voice for one utterance — Practice Mode does, so
     * the AI partner sounds distinct from the user whichever service is in use. The
     * overrides are named per service for the same reason the stored voices are: an
     * Aura id handed to Azure is not a voice, it is a 400.
     *
     * ⚠ IT IS A LOOKUP BY SERVICE, NEVER A TWO-WAY TEST, and it used to be one:
     * `provider === 'azure' ? opts.azureVoice : opts.auraModel`. That was correct
     * while there were two paid services and silently wrong the moment there were
     * five — OpenAI, Google Cloud and ElevenLabs each fell to the ELSE branch and were
     * handed a DEEPGRAM voice id. Practice Mode and the spoken Settings help pass all
     * the overrides on every utterance, so on those three services the partner's every
     * line was refused and fell back to the device voice. Third instance of this exact
     * shape after the provider whitelist and the cost rates; an unknown service must
     * fall through to its own stored voice, never to another service's.
     */
    const model = voiceOverrideFor(provider, opts) || models[provider];
    lastUsed = { provider, voice: model };
    // ⚠ THE DEVICE'S VOICE MAY STILL BE TALKING (December 28 2026): it says a sentence the
    // paid voice failed on, and the paid voice knows nothing about it, so the next reply
    // used to play over the top in a second voice. The newer sentence takes over, exactly
    // as it does when the device's voice is the one in use.
    if (synth.speaking || synth.pending) cancelSynth();
    const clear = whenClear(false);
    const played = clear
        ? clear.then(() => (myToken === speakToken ? paid.speak(said, { model }) : undefined))
        : paid.speak(said, { model });
    return played
        .then(() => {
            if (myToken === speakToken && speaking) {
                speaking = false;
                notifySpeaking(null);
            }
        })
        .catch((err) => {
            // Superseded or deliberately cancelled: cancel() has already reported
            // the end, and falling back would speak something the user stopped.
            if (myToken !== speakToken) return;
            // The paid voice failed. Say it anyway with the browser's own voice —
            // the one outcome that is never acceptable is that the user pressed a
            // button and nothing was said.
            if (onFallback) onFallback(err && err.message ? err.message : String(err));
            // The device voice is what the user actually hears for this utterance, so
            // that is what the turn must record — this is the case the field is for.
            lastUsed = { provider: 'browser', voice: opts.voiceURI || selectedVoiceURI || null, fellBack: true };
            return speakDevice(said, opts, myToken);
        });
}

/*
 * How to say a name the voice gets wrong. Set once at startup to
 * pronunciation.apply; a hook rather than an import so this module stays free of the
 * data layer, and so it degrades to plain text when nothing has wired it.
 */
let pronouncer = null;
export function setPronouncer(fn) {
    pronouncer = typeof fn === 'function' ? fn : null;
}
function pronounce(text) {
    if (!pronouncer || !text) return text;
    // A pronouncer that throws must never cost the user their voice.
    try { return pronouncer(text) || text; } catch { return text; }
}

export function cancel() {
    speakToken++; // invalidate any pending utterance's finish handler
    cancelSynth();
    // EVERY constructed backend, not just the current one: the provider can change
    // while an utterance is still playing, and a cancel that reached only the new
    // backend would leave the old one talking with nothing able to stop it.
    for (const b of Object.values(backends)) if (b) b.cancel();
    if (speaking) {
        speaking = false;
        notifySpeaking(null);
    }
}

export function getVoices() {
    return synth.getVoices();
}

// --- Voice quality tier (Ken, July 31 2026) ---
//
// WHY: Apple's higher-quality downloadable voices carry the SAME `name` as their
// compact sibling — an Enhanced "Ava" and a compact "Ava" are distinguishable only
// by voiceURI (com.apple.voice.enhanced.en-US.Ava vs ...compact...). So a picker
// showing "name (lang)" lists two identical-looking entries and gives the user no
// way to tell which is which, or whether downloading a better voice changed
// anything at all. With 68 voices on an iPad that is a list you cannot navigate.
//
// This also answers a question we cannot answer from the desktop: the published
// record disagrees with itself about whether iOS exposes Enhanced/Premium voices
// to the Web Speech API at all. Labelling the tier makes it a thing you can SEE on
// the device rather than a claim to trust.
//
// The tier is parsed from the voiceURI (falling back to the name) because that is
// where every engine puts it:
//   Apple    com.apple.voice.{compact,enhanced,premium}.en-US.Ava
//   Edge     "Microsoft Ava Online (Natural) - English (United States)"
//   Google   "Google US English"  — no tier, correctly labelled with none
//
// Matching is word-boundaried so a name that merely contains a tier word as a
// substring cannot be mislabelled. A voice with no recognizable tier gets no
// label at all rather than a guess — on Windows that means the labels are exactly
// what they were before this existed.
const QUALITY_TIERS = [
    [/(^|[^a-z])premium([^a-z]|$)/i, 'Premium'],
    [/(^|[^a-z])enhanced([^a-z]|$)/i, 'Enhanced'],
    [/(^|[^a-z])natural([^a-z]|$)/i, 'Natural'],
    [/(^|[^a-z])neural([^a-z]|$)/i, 'Neural'],
    [/(^|[^a-z])compact([^a-z]|$)/i, 'Compact'],
];

export function voiceQuality(voice) {
    if (!voice) return '';
    const hay = `${voice.voiceURI || ''} ${voice.name || ''}`;
    for (const [pattern, label] of QUALITY_TIERS) {
        if (pattern.test(hay)) return label;
    }
    return '';
}

// --- Novelty voices (Ken, July 31 2026) ---
//
// Measured on iPadOS: 19 of the 68 voices on offer are Apple's 1980s-era set —
// Bahh, Boing, Zarvox, Trinoids and friends. For someone choosing the voice they
// will SPEAK AS, a list where a quarter of the entries are gag voices is not a
// richer choice, it is a longer scroll to get past — and scrolling is a real cost
// for the motor control this app is built around.
//
// MATCHED BY EXPLICIT ID, NOT BY PREFIX, and that is deliberate. They all live
// under com.apple.speech.synthesis.voice.*, but so does Alex — a genuinely good
// macOS voice — so a prefix rule would hide a voice someone might actually want.
// This is exactly the roster measured on the device, nothing inferred.
//
// Hiding is REVERSIBLE: Settings has a checkbox to show them again, because a user
// may legitimately want Whisper, and a list that silently omits something offers no
// way to discover that it did.
const NOVELTY_VOICE_IDS = new Set([
    'Albert', 'BadNews', 'Bahh', 'Bells', 'Boing', 'Bubbles', 'Cellos', 'Deranged',
    'Fred', 'GoodNews', 'Hysterical', 'Junior', 'Kathy', 'Organ', 'Princess',
    'Ralph', 'Trinoids', 'Whisper', 'Zarvox',
]);

export function isNoveltyVoice(voice) {
    if (!voice || !voice.voiceURI) return false;
    const m = /^com\.apple\.speech\.synthesis\.voice\.([A-Za-z]+)$/.exec(voice.voiceURI);
    return !!m && NOVELTY_VOICE_IDS.has(m[1]);
}

// The voices to offer, with the novelty ones dropped unless the user asked to see
// them. Everything that lists or auto-picks a voice goes through this, so the
// pickers and Practice Mode's Auto can never disagree about what is on offer.
export function usableVoices(includeNovelty = false) {
    const all = getVoices();
    if (includeNovelty) return all;
    const kept = all.filter((v) => !isNoveltyVoice(v));
    // Never hide everything: if a device somehow offers nothing but novelty voices,
    // a voice that sounds silly beats no voice at all.
    return kept.length ? kept : all;
}

// The one label both voice pickers use, so they can never drift apart. The tier
// sits directly after the name because that is what disambiguates two otherwise
// identical entries, and the eye scans the name first.
//
// A tier already spelled out in the name is not repeated: Edge names its cloud
// voices "Microsoft Ava Online (Natural) - English (United States)", which would
// otherwise render as "…(Natural) — Natural". Apple's names never carry the tier,
// which is the whole problem, so they always get the suffix.
export function voiceLabel(voice) {
    const quality = voiceQuality(voice);
    const nameCarriesIt = quality &&
        new RegExp(`(^|[^a-z])${quality}([^a-z]|$)`, 'i').test(voice.name || '');
    return quality && !nameCarriesIt
        ? `${voice.name} — ${quality} (${voice.lang})`
        : `${voice.name} (${voice.lang})`;
}

export function onVoicesReady(callback) {
    const voices = synth.getVoices();
    if (voices.length > 0) {
        callback(voices);
    }
    synth.onvoiceschanged = () => callback(synth.getVoices());
}
