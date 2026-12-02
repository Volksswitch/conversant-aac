/*
 * A question stays open while the user asks about it (Ken, December 2 2026).
 *
 * The partner offers choices, the user asks what one of them is, the partner explains,
 * and the user still owes the choice. "In the end the stack must always pop back to the
 * user having to make a choice because they're obligated to."
 *
 * ⚠ THESE DRIVE THE REAL CHAIN: a model reply as text, through llm.js's parser, into the
 * engine. Every layer between copies a known list of fields, so a check that handed the
 * engine its own object would pass with the mark dropped in between (that is how the
 * number button shipped doing nothing in 0.7.14).
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mockFetch, getFetchCalls, restoreFetch } from './env.mjs';
import * as llm from '../app/js/llm.js';
import * as engine from '../app/js/engine.js';
import { historyToLastPartnerTurn } from '../app/js/conversation-logic.js';

llm.setApiKey('sk-ant-test');

const Q = 'We could try stretching, dry needling, or a nerve glide. Which would you like?';
const CHOICES = ['stretching', 'dry needling', 'nerve glide'];
const card = (slot, text, hint, asks = false) => ({ slot, text, hint, asks });
const CHOICE_CARDS = [
    card('CHOICE', "Let's try the stretching.", 'stretching'),
    card('CHOICE', "Let's do the dry needling.", 'dry needling'),
    card('CHOICE', "I'd like the nerve glide.", 'nerve glide'),
    card('CHOICE_ASK', 'Which would you recommend?', 'ask them', true),
];
const FOUR = [
    card('PREFERRED', 'Okay, the needling.', 'needling'),
    card('DISPREFERRED', "I'd rather not.", 'decline'),
    card('INITIATIVE', "What's a nerve glide?", 'nerve glide?', true),
    card('REPAIR', 'Sorry, say that again?', 'again', true),
];

async function partnerSays(text, over = {}) {
    restoreFetch();
    mockFetch(JSON.stringify({
        partner_action: 'STATEMENT', turn_status: 'COMPLETE', is_repair_initiator: false,
        open_question: 'none', offered_options: [], offered_range: null, responses: FOUR,
        missing_facts: [], missing_other: [], heard_uncertain: [], ...over,
    }));
    const r = await llm.generateResponses([{ role: 'partner', text }], engine.buildRequestContext(), {});
    return engine.ingestClassification(r, text);
}
const offer = () => partnerSays(Q, { partner_action: 'QUESTION', offered_options: CHOICES, responses: CHOICE_CARDS });
const pick = (snap, slot) => engine.selectResponse(snap.palette.find((m) => m.slot === slot));
const ask = () => engine.selectResponse({ slot: 'REPAIR', text: 'Can you tell me more about the dry needling?', asks: true });
const owed = (s) => s.sequenceStack.filter((x) => x.openedBy === 'PARTNER').map((x) => x.utterance);

beforeEach(() => { engine.reset(); restoreFetch(); });

test('a question that only asks leaves the choices owed, and their buttons up', async () => {
    const snap = await offer();
    assert.deepEqual(engine.openChoices(), CHOICES);
    assert.equal(snap.palette.find((m) => m.slot === 'CHOICE_ASK').asks, true, 'the mark survived every layer');
    const after = pick(snap, 'CHOICE_ASK');
    assert.deepEqual(owed(after), [Q]);
    assert.equal(after.sequenceStack.at(-1).action, 'ASKED');
    assert.equal(after.floor, engine.FLOOR.OPEN, 'the partner is expected to explain');
    assert.deepEqual(engine.openChoices(), CHOICES);
});

test('choosing settles it, even with a question attached', async () => {
    await offer();
    engine.selectResponse({ slot: 'INITIATIVE', text: 'Dry needling, please. What should I expect?', asks: false });
    assert.deepEqual(engine.getSnapshot().sequenceStack, []);
    assert.deepEqual(engine.openChoices(), []);
    assert.equal(engine.buildRequestContext().open_question, undefined);
});

test('the AI is told which question is still owed', async () => {
    await offer();
    ask();
    await partnerSays('I put thin needles in the muscle.', { open_question: 'back', offered_options: CHOICES, responses: CHOICE_CARDS });
    const body = JSON.stringify(getFetchCalls()[0].body.system);
    assert.ok(body.includes('open_question') && body.includes(Q), 'the question and its choices are in the request');
    assert.deepEqual(engine.buildRequestContext().open_question, { utterance: Q, choices: CHOICES });
});

test('the explanation brings the choices back, as many times as the user asks', async () => {
    await offer();
    for (const about of ['dry needling', 'nerve glide']) {
        engine.selectResponse({ slot: 'REPAIR', text: `Can you tell me more about the ${about}?`, asks: true });
        const snap = await partnerSays(`The ${about} is gentle.`, { open_question: 'back', offered_options: CHOICES, responses: CHOICE_CARDS });
        assert.deepEqual(owed(snap), [Q], 'the original question is back on top');
        assert.deepEqual(snap.palette.slice(0, 3).map((m) => m.hint), CHOICES);
        assert.deepEqual(engine.openChoices(), CHOICES);
    }
    engine.selectResponse({ slot: 'CHOICE', text: "I'd like the nerve glide.", asks: false });
    assert.deepEqual(engine.getSnapshot().sequenceStack, []);
});

test('the choices come back even when the AI answers the explanation instead', async () => {
    await offer();
    ask();
    const snap = await partnerSays('I put thin needles in the muscle.', { open_question: 'back' });
    assert.deepEqual(snap.palette.map((m) => m.slot), ['CHOICE', 'CHOICE', 'CHOICE', 'CHOICE_ASK'],
        'one kind of card only, or the screen would drop the choices');
    assert.equal(snap.palette[3].text, "What's a nerve glide?");
    assert.equal(snap.palette[3].asks, true);
});

test('a choice they withdraw does not come back', async () => {
    await offer();
    ask();
    const snap = await partnerSays("Actually, I can't do the needling today.",
        { open_question: 'back', offered_options: ['stretching', 'nerve glide'] });
    assert.deepEqual(snap.palette.filter((m) => m.slot === 'CHOICE').map((m) => m.hint), ['stretching', 'nerve glide']);
    assert.deepEqual(engine.openChoices(), ['stretching', 'nerve glide']);
});

test('every pause of the explanation is read afresh, so an early misreading loses nothing', async () => {
    await offer();
    ask();
    await partnerSays('So', { open_question: 'closed' });
    const snap = await partnerSays('So I put thin needles in the muscle.', { open_question: 'back', offered_options: CHOICES, responses: CHOICE_CARDS });
    assert.deepEqual(owed(snap), [Q]);
});

test('a question of theirs goes on top, and the choices are still owed underneath', async () => {
    await offer();
    ask();
    const snap = await partnerSays('Have you had needles before?', { partner_action: 'QUESTION', open_question: 'waiting' });
    assert.deepEqual(owed(snap), [Q, 'Have you had needles before?']);
    assert.deepEqual(engine.openChoices(), CHOICES, 'their buttons stay');
    const after = engine.selectResponse({ slot: 'PREFERRED', text: 'No, never.' });
    assert.deepEqual(owed(after), [Q]);
    const back = await partnerSays('Okay, it just feels like a pinch.', { open_question: 'back', offered_options: CHOICES, responses: CHOICE_CARDS });
    assert.deepEqual(owed(back), [Q]);
});

test('the user is not held to a question the partner has dropped', async () => {
    await offer();
    ask();
    const snap = await partnerSays('You know what, how was your weekend?', { partner_action: 'QUESTION', open_question: 'closed' });
    assert.deepEqual(owed(snap), ['You know what, how was your weekend?']);
    assert.deepEqual(engine.openChoices(), []);
    engine.selectResponse({ slot: 'PREFERRED', text: 'It was good.' });
    assert.equal(engine.buildRequestContext().open_question, undefined);
});

test('a closing ends it', async () => {
    await offer();
    ask();
    await partnerSays('Oh, I have to run. Bye!', { partner_action: 'CLOSING', open_question: 'back' });
    assert.deepEqual(engine.openChoices(), []);
    engine.selectResponse({ slot: 'CLOSING', text: 'Bye!' });
    assert.equal(engine.buildRequestContext().open_question, undefined);
});

test('typed words over a set of choices are left for the AI to judge', async () => {
    await offer();
    const after = engine.selectResponse({ text: 'does the needling hurt' });
    assert.deepEqual(after.sequenceStack, [], 'nothing on screen claims it is still open');
    assert.deepEqual(engine.openChoices(), []);
    assert.deepEqual(engine.buildRequestContext().open_question, { utterance: Q, choices: CHOICES });
    const snap = await partnerSays('A little, like a pinch.', { open_question: 'back', offered_options: CHOICES, responses: CHOICE_CARDS });
    assert.deepEqual(owed(snap), [Q]);
    assert.deepEqual(engine.openChoices(), CHOICES);
});

test('a typed answer to an ordinary question still settles it', async () => {
    await partnerSays('What did you do today?', { partner_action: 'QUESTION' });
    engine.selectResponse({ text: 'Went to the market.' });
    assert.equal(engine.buildRequestContext().open_question, undefined);
});

test('an ordinary invitation is kept open by a question too, and a remark is not', async () => {
    await partnerSays('Want to get dinner Friday?', { partner_action: 'INVITATION' });
    engine.selectResponse({ slot: 'REPAIR', text: 'Dinner where?', asks: true });
    assert.equal(engine.buildRequestContext().open_question.utterance, 'Want to get dinner Friday?');
    const snap = await partnerSays("At Luigi's.", { open_question: 'back' });
    assert.deepEqual(owed(snap), ['Want to get dinner Friday?']);
    engine.reset();
    await partnerSays('I went to the beach.');
    engine.selectResponse({ slot: 'INITIATIVE', text: 'Which one?', asks: true });
    assert.equal(engine.buildRequestContext().open_question, undefined, 'a remark owes no answer to come back to');
});

test('asked to repeat the choices, the whole set is kept', async () => {
    await offer();
    engine.pardon();
    assert.deepEqual(engine.openChoices(), [], 'misheard choices are not shown while they repeat');
    const snap = await partnerSays('I said the nerve glide.', { open_question: 'back', offered_options: CHOICES, responses: CHOICE_CARDS });
    assert.deepEqual(engine.openChoices(), CHOICES);
    assert.deepEqual(owed(snap), [Q]);
});

test('a question nobody comes back to lapses', async () => {
    await offer();
    ask();
    for (let i = 0; i < 6; i++) {
        await partnerSays(`Something else ${i}?`, { partner_action: 'QUESTION', open_question: 'waiting' });
        engine.selectResponse({ slot: 'PREFERRED', text: 'Yes.' });
    }
    assert.deepEqual(engine.openChoices(), []);
    assert.equal(engine.buildRequestContext().open_question, undefined);
});

test('a number they asked for comes back with its button', async () => {
    const R = { min: 1, max: 10 };
    await partnerSays('How bad is it, one to ten?', { partner_action: 'QUESTION', offered_range: R });
    engine.selectResponse({ slot: 'INITIATIVE', text: 'Is ten the worst?', asks: true });
    assert.deepEqual(engine.openRange(), R);
    await partnerSays('Yes, ten is the worst.', { open_question: 'back', offered_range: null });
    assert.deepEqual(engine.openRange(), R);
});

test('a choice button tapped mid-explanation asks about their question, not our words', () => {
    const h = [{ role: 'user', text: 'Hi' }, { role: 'partner', text: Q }, { role: 'user', text: 'What is dry needling?' }];
    assert.deepEqual(historyToLastPartnerTurn(h).at(-1), { role: 'partner', text: Q });
    assert.deepEqual(historyToLastPartnerTurn([{ role: 'user', text: 'Hi' }]), []);
});
