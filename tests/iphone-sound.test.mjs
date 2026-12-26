/* The sound failures Ken's iPhone test found (iPhone 16 Pro, iOS 27.2.1, 0.15.51,
 * December 26 2026), each driven through the REAL stt.js, tts.js, audio-session.js and
 * audio-clock.js with a fake microphone, audio and recognizer.
 *
 * WHAT THESE CANNOT SHOW: how an iPhone really changes between recording and playing, or
 * how long that takes. They show the app no longer asks for both at once, and what it
 * does when the sound does not come back. The phone has to show the rest.
 */
import { env, FakeWS, audioCtl, audioSessionFake, makeAudioContextClass, mic, appButton,
    freshStt, onIpad, offIpad, tick, frame } from './listening-fakes.mjs';
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';

// The device's own voice, under the test's control: each sentence ends when told to.
const said = [];
globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
globalThis.window.SpeechSynthesisUtterance = globalThis.SpeechSynthesisUtterance;
Object.assign(globalThis.window.speechSynthesis, {
    speaking: false, pending: false, paused: false, cancel() {}, getVoices: () => [],
    speak(u) { said.push({ u, at: Date.now(), recording: recorder ? recorder.capturing : false }); if (u.onstart) u.onstart(); },
});
let recorder = null;
const tts = await import('../app/js/tts.js');

let current = null;
let unhook = null;
/** stt and tts joined the way app.js joins them. */
function join(stt) {
    tts.onSpeakingChange((speaking, text) => {
        if (stt !== current) return;
        if (speaking) stt.noteSpokenStart(text); else stt.noteSpokenEnd();
    });
    tts.setBeforeSound(stt.beforeSound);
}
afterEach(async () => {
    tts.cancel();
    if (current) {
        current.stopListening();
        current._setIphoneCheckForTest(() => false);
        await offIpad(current);
    }
    current = null; recorder = null; said.length = 0; mic.plan.length = 0;
    env.setHidden(false);
    await tick(180);   // speech waits 150 ms after a cancel
});

async function ownHearing({ iphone = true } = {}) {
    const stt = await freshStt();
    current = stt;
    const heard = [], checkpoints = [], btn = appButton();
    stt.init({ onResult: (t) => heard.push(t), onSilence: (t) => checkpoints.push(t),
        onStatus: btn.onStatus, onPartnerSpeech() {}, source: 'builtin' });
    recorder = env.recognitions[env.recognitions.length - 1];
    if (iphone) { await onIpad(stt); stt._setIphoneCheckForTest(() => true); }
    join(stt);
    stt.startListening();
    assert.equal(recorder.capturing, true);
    return { stt, btn, checkpoints };
}

async function paidHearing() {
    globalThis.window.AudioContext = makeAudioContextClass();
    const stt = await freshStt();
    current = stt;
    const btn = appButton();
    stt.init({ onResult() {}, onSilence() {}, onStatus: btn.onStatus, onPartnerSpeech() {},
        source: 'deepgram', getDeepgramKey: () => 'k' });
    await onIpad(stt);
    join(stt);
    stt.startListening();
    await tick();
    FakeWS.last.open();
    assert.equal(btn.lit, true);
    return { stt, btn };
}

// ---- the iPhone's own hearing and own voice (D4) ---------------------------------

test('a holding phrase in the phone\'s own voice waits for the phone to stop recording', async () => {
    const { stt, btn } = await ownHearing();
    recorder.emitFinal('How are you?');
    const done = tts.speak('Let me think.');
    assert.equal(said.length, 0, 'not while the phone is recording');
    await tick(450);
    assert.equal(said.length, 1);
    assert.equal(said[0].recording, false, 'recording had stopped');
    assert.equal(btn.lit, true, 'Listen stays lit throughout');
    said[0].u.onend();
    await done;
    await tick(20);
    assert.equal(recorder.capturing, true, 'listening again afterwards');
    assert.equal(btn.lit, true);
    assert.equal(stt.getCurrentTranscript(), 'How are you?', 'nothing already heard is lost');
});

test('words still being settled when a phrase starts are kept, and are not new speech', async () => {
    const { stt } = await ownHearing();
    recorder.emitInterim('see you on Tuesday');
    const done = tts.speak('One moment, I am thinking.');
    recorder.emitFinal('See you on Tuesday.');       // the result the stop brings back
    await tick(450);
    assert.match(stt.getCurrentTranscript(), /^see you on tuesday\.?$/i, 'once, not twice');
    said[0].u.onend();
    await done;
});

test('Listen off during such a phrase stays off', async () => {
    const { stt, btn } = await ownHearing();
    const done = tts.speak('Let me think.');
    await tick(450);
    stt.stopListening();
    assert.equal(btn.lit, false);
    said[0].u.onend();
    await done;
    await tick(300);
    assert.equal(recorder.capturing, false);
    assert.equal(btn.lit, false);
});

// ---- replies that began quietly (E2) ---------------------------------------------

test('a reply waits for the phone\'s own hearing to finish stopping', async () => {
    const { stt } = await ownHearing();
    let clear = false;
    // An iPhone takes a moment to finish stopping.
    recorder.stop = function () { setTimeout(() => { this._started = false; this.onend(); }, 400); };
    stt.stopListening();                              // tapping a reply does this first
    const p = stt.beforeSound({ device: false });
    assert.ok(p, 'there is something to wait for');
    p.then(() => { clear = true; });
    await tick(500);
    assert.equal(clear, false, 'stopped, but the phone is still changing over');
    await tick(350);
    assert.equal(clear, true);
    assert.equal(stt.beforeSound({ device: false }), null, 'and nothing the next time');
});

test('an iPhone that never reports the end does not cost the user their words', async () => {
    const { stt } = await ownHearing();
    recorder.stop = () => {};                        // no end event, ever
    stt.stopListening();
    const done = tts.speak('Thank you.');
    await tick(3000);
    assert.equal(said.length, 1);
    said[0].u.onend();
    await done;
});

test('a paid voice over the phone\'s own hearing is left alone: it worked', async () => {
    const { stt } = await ownHearing();
    assert.equal(stt.beforeSound({ device: false }), null);
    assert.equal(recorder.capturing, true);
});

test('every other device speaks at once, listening untouched', async () => {
    await ownHearing({ iphone: false });
    const done = tts.speak('Let me think.');
    assert.equal(said.length, 1, 'no wait at all');
    assert.equal(recorder.capturing, true);
    said[0].u.onend();
    await done;
});

// ---- a reply tapped while the microphone was reopening (C2) -----------------------

test('a reply tapped as the microphone reopens waits, and the audio mode is not changed under it', async () => {
    const { stt, btn } = await paidHearing();
    stt.noteSpokenStart('Working that out.');
    mic.plan.push({ kind: 'ok', delayMs: 300 });
    stt.noteSpokenEnd();                              // the phrase ends; the microphone reopens
    await tick(30);
    assert.equal(stt.isOpening(), true);
    stt.stopListening();                              // the reply is tapped
    const done = tts.speak('Not much today.');
    assert.equal(audioSessionFake.type, 'play-and-record', 'left alone while the request is out');
    assert.equal(said.length, 0);
    await tick(600);
    assert.equal(said.length, 1, 'then it is said');
    assert.equal(mic.open, 0, 'with the microphone given back');
    assert.equal(audioSessionFake.type, 'playback');
    assert.equal(btn.lit, false);
    said[0].u.onend();
    await done;
});

test('a cancelled start with nothing to say still ends in playback', async () => {
    const { stt } = await paidHearing();
    stt.stopListening();
    mic.plan.push({ kind: 'ok', delayMs: 100 });
    stt.startListening();
    await tick(10);
    stt.stopListening();
    assert.equal(audioSessionFake.type, 'play-and-record');
    await tick(250);
    assert.equal(audioSessionFake.type, 'playback');
});

test('listening asked for while the app is still talking opens when it finishes', async () => {
    const { stt, btn } = await paidHearing();
    stt.stopListening();
    const done = tts.speak('A second reply.');
    await tick(20);
    const asked = mic.calls.length;
    stt.startListening();
    await tick(50);
    assert.equal(mic.calls.length, asked, 'not over the reply');
    said[said.length - 1].u.onend();
    await done;
    await tick(30);
    FakeWS.last.open();
    assert.equal(mic.calls.length, asked + 1);
    assert.equal(btn.lit, true, 'and the button lights');
});

// ---- back from the Home Screen or a locked screen (F1, F2) ------------------------

test('coming back to a microphone with no sound turns Listen off, and the next tap makes new audio', async () => {
    const { stt, btn } = await paidHearing();
    frame(0.1);
    env.setHidden(true);
    await tick(20);
    env.setHidden(false);
    await tick(20);
    FakeWS.last.open();
    assert.equal(btn.lit, true);
    const made = audioCtl.made;
    await tick(2000);                                 // no sound arrives
    assert.equal(btn.lit, false, 'the button tells the truth');
    assert.equal(mic.open, 0);
    stt.resumeListening();
    await tick();
    FakeWS.last.open();
    assert.equal(audioCtl.made, made + 1, 'a new audio connection');
    frame(0.1);
    assert.equal(btn.lit, true);
});

test('coming back to a microphone that works leaves it listening', async () => {
    const { btn } = await paidHearing();
    env.setHidden(true);
    await tick(20);
    env.setHidden(false);
    await tick(20);
    FakeWS.last.open();
    frame(0.0001);                                    // a silent room still sends sound
    await tick(2000);
    assert.equal(btn.lit, true);
    assert.equal(mic.open, 1);
});
