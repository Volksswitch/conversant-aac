/*
 * "Just listening" (Ken, December 7 2026). The user is overhearing other people, not
 * being spoken to, and may want to join in. While it is on: no holding phrases, options
 * that are ways to join in, and a new set no faster than the "keep options up" setting.
 * Saying anything turns it off.
 *
 * app.js cannot be loaded by a test, so its part is guarded in the source; the timing
 * rule, the quiet holding phrases, the setting and the button's place in the Context
 * band are tested directly. The whole path is checked in the real app separately.
 */
import { resetLocalStorage, resetSpoken, spokenTexts } from './env.mjs';
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as placeholders from '../app/js/placeholders.js';
import * as storage from '../app/js/storage.js';
import * as convLogic from '../app/js/conversation-logic.js';
import * as bands from '../app/js/express-bands.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

beforeEach(() => {
    placeholders.setQuiet(false);
    placeholders.stop();
    placeholders.setUserSpeakingGate(() => false);
    placeholders.resetConversation();
    resetLocalStorage();
    resetSpoken();
});

// ---------------------------------------------------------------- the timing rule

test('the first set is asked for at once', () => {
    assert.equal(convLogic.justListeningWait({ now: 1000, shownAt: 0, holdMs: 8000, busy: false }), 0);
});

test('a pause soon after a set appeared waits for the rest of the hold time', () => {
    assert.equal(convLogic.justListeningWait({ now: 13000, shownAt: 10000, holdMs: 8000, busy: false }), 5000);
});

test('a pause after the hold time asks at once', () => {
    assert.equal(convLogic.justListeningWait({ now: 20000, shownAt: 10000, holdMs: 8000, busy: false }), 0);
});

test('a pause while a request is on its way is held, not sent', () => {
    assert.equal(convLogic.justListeningWait({ now: 20000, shownAt: 10000, holdMs: 8000, busy: true }), null);
});

test("a tester's minute: about 5 requests instead of 13", () => {
    // The 13 pauses from the December 5 2026 report (seconds after listening began),
    // with each answer taking 3 seconds, as measured there.
    const pauses = [3.7, 4.5, 5.7, 9.0, 9.7, 20.7, 23.4, 29.1, 31.4, 32.7, 37.7, 51.6, 56.2];
    const hold = 8, ai = 3;
    let shownAt = 0, busyUntil = 0, waitingUntil = null, again = false, sent = 0;
    const send = (t) => { sent++; busyUntil = t + ai; };
    const events = [];
    for (const p of pauses) events.push(p);
    // Step through time in tenths of a second.
    for (let t = 0; t <= 80; t = Math.round((t + 0.1) * 10) / 10) {
        if (busyUntil && t >= busyUntil) {
            busyUntil = 0; shownAt = t;
            if (again) { again = false; const w = convLogic.justListeningWait({ now: t, shownAt, holdMs: hold, busy: false }); waitingUntil = t + w; }
        }
        if (waitingUntil !== null && t >= waitingUntil) { waitingUntil = null; send(t); }
        if (events.length && t >= events[0]) {
            events.shift();
            if (waitingUntil !== null) continue;
            const w = convLogic.justListeningWait({ now: t, shownAt, holdMs: hold, busy: !!busyUntil });
            if (w === null) again = true;
            else if (w === 0) send(t);
            else waitingUntil = t + w;
        }
    }
    assert.ok(sent <= 6, `asked ${sent} times`);
    assert.ok(sent >= 4, `still kept up with the talk: asked ${sent} times`);
});

// ---------------------------------------------------------------- holding phrases

test('while quiet, a pause starts no holding phrase', async () => {
    storage.savePlaceholderSettings(0.02, 0.02, 2);
    placeholders.setQuiet(true);
    placeholders.arm();
    await placeholders.start();
    await sleep(100);
    assert.equal(spokenTexts.length, 0);
});

test('turning quiet on ends a ladder already waiting to speak', async () => {
    storage.savePlaceholderSettings(0.05, 5, 2);
    placeholders.arm();
    placeholders.setQuiet(true);
    await sleep(120);
    assert.equal(spokenTexts.length, 0);
});

test('after quiet is turned off, the next pause brings holding phrases back', async () => {
    storage.savePlaceholderSettings(0.02, 5, 2);
    placeholders.setQuiet(true);
    placeholders.setQuiet(false);
    placeholders.arm();
    await sleep(80);
    assert.equal(spokenTexts.length, 1);
});

test('"Hold on" still has a phrase to say while quiet', () => {
    placeholders.setQuiet(true);
    assert.ok(placeholders.phraseOnDemand());
});

// ---------------------------------------------------------------- the setting

test('keep options up defaults to 8 seconds and keeps a listed choice', () => {
    assert.equal(storage.loadJustListeningHold(), 8);
    storage.saveJustListeningHold(15);
    assert.equal(storage.loadJustListeningHold(), 15);
    storage.saveJustListeningHold(7);   // not offered
    assert.equal(storage.loadJustListeningHold(), 8);
});

// ---------------------------------------------------------------- the button

test('the button sits after topics and before feelings in the Context band', () => {
    const sorted = bands.sortContext([
        { type: 'feeling', text: 'Happy' }, { type: 'listening' }, { type: 'partner', name: 'Mom' },
    ]);
    assert.deepEqual(sorted.map((x) => x.type), ['partner', 'listening', 'feeling']);
});

// ---------------------------------------------------------------- app.js, guarded in the source

const appCode = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
const fn = (name) => {
    const start = appCode.search(new RegExp(`function ${name}\\(`));
    assert.ok(start > -1, `app.js has no function ${name}`);
    return appCode.slice(start, appCode.indexOf('\n}\n', start));
};

test('saying anything turns Just listening off', () => {
    assert.match(fn('speakUserStatement'), /if \(justListening\) setJustListening\(false\)/);
});

test('a pause while just listening goes through the timed request, not straight to the AI', () => {
    const body = fn('handleSilencePeriod');
    const timed = body.indexOf('requestOptionsWhileListening()');
    const direct = body.indexOf('await generateOptions(text)');
    assert.ok(timed > -1 && direct > -1 && timed < direct);
});

test('switching it changes the holding phrases with it', () => {
    assert.match(fn('setJustListening'), /placeholders\.setQuiet\(justListening\)/);
});

test('End conversation turns it off', () => {
    const body = fn('clearInfluencers');
    assert.match(body, /justListening = false/);
    assert.match(body, /placeholders\.setQuiet\(false\)/);
});

test('the AI is told the user is overhearing, only while it is on', () => {
    assert.match(fn('buildSituationBlock'), /if \(justListening\) \{[\s\S]*?NOT being spoken to/);
});
