// The "Before you use Conversant" notice (Ken, December 7 2026): shown once per device
// until "I understand", including to existing users; never a gate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as b from '../app/js/before-you-use.js';

test('switched off: not shown, unless the address asks for it', () => {
    assert.equal(b.shouldShow({ enabled: false, understood: null }), false);
    assert.equal(b.shouldShow({ enabled: false, forced: true, understood: b.NOTES_VERSION }), true);
});

test('switched on: shown to a device that has never said "I understand"', () => {
    assert.equal(b.shouldShow({ enabled: true, understood: null }), true);
    assert.equal(b.shouldShow({ enabled: true, understood: undefined }), true);
});

test('switched on: not shown again once these notes were understood', () => {
    assert.equal(b.shouldShow({ enabled: true, understood: b.NOTES_VERSION }), false);
});

test('switched on: shown again when the notes change in substance', () => {
    assert.equal(b.shouldShow({ enabled: true, understood: b.NOTES_VERSION - 1 }), true);
});

test('a stored value that is not a number shows the notes rather than skipping them', () => {
    assert.equal(b.shouldShow({ enabled: true, understood: 'junk' }), true);
});

test('the address switch', () => {
    assert.equal(b.forcedByAddress('?before-you-use'), true);
    assert.equal(b.forcedByAddress('?x=1&before-you-use'), true);
    assert.equal(b.forcedByAddress(''), false);
    assert.equal(b.forcedByAddress(undefined), false);
});

// A backup or profile handed to somebody else must not tell their device they have read
// the notes, so the flag stays on this device.
test('the "understood" flag is kept out of profiles and backups', () => {
    const src = readFileSync(new URL('../app/js/storage.js', import.meta.url), 'utf8');
    const m = src.match(/const PROFILE_EXCLUDE = \[([\s\S]*?)\];/);
    assert.ok(m, 'PROFILE_EXCLUDE not found');
    assert.match(m[1], /'beforeYouUseUnderstood'/);
});

// "Continue for now" must not record "I understand", or the question route would
// silently stop the notes from coming back.
test('only "I understand" saves the flag', () => {
    const src = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
    assert.match(src, /beforeUseOkBtn'\)\.addEventListener\('click', \(\) => leaveBeforeYouUse\(true\)\)/);
    assert.match(src, /beforeUseLaterBtn'\)\.addEventListener\('click', \(\) => leaveBeforeYouUse\(false\)\)/);
});
