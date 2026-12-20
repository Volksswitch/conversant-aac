/*
 * The user's ROLE in a conversation (Ken, December 20 2026): its own Context dimension,
 * separate from the topic, which only picks the documents. Three roles: Chatting (the
 * default, no button), Joining in (the "Just listening" button) and Taking questions.
 * The two with buttons exclude each other. Taking questions ends at End conversation;
 * a topic now stays on, like a place.
 *
 * app.js cannot be loaded by a test, so its part is guarded in the source, the same way
 * as tests/just-listening.test.mjs. The whole path is checked in the real app by
 * scripts/qa-session-eval/browser-check.mjs.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as bands from '../app/js/express-bands.js';

const appCode = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
const fn = (name) => {
    const start = appCode.search(new RegExp(`function ${name}\\(`));
    assert.ok(start > -1, `app.js has no function ${name}`);
    return appCode.slice(start, appCode.indexOf('\n}\n', start));
};

test('the two role buttons sit together, after topics and before feelings', () => {
    const sorted = bands.sortContext([
        { type: 'feeling', text: 'Happy' }, { type: 'questions' }, { type: 'topic', name: 'T' },
        { type: 'listening' }, { type: 'partner', name: 'Mom' },
    ]);
    assert.deepEqual(sorted.map((x) => x.type), ['partner', 'topic', 'listening', 'questions', 'feeling']);
});

test('a topic answers questions only while Taking questions is on', () => {
    assert.match(fn('activeTalk'), /takingQuestions/);
    assert.match(fn('activeBriefTopic'), /!takingQuestions/);
    assert.doesNotMatch(fn('activeTalk'), /depth/);
    assert.doesNotMatch(fn('activeBriefTopic'), /depth/);
});

test('the two roles exclude each other', () => {
    assert.match(fn('setJustListening'), /if \(justListening && takingQuestions\) setTakingQuestions\(false\)/);
    assert.match(fn('setTakingQuestions'), /if \(takingQuestions && justListening\) setJustListening\(false\)/);
});

test('End conversation ends Taking questions and leaves the topic on', () => {
    const body = fn('clearInfluencers');
    assert.match(body, /takingQuestions = false/);
    assert.doesNotMatch(body, /activeTopic = null/);
    assert.doesNotMatch(body, /setTopicDocs\(\[\]\)/);
});

test('listening does not restart by itself while taking questions', () => {
    assert.match(fn('autoResumeOn'), /!takingQuestions/);
});

test('switching Taking questions either way asks the AI again', () => {
    const body = fn('handleToggleQuestions');
    assert.match(body, /syncTopicDocs\(\)/);
    assert.match(body, /refreshForContextChange\(\)/);
    assert.doesNotMatch(body, /if \(!?takingQuestions\)[^\n]*refreshForContextChange/);
});

test('Joining in asks for the shortest options', () => {
    assert.match(fn('buildSituationBlock'), /if \(justListening\) \{[\s\S]*?a few words to one sentence/);
});

test('the panel is told about the role and its button', () => {
    assert.match(appCode, /takingQuestions,\s*\n\s*onToggleQuestions: handleToggleQuestions/);
    assert.match(appCode, /takingQuestions && takingQuestionsButtonId\(\)/);
});
