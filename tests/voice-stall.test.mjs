/* A paid voice whose download stalls part-way (December 28 2026), through tts.speak.
 *
 * The time limit used to end when the service STARTED to answer. A download that stalled
 * after that could not be stopped, and every later sentence waited behind it for good.
 * The stalled body here never settles, not even when the request is aborted, which is the
 * worst a connection can do.
 */
import './env.mjs';
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import * as tts from '../app/js/tts.js';

const never = () => new Promise(() => {});
const whole = () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(64),
    blob: async () => ({ arrayBuffer: async () => new ArrayBuffer(64) }) });
const stalled = () => ({ ok: true, status: 200, arrayBuffer: never, blob: never });

// ⚠ ONE LIST FOR THE WHOLE FILE. Each voice keeps the audio it first made, so a list made
// inside a test is not the one a later test's sounds reach.
const played = [];
let onSound = () => {};
function fakeAudio() {
    return {
        state: 'running', currentTime: 0, sampleRate: 48000, resume: async () => {},
        decodeAudioData: async () => ({ duration: 1 }),
        createBufferSource: () => ({
            connect() {}, stop() {}, onended: null,
            start() { played.push('sound'); onSound(); queueMicrotask(() => this.onended && this.onended()); },
        }),
        destination: {},
    };
}
// Lets waiting promises run without real time passing.
const settle = async () => { for (let i = 0; i < 50; i++) await Promise.resolve(); };

for (const [service, voice] of [['azure', 'en-US-AvaMultilingualNeural'], ['elevenlabs', 'voice-a']]) {
    test(`${service}: a stopped sentence whose download stalled does not hold up the next one`, async () => {
        const realFetch = globalThis.fetch, realAudio = globalThis.window.AudioContext;
        played.length = 0;
        globalThis.window.AudioContext = function () { return fakeAudio(); };
        try {
            tts.setProvider(service, { getKey: () => 'k', getRegion: () => 'eastus' });
            tts.setPaidVoice(service, voice);
            globalThis.fetch = async () => stalled();
            tts.speak('This one stalls');
            await new Promise((r) => setTimeout(r, 20));
            tts.cancel();
            globalThis.fetch = async () => whole();
            const spoken = await Promise.race([
                tts.speak('The next reply').then(() => true),
                new Promise((r) => setTimeout(() => r(false), 1000)),
            ]);
            assert.equal(spoken, true, 'the next reply is said');
            assert.equal(tts.lastVoiceUsed().fellBack, undefined, 'and in the paid voice');
            assert.ok(played.length);
        } finally {
            globalThis.fetch = realFetch; globalThis.window.AudioContext = realAudio;
            tts.setProvider('builtin');
        }
    });

    test(`${service}: a download that stalls is given up on, and the device voice says it`, async () => {
        const realFetch = globalThis.fetch, realAudio = globalThis.window.AudioContext;
        globalThis.window.AudioContext = function () { return fakeAudio(); };
        globalThis.fetch = async () => stalled();
        let why = null;
        tts.onFallbackToBrowser((m) => { why = m; });
        tts.setProvider(service, { getKey: () => 'k', getRegion: () => 'eastus' });
        tts.setPaidVoice(service, voice);
        mock.timers.enable({ apis: ['setTimeout'] });
        try {
            tts.speak(`Stalls and is never stopped, ${service}`);
            await settle();
            mock.timers.tick(5000);
            await settle();
            assert.equal(why, null, 'a slow download is given its time');
            mock.timers.tick(6000);
            await settle();
            assert.match(String(why), /took too long/);
            assert.equal(tts.lastVoiceUsed().fellBack, true);
        } finally {
            mock.timers.reset();
            tts.cancel();
            globalThis.fetch = realFetch; globalThis.window.AudioContext = realAudio;
            tts.onFallbackToBrowser(null);
            tts.setProvider('builtin');
        }
    });
}

// The device's voice says a sentence the paid voice failed on. If the service was back by
// the user's next reply, that reply played on top of it, in a second voice.
test('a reply in the paid voice stops a device-voice sentence still being said', async () => {
    const realFetch = globalThis.fetch, realAudio = globalThis.window.AudioContext;
    const synth = globalThis.window.speechSynthesis;
    const realSpeak = synth.speak, realCancel = synth.cancel;
    let talking = null, overlapped = false;
    synth.speaking = false;
    synth.speak = (u) => { talking = u; synth.speaking = true; if (u.onstart) u.onstart(); };   // a long sentence
    synth.cancel = () => { const u = talking; talking = null; synth.speaking = false; if (u && u.onend) u.onend(); };
    onSound = () => { if (talking) overlapped = true; };
    globalThis.window.AudioContext = function () { return fakeAudio(); };
    try {
        tts.setProvider('azure', { getKey: () => 'k', getRegion: () => 'eastus' });
        globalThis.fetch = async () => ({ ok: false, status: 500 });
        const first = tts.speak('Said in the device voice');
        for (let i = 0; i < 100 && !talking; i++) await new Promise((r) => setTimeout(r, 5));
        assert.ok(talking, 'the device voice is saying the first reply');
        globalThis.fetch = async () => whole();
        played.length = 0; overlapped = false;
        await tts.speak('Said in the paid voice');
        assert.ok(played.length, 'the second reply was said');
        assert.equal(overlapped, false, 'and never over the first');
        await first;
    } finally {
        onSound = () => {};
        synth.speak = realSpeak; synth.cancel = realCancel; synth.speaking = false;
        globalThis.fetch = realFetch; globalThis.window.AudioContext = realAudio;
        tts.setProvider('builtin');
    }
});
