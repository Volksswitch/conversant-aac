/* Tier 1 — conversation-loop decision logic (app/js/conversation-logic.js).
 *
 * These pure predicates are what app.js's generateOptions uses; this is the layer
 * where the July 2026 user-started silent stall actually surfaced, and where the
 * silent-dead-end instrumentation lives. Testing them here means the tripwires are
 * no longer untested app.js code.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as cl from '../app/js/conversation-logic.js';

const snap = (over = {}) => ({
    mode: 'RESPONDING',
    palette: [{ slot: 'PREFERRED', text: 'Hi.' }],
    lastClassification: { partner_action: 'QUESTION', turn_status: 'COMPLETE', is_repair_initiator: false },
    ...over,
});

// --- shouldPlayPlaceholder ---------------------------------------------------

test('shouldPlayPlaceholder: yes for any non-repair turn (regardless of turn_status)', () => {
    assert.equal(cl.shouldPlayPlaceholder(snap({ lastClassification: { partner_action: 'GREETING', turn_status: 'COMPLETE', is_repair_initiator: false } })), true);
    assert.equal(cl.shouldPlayPlaceholder(snap()), true);
    // turn_status is now informational — an "incomplete"-looking turn still gets a
    // placeholder (it's aborted by handlePartnerResumed if the partner resumes).
    assert.equal(cl.shouldPlayPlaceholder(snap({ lastClassification: { partner_action: 'STATEMENT', turn_status: 'INCOMPLETE', is_repair_initiator: false } })), true);
});

test('shouldPlayPlaceholder: no for a repair-initiator or a missing classification', () => {
    assert.equal(cl.shouldPlayPlaceholder(snap({ lastClassification: { turn_status: 'COMPLETE', is_repair_initiator: true } })), false);
    assert.equal(cl.shouldPlayPlaceholder(snap({ lastClassification: null })), false);
});

// isQuestionFlavored / QUESTION_ACTIONS were removed August 7 2026 (Ken): choosing
// between a question-flavored and a neutral acknowledgment is exactly what forced
// the placeholder to wait for the classification. Every phrase is now partner-
// statement independent, so nothing needs the partner's action to pick one.
test('no placeholder helper depends on the partner action any more', () => {
    assert.equal(cl.isQuestionFlavored, undefined);
    assert.equal(cl.QUESTION_ACTIONS, undefined);
});

// --- looksLikeClosing (fast-path farewell detection) -------------------------

test('looksLikeClosing: matches plain farewells', () => {
    for (const t of [
        'Bye!', 'Goodbye', 'Bye bye', 'See you later', 'See ya!', 'Take care',
        'Talk to you soon', 'Talk later', 'Catch you later', 'Good night',
        'Goodnight', 'You too, bye', 'Gotta go', 'I have to go', "I'm off",
        'Have a good one', 'Nice talking to you', 'Take it easy', 'Until next time',
        'Peace out', 'So long!',
    ]) {
        assert.equal(cl.looksLikeClosing(t), true, t);
    }
});

test('looksLikeClosing: does NOT match a reopening / non-farewell reply', () => {
    for (const t of [
        'Actually, before you go, let me tell you about the meeting tomorrow',
        "Wait, I forgot to mention the thing about the car we talked about",
        "I'll call you tonight about it",           // "tonight" must not hit /night/
        'Can we meet later today to finish this up', // "later" alone must not match
        'It was last night that we went there',      // "night" alone must not match
        'How are you doing today',
        '',
        '   ',
    ]) {
        assert.equal(cl.looksLikeClosing(t), false, t);
    }
});

test('looksLikeClosing: a farewell buried in a long reply falls through (length guard)', () => {
    // A genuine goodbye we DON'T fast-path just defers to the AI — harmless.
    assert.equal(cl.looksLikeClosing('Okay well it was really great seeing you today take care now'), false);
});

// --- generationOutcome: always respond; the one empty-palette tripwire ---------

test('respond, no anomaly: a normal turn with a palette', () => {
    const o = cl.generationOutcome(snap());
    assert.equal(o.respond, true);
    assert.equal(o.anomaly, null);
});

test('respond, no anomaly: an "incomplete"-looking turn still shows a palette (no suppression)', () => {
    const o = cl.generationOutcome(snap({ lastClassification: { partner_action: 'STATEMENT', turn_status: 'INCOMPLETE', is_repair_initiator: false } }));
    assert.equal(o.respond, true);
    assert.equal(o.anomaly, null);
});

test('TRIPWIRE: an EMPTY palette (model returned no responses) logs an anomaly', () => {
    const o = cl.generationOutcome(snap({ palette: [] }));
    assert.equal(o.respond, true);
    assert.ok(o.anomaly, 'empty palette must log');
    assert.match(o.anomaly.message, /no response options generated/);
    assert.equal(o.anomaly.context, 'generateOptions');
});

test('REPAIR_OF_SELF with an initially-sparse palette is exempt from the empty-palette tripwire', () => {
    const o = cl.generationOutcome(
        snap({ mode: 'REPAIR_OF_SELF', palette: [], lastClassification: { partner_action: 'OTHER', turn_status: 'COMPLETE', is_repair_initiator: false } }));
    assert.equal(o.respond, true);
    assert.equal(o.anomaly, null, 'repair cards are filled by a follow-up prefetch');
});

// --- captureAfterUserSpeaks ---------------------------------------------------
// Ken, August 7 2026: an Express Panel phrase (or a composed statement) that OPENS a
// conversation used to leave the app idle, so the partner replied and nothing was
// captured — silently. Selecting an opener never had this bug; these pin the two
// paths together.

test('REGRESSION: an Express phrase that OPENS a conversation captures, even unarmed with auto-resume off', () => {
    assert.equal(
        cl.captureAfterUserSpeaks({ opensConversation: true, armed: false, autoResume: false }),
        true,
        'this is the reported bug: the partner answers a conversation the app is not listening to');
});

test('opening a conversation captures regardless of the auto-resume setting (matches the opener path)', () => {
    for (const autoResume of [true, false]) {
        for (const armed of [true, false]) {
            assert.equal(cl.captureAfterUserSpeaks({ opensConversation: true, armed, autoResume }), true);
        }
    }
});

test('mid-conversation, auto-resume keeps its meaning: off means idle', () => {
    assert.equal(cl.captureAfterUserSpeaks({ opensConversation: false, armed: true, autoResume: false }), false);
});

test('mid-conversation, armed + auto-resume on captures', () => {
    assert.equal(cl.captureAfterUserSpeaks({ opensConversation: false, armed: true, autoResume: true }), true);
});

test('mid-conversation, an unarmed session stays idle (the manual-Listen gate survives)', () => {
    assert.equal(cl.captureAfterUserSpeaks({ opensConversation: false, armed: false, autoResume: true }), false);
});

// CR-127. A partner turn moved ahead of a mid-turn user command is not sent twice.
test('historyForRequest sends a moved partner turn once, then only what came after', () => {
    const history = [
        { role: 'partner', text: 'So I was thinking we could get lunch Friday' },   // updated in place
        { role: 'user', text: 'Repeat what I said' },
    ];
    const out = cl.historyForRequest(history, 'So I was thinking we could get lunch Friday', 0, 'So I was thinking');
    assert.deepEqual(out.map((e) => e.text), ['So I was thinking', 'Repeat what I said', 'we could get lunch Friday']);
    assert.equal(history[0].text, 'So I was thinking we could get lunch Friday', 'the screen copy is untouched');
});

test('historyForRequest without a moved turn simply appends the partner words', () => {
    const out = cl.historyForRequest([{ role: 'user', text: 'Hi' }], 'Hello there');
    assert.deepEqual(out.map((e) => e.text), ['Hi', 'Hello there']);
});

// CR-142. The report adds what only the disk has, and never what was cleared.
test('mergeErrorGroups adds errors only the saved conversations have', () => {
    const inApp = [['c2', [{ ts: '2026-10-02T00:00:00Z', message: 'new' }]]];
    const onDisk = [
        ['c2', [{ ts: '2026-10-02T00:00:00Z', message: 'new' }]],
        ['c1', [{ ts: '2026-09-01T00:00:00Z', message: 'old' }, { ts: '2026-10-01T00:00:00Z', message: 'lost' }]],
    ];
    const { groups, added } = cl.mergeErrorGroups(inApp, onDisk);
    assert.equal(added, 2);
    assert.deepEqual(groups.map(([id]) => id), ['c2', 'c1']);
    const after = cl.mergeErrorGroups([], onDisk, '2026-09-15T00:00:00Z');
    assert.equal(after.added, 2, 'only the two after the clear');
    assert.deepEqual(after.groups.find(([id]) => id === 'c1')[1].map((e) => e.message), ['lost']);
});

// A problem report carries every error not yet sent (Ken, October 11 2026).
test('unreportedErrorGroups keeps every error newer than the mark, dating an undated one by its conversation', () => {
    const mark = '2026-10-04T19:00:00.000Z';
    const groups = [
        ['2026-10-11T19-21-06', [{ ts: '2026-10-11T19:22:00.000Z', message: 'new' }]],
        ['2026-10-01T22-20-05', [{ ts: '2026-10-01T22:22:49.675Z', message: 'sent already' }, { message: 'sent already, no time' }]],
        ['2026-09-20T08-00-00', [{ ts: '2026-09-20T08:01:00.000Z', message: 'two weeks old' }]],
        ['(none)', [{ ts: '2026-10-10T04:41:02.927Z', message: 'startup' }, { message: 'cannot be dated' }]],
    ];
    const sent = cl.unreportedErrorGroups(groups, mark);
    assert.deepEqual(sent.groups.map(([id]) => id), ['2026-10-11T19-21-06', '(none)']);
    assert.deepEqual(sent.groups.find(([id]) => id === '(none)')[1].map((e) => e.message), ['startup', 'cannot be dated'],
        'an error that cannot be dated is sent rather than lost');
    assert.equal(sent.newest, '2026-10-11T19:22:00.000Z');
    // Nothing sent yet: every error goes, however old.
    const all = cl.unreportedErrorGroups(groups, '');
    assert.ok(all.groups.some(([id]) => id === '2026-09-20T08-00-00'), 'a two-week-old error never sent is included');
    assert.equal(cl.conversationIdTime('2026-10-11T19-21-06'), '2026-10-11T19:21:06Z');
    assert.equal(cl.conversationIdTime('(none)'), '');
});

// Ken's Android tablet, October 16 2026: an error read off disk with no time was shown
// as "?", that became the mark, and "?" sorts after every date - so no later error was
// ever reported. A time that is not a date must never become, or beat, the mark.
test('unreportedErrorGroups: a "?" time is treated as no time and never becomes the mark', () => {
    const groups = [
        ['2026-10-06T15-21-57', [{ ts: '?', message: 'old, no time' }]],
        ['2026-10-16T15-40-00', [{ ts: '2026-10-16T15:41:00.000Z', message: 'pink pane' }]],
    ];
    const r = cl.unreportedErrorGroups(groups, '2026-10-10T00:00:00.000Z');
    assert.deepEqual(r.groups.map(([id]) => id), ['2026-10-16T15-40-00']);
    assert.equal(r.newest, '2026-10-16T15:41:00.000Z');
});

// After "Give me a second", what the other person says next goes on its own line.
test('wordsAfter returns only what was said since the promise', () => {
    assert.equal(cl.wordsAfter('What would you like? Sure, take your time.', 'What would you like?'), 'Sure, take your time.');
    assert.equal(cl.wordsAfter('What would you like?', 'What would you like?'), '', 'nothing new yet');
    assert.equal(cl.wordsAfter('What would you like?', ''), 'What would you like?', 'no promise: all of it');
    assert.equal(cl.wordsAfter('What would you like, sure, take your time', 'what would you like? Sure ta'), 'take your time', 'a revised tail');
    assert.equal(cl.wordsAfter('Coming right up.', 'What would you like?'), 'Coming right up.', 'a different turn is whole');
});
