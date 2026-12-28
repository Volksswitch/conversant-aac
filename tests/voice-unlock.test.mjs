/* A tap that cannot wake the sound (December 28 2026), for each paid voice.
 *
 * Every tap wakes the voices, so the app can speak later without one. The browser may
 * refuse, and its refusal arrives after the call has returned. Uncaught, it went to the
 * handler for the app failing to start, which put a red card on screen over a tap that
 * had worked.
 */
import './env.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as azure from '../app/js/tts-azure.js';
import * as deepgram from '../app/js/tts-deepgram.js';
import * as rest from '../app/js/tts-rest.js';
import * as catalog from '../app/js/speech-catalog.js';

const make = {
    Azure: () => azure.createVoice({ getKey: () => 'k', getRegion: () => 'eastus' }),
    Deepgram: () => deepgram.createVoice({ getKey: () => 'k' }),
    ElevenLabs: () => rest.createVoice({ provider: catalog.TTS_PROVIDERS.elevenlabs, getKey: () => 'k' }),
};

for (const [name, voice] of Object.entries(make)) {
    for (const [what, resume] of [
        ['refuses', () => Promise.reject(new Error('Failed to start the audio device'))],
        ['answers nothing, as an old browser does', () => undefined],
    ]) {
        test(`${name}: a tap whose sound the browser ${what} raises no error`, async () => {
            const real = globalThis.window.AudioContext;
            const uncaught = [];
            const note = (err) => uncaught.push(err.message);
            let asked = 0;
            globalThis.window.AudioContext = function () {
                return { state: 'suspended', currentTime: 0, destination: {}, resume() { asked++; return resume(); } };
            };
            process.on('unhandledRejection', note);
            try {
                voice().unlock();
                await new Promise((r) => setTimeout(r, 20));
                assert.equal(asked, 1, 'the sound was asked to wake');
                assert.deepEqual(uncaught, []);
            } finally {
                process.off('unhandledRejection', note);
                globalThis.window.AudioContext = real;
            }
        });
    }
}
