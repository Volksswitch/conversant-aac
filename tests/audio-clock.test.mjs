// audio-clock.js: telling audio that is running from audio that only says it is
// (Ken's iPad, left open overnight, November 25 2026).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as clock from '../app/js/audio-clock.js';

// A fake context. `moving` decides whether its clock advances while the check waits.
function fakeCtx({ state = 'running', moving = true } = {}) {
    return {
        state, moving, currentTime: 10, closed: false,
        close() { this.closed = true; this.state = 'closed'; return Promise.resolve(); },
    };
}
// The check's wait: advances every moving clock by the time waited.
function waitFor(...ctxs) {
    return async (ms) => { for (const c of ctxs) if (c.moving) c.currentTime += ms / 1000; };
}

beforeEach(() => clock._reset());

test('a running clock reads as running, a still one as stopped', async () => {
    const ok = fakeCtx();
    const dead = fakeCtx({ moving: false });
    assert.equal(await clock.check(ok, 400, waitFor(ok)), 'running');
    assert.equal(await clock.check(dead, 400, waitFor(dead)), 'stopped');
});

test('a context that is not running reports its own state, without waiting', async () => {
    let waited = false;
    const s = fakeCtx({ state: 'suspended', moving: false });
    assert.equal(await clock.check(s, 400, async () => { waited = true; }), 'suspended');
    assert.equal(waited, false);
    assert.equal(await clock.check(null), 'none');
});

test('describe names every context the app has made, and only those', async () => {
    const listening = fakeCtx();
    const voice = fakeCtx({ moving: false });
    clock.register('listening', () => listening);
    clock.register('Deepgram voice', () => voice);
    clock.register('tone', () => null);              // not made yet
    const line = await clock.describe({ wait: waitFor(listening, voice) });
    assert.match(line, /listening running/);
    assert.match(line, /Deepgram voice STOPPED/);
    assert.doesNotMatch(line, /tone/);
});

test('describe says so when nothing has been made', async () => {
    assert.equal(await clock.describe(), 'no audio made yet');
});

test('replaceStopped closes only a stopped context, and says when it happens twice', async () => {
    let listening = fakeCtx({ moving: false });
    const voice = fakeCtx();
    clock.register('listening', () => listening);
    clock.register('Deepgram voice', () => voice);
    const first = await clock.replaceStopped({ wait: waitFor(listening, voice) });
    assert.deepEqual(first.replaced, ['listening']);
    assert.equal(first.again, false);
    assert.equal(listening.closed, true);
    assert.equal(voice.closed, false);

    listening = fakeCtx({ moving: false });          // the new one stops too
    const second = await clock.replaceStopped({ wait: waitFor(listening, voice) });
    assert.deepEqual(second.replaced, ['listening']);
    assert.equal(second.again, true, 'a new connection did not help: time to reload');
    assert.match(await clock.describe({ wait: waitFor(listening, voice) }), /replaced this session: 2/);
});

test('a context that starts moving between the two checks is kept', async () => {
    const slow = fakeCtx({ moving: false });
    clock.register('listening', () => slow);
    let calls = 0;
    const wait = async (ms) => { calls++; if (calls >= 2) slow.moving = true; if (slow.moving) slow.currentTime += ms / 1000; };
    const r = await clock.replaceStopped({ wait });
    assert.deepEqual(r.replaced, []);
    assert.equal(slow.closed, false);
});

test('guardPlayback: a clock that does not move fails the sound quickly', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const c = fakeCtx({ moving: false });
    let stopped = 0, overdue = 0;
    clock.guardPlayback(c, 12, { onStopped: () => stopped++, onOverdue: () => overdue++ });
    t.mock.timers.tick(800);
    assert.equal(stopped, 1);
    t.mock.timers.tick(10_000);
    assert.equal(stopped, 1, 'fires once');
    assert.equal(overdue, 0);
});

test('guardPlayback: a sound past its end with no end report is let go', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const c = fakeCtx();
    let stopped = 0, overdue = 0;
    clock.guardPlayback(c, 12, { onStopped: () => stopped++, onOverdue: () => overdue++ });
    c.currentTime = 10.5; t.mock.timers.tick(800);   // moving: no early failure
    c.currentTime = 15; t.mock.timers.tick(5000);    // past the end + 3 s
    assert.equal(stopped, 0);
    assert.equal(overdue, 1);
});

test('guardPlayback: clearing it stops both checks', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const c = fakeCtx({ moving: false });
    let fired = 0;
    const clear = clock.guardPlayback(c, 12, { onStopped: () => fired++, onOverdue: () => fired++ });
    clear();
    t.mock.timers.tick(20_000);
    assert.equal(fired, 0);
});

// ---- the monitor (Ken, November 25 2026) ----

// A context that can also play the monitor's silent nudge. `pausedWhenIdle`: the
// clock moves only while a sound plays (a device saving power); `dead`: never moves.
function nudgeable({ pausedWhenIdle = false, dead = false } = {}) {
    const c = fakeCtx({ moving: !pausedWhenIdle && !dead });
    c.sampleRate = 48000;
    c.destination = {};
    c.createBuffer = () => ({});
    c.createBufferSource = () => ({
        connect() {},
        start() { if (!dead) c.moving = true; },
        stop() { if (pausedWhenIdle) c.moving = false; },
    });
    return c;
}

test('monitor: a clock the device only paused is woken by the silent sound and kept', async () => {
    const c = nudgeable({ pausedWhenIdle: true });
    clock.register('Deepgram voice', () => c, { inUse: () => false });
    const r = await clock.monitorOnce({ wait: waitFor(c) });
    assert.deepEqual(r.replaced, []);
    assert.equal(c.closed, false);
    assert.ok((await clock.describe({ wait: waitFor(c) })).includes('idle pauses seen (harmless): 1'));
});

test('monitor: a clock that stays stopped with sound playing is replaced', async () => {
    const c = nudgeable({ dead: true });
    clock.register('Deepgram voice', () => c, { inUse: () => false });
    const r = await clock.monitorOnce({ wait: waitFor(c) });
    assert.deepEqual(r.replaced, ['Deepgram voice']);
    assert.equal(c.closed, true);
});

test('monitor: a connection in use is never touched, even if stopped', async () => {
    const c = nudgeable({ dead: true });
    clock.register('listening', () => c);
    clock.setInUse('listening', () => true);
    const r = await clock.monitorOnce({ wait: waitFor(c) });
    assert.deepEqual(r.replaced, []);
    assert.equal(c.closed, false);
});

test('monitor: a running clock is left alone and nothing is counted', async () => {
    const c = nudgeable();
    clock.register('tone', () => c, { inUse: () => false });
    const r = await clock.monitorOnce({ wait: waitFor(c) });
    assert.deepEqual(r.replaced, []);
    assert.ok(!(await clock.describe({ wait: waitFor(c) })).includes('idle pauses'));
});

test('a new context whose clock has not started yet is "not started", and kept', async () => {
    const fresh = nudgeable({ dead: true });
    fresh.currentTime = 0;                    // measured in Chrome: 0 for ~0.7 s at first
    assert.equal(await clock.check(fresh, 400, waitFor(fresh)), 'not started');
    clock.register('tone', () => fresh, { inUse: () => false });
    assert.deepEqual((await clock.monitorOnce({ wait: waitFor(fresh) })).replaced, []);
    assert.deepEqual((await clock.replaceStopped({ wait: waitFor(fresh) })).replaced, []);
    assert.equal(fresh.closed, false);
});

test('a clock still at 0 long after it was first seen is stopped, not starting', async () => {
    let t = 1000;
    clock._setNow(() => t);
    const stuck = fakeCtx({ moving: false });
    stuck.currentTime = 0;
    assert.equal(await clock.check(stuck, 400, waitFor(stuck)), 'not started');
    t += clock.NEVER_STARTED_MS - 1;
    assert.equal(await clock.check(stuck, 400, waitFor(stuck)), 'not started');
    t += 1;
    assert.equal(await clock.check(stuck, 400, waitFor(stuck)), 'stopped');
});

test('Ken\'s iPad, November 30 2026: a replacement that never starts leads to a reload', async () => {
    let t = 1000;
    clock._setNow(() => t);
    // The overnight failure: a clock that ran for hours and stopped.
    let voice = fakeCtx({ moving: false });
    clock.register('Deepgram voice', () => voice);
    const first = await clock.replaceStopped({ wait: waitFor(voice) });
    assert.deepEqual(first.replaced, ['Deepgram voice']);
    assert.equal(first.again, false);
    // Its replacement says "running" but its clock never leaves 0.
    voice = fakeCtx({ moving: false });
    voice.currentTime = 0;
    assert.deepEqual((await clock.replaceStopped({ wait: waitFor(voice) })).replaced, [],
        'just made: given time to start');
    t += clock.NEVER_STARTED_MS;
    const second = await clock.replaceStopped({ wait: waitFor(voice) });
    assert.deepEqual(second.replaced, ['Deepgram voice']);
    assert.equal(second.again, true, 'a new connection did not help: time to reload');
});

test('guardPlayback gives a clock that has not started yet longer', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const c = fakeCtx({ moving: false });
    c.currentTime = 0;
    let stopped = 0;
    clock.guardPlayback(c, 1, { onStopped: () => stopped++, onOverdue: () => {} });
    t.mock.timers.tick(1000);
    assert.equal(stopped, 0, 'not yet: a new clock can take most of a second to start');
    c.currentTime = 0.4;                      // it started
    t.mock.timers.tick(1500);
    assert.equal(stopped, 0);
});

test('setInUse before the owner registers is kept when it does', async () => {
    const c = nudgeable({ dead: true });
    clock.setInUse('listening', () => true);
    clock.register('listening', () => c);
    assert.deepEqual((await clock.monitorOnce({ wait: waitFor(c) })).replaced, []);
});

// ---- an iPhone's resting connections (Ken's test, December 26 2026) ----

test('on an iPhone the monitor leaves a resting connection alone, however often it reads stopped', async () => {
    const c = nudgeable({ dead: true });
    clock.register('tone', () => c, { inUse: () => false });
    for (let i = 0; i < 4; i++) {
        const r = await clock.monitorOnce({ wait: waitFor(c), replace: false });
        assert.deepEqual(r, { replaced: [], again: false }, 'nothing replaced, so no reload');
    }
    assert.equal(c.closed, false);
});

test('the next tap replaces it, unless it is in use or has moved since', async () => {
    let busy = false;
    const c = nudgeable({ dead: true });
    clock.register('tone', () => c, { inUse: () => busy });
    assert.equal(clock.refreshLeftStopped(), 0, 'nothing noted yet');
    await clock.monitorOnce({ wait: waitFor(c), replace: false });
    busy = true;
    assert.equal(clock.refreshLeftStopped(), 0, 'in use');
    busy = false;
    await clock.monitorOnce({ wait: waitFor(c), replace: false });
    c.currentTime += 1;
    assert.equal(clock.refreshLeftStopped(), 0, 'it was only resting');
    await clock.monitorOnce({ wait: waitFor(c), replace: false });
    assert.equal(clock.refreshLeftStopped(), 1);
    assert.equal(c.closed, true);
});

// app.js cannot be loaded by a test, so what it decides is checked in its source.
test('app.js: an iPhone\'s idle check never reloads the app, and opening the microphone counts as in use', async () => {
    const { readFileSync } = await import('node:fs');
    const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
    assert.match(app, /monitorOnce\(\{ replace: !platform\.isIPhone\(\) \}\)/);
    assert.match(app, /setInUse\('listening', \(\) => isListening \|\| stt\.isOpening\(\)\)/);
    const busy = app.slice(app.indexOf('function conversationInProgress'), app.indexOf('function conversationInProgress') + 300);
    assert.match(busy, /stt\.isOpening\(\)/, 'and no reload while it opens');
    assert.match(app, /tts\.setBeforeSound\(stt\.beforeSound\)/);
});
