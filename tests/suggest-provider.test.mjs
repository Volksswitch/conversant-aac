/* Tier 2 — the suggestion seam (app/js/suggest-provider.js + suggest-anthropic.js).
 *
 * These guard three failures that are SILENT: nothing errors, no test goes red, and
 * the app either costs several times more than it should or stops producing
 * suggestions altogether. Each was measured against the live API on September 30
 * 2026 before being written down here.
 *
 * Tests about what the PROMPT says live in llm.test.mjs. These are about the
 * transport and the boundary — the parts a provider owns.
 */
import { mockFetch, restoreFetch, getFetchCalls } from './env.mjs';
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import * as llm from '../app/js/llm.js';
import * as provider from '../app/js/suggest-provider.js';

const PALETTE = JSON.stringify({
    partner_action: 'QUESTION',
    turn_status: 'COMPLETE',
    is_repair_initiator: false,
    responses: [
        { slot: 'PREFERRED', text: 'Good, thanks.', hint: 'good' },
        { slot: 'DISPREFERRED', text: 'Not great, honestly.', hint: 'not great' },
        { slot: 'INITIATIVE', text: 'How about you?', hint: 'ask back' },
        { slot: 'REPAIR', text: 'Sorry, what was that?', hint: 'say again' },
    ],
});

beforeEach(() => llm.setApiKey('test-key'));
afterEach(() => restoreFetch());

/*
 * ⚠ THE ONE THAT BREAKS THE APP COMPLETELY.
 *
 * Sonnet 4.6 does not think unless asked. Sonnet 5.5 thinks unless told not to, and
 * the two models disagree about how to say no — 5.5 refuses {"type":"disabled"} with
 * a 400 naming the replacement, and 4.6 does not accept {"type":"between_tools"}.
 *
 * Measured with the real prompt, three runs: without this field the model spent its
 * ENTIRE output budget thinking, returned no JSON at all, and the palette was
 * unparsable every time. Not slower and pricier — no suggestions, reported to the
 * user as an ordinary generation failure. A model change that forgets the matching
 * row in MODELS resurrects exactly that.
 *
 * Sonnet 5.6 (December 21 2026) cannot be told not to think: both of those are a 400.
 * What keeps it quick is low effort AND the closing line together - low effort alone
 * was 4.3 s a set against 2.6 - so losing either is slow, with nothing reporting it.
 */
test('the request keeps the model from thinking for long', async () => {
    mockFetch(PALETTE);
    await llm.generateResponses([{ role: 'partner', text: 'how are you?' }], {}, {});
    const body = getFetchCalls()[0].body;
    assert.equal(body.model, 'claude-sonnet-5-6');
    assert.deepEqual(body.thinking, { type: 'adaptive' }, 'this model refuses every way of turning thinking off');
    assert.equal(body.output_config.effort, 'low');
    const last = body.system.at(-1);
    assert.match(last.text, /^Use zero thinking\./, 'the closing line is the last thing in the instructions');
    assert.ok(!last.cache_control, 'and it is after the cached part');
});

/*
 * ⚠ THINKING IS CHARGED AGAINST THE REPLY LIMIT. The connection check allows 10 tokens
 * and a practice partner's line 200; without extra room the model can spend them all
 * thinking and send back nothing.
 */
test('every request leaves room for thinking on top of the answer', async () => {
    mockFetch('ready');
    await llm.testSuggestions();
    const body = getFetchCalls()[0].body;
    assert.ok(body.max_tokens >= 3000, `only ${body.max_tokens} allowed`);
    assert.equal(body.output_config.effort, 'low', 'low effort without a reply shape too');
});

test('the price list and the app agree about the model', async () => {
    const { readFileSync } = await import('node:fs');
    const pricing = JSON.parse(readFileSync(new URL('../app/data/pricing.json', import.meta.url), 'utf8'));
    assert.equal(pricing.model, llm.providerInfo().model);
    const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
    assert.ok(app.includes(`model: '${pricing.model}',`), 'the fallback price in app.js names the same model');
});

/*
 * ⚠ THE ONE THAT SAID "AI IS UNAVAILABLE" (Ken's iPad, October 1 2026).
 *
 * In a long, plain conversation the model sometimes carried on talking as the user
 * ("Card, please.") instead of returning the suggestions - 4 failures in 6 tries on a
 * real coffee-shop practice. The service now enforces the reply's shape. Without the
 * format the failure comes straight back, intermittently, which is the worst kind.
 */
test('the suggestions request asks the service to enforce the reply shape', async () => {
    mockFetch(PALETTE);
    await llm.generateResponses([{ role: 'partner', text: 'how are you?' }], {}, {});
    const body = getFetchCalls()[0].body;
    assert.equal(body.output_config?.format?.type, 'json_schema');
    assert.deepEqual(body.output_config.format.schema, llm.GENERATION_SCHEMA);
});

test('every field the prompt asks for is allowed by the schema', async () => {
    // The service rejects any field the schema does not name, so a field added to the
    // prompt and forgotten here would never arrive - silently.
    mockFetch(PALETTE);
    await llm.generateResponses([{ role: 'partner', text: 'how are you?' }], {}, {});
    const sys = getFetchCalls()[0].body.system;
    const text = Array.isArray(sys) ? sys.map((b) => b.text).join('\n') : sys;
    const start = text.indexOf('Return ONLY a JSON object');
    const shape = text.slice(start, text.indexOf('"heard_uncertain"', start) + 40);
    const asked = new Set([...shape.matchAll(/"([a-z_]+)":/g)].map((m) => m[1]));
    assert.ok(asked.size > 8, 'found the shape block in the prompt');
    const known = new Set([
        ...Object.keys(llm.GENERATION_SCHEMA.properties),
        ...Object.keys(llm.GENERATION_SCHEMA.properties.responses.items.properties),
        ...Object.keys(llm.GENERATION_SCHEMA.properties.missing_other.items.properties),
    ]);
    for (const f of asked) assert.ok(known.has(f), `"${f}" is in the prompt but not the schema`);
});

test('a reply that cannot be read says why, and keeps what came back', async () => {
    mockFetch({ content: [{ type: 'text', text: 'Card, please.' }], stop_reason: 'end_turn',
        usage: { input_tokens: 1, output_tokens: 1 } });
    await assert.rejects(
        llm.generateResponses([{ role: 'partner', text: 'card or cash?' }], {}, {}),
        (err) => {
            assert.match(err.message, /stop: end_turn/);
            assert.equal(err.reply, 'Card, please.');
            assert.ok(!err.message.includes('Card, please'), 'the words stay out of the message');
            return true;
        });
});

/*
 * ⚠ THE ONE THAT TRIPLES THE BILL.
 *
 * The response generator is the only cached call, and a lone system block is tidier
 * as a plain string — which silently drops the cache marker with it. The prompt is
 * about 28,000 bytes and is re-sent on every pause in the partner's speech, so losing
 * the marker means paying full price for all of it, several times per turn, with the
 * app behaving identically.
 */
test('the stable half of the prompt is still marked cacheable', async () => {
    mockFetch(PALETTE);
    await llm.generateResponses([{ role: 'partner', text: 'how are you?' }], {}, {});
    const system = getFetchCalls()[0].body.system;
    assert.ok(Array.isArray(system), 'the cached call sends blocks, never one string');
    assert.equal(system[0].cache_control && system[0].cache_control.type, 'ephemeral',
        'the first block carries the cache marker');
    assert.ok(system.length > 1, 'the volatile half sits after the marker, not inside it');
    assert.ok(!system[1].cache_control, 'the per-turn half must not be cached');
});

/* The uncached calls are not made into blocks for the sake of it. */
test('a call with nothing to cache marks nothing as cached', async () => {
    mockFetch('a line the partner says');
    await llm.generatePartnerUtterance({ partnerPersona: 'a friend', register: 'casual' }, []);
    const { system } = getFetchCalls()[0].body;
    assert.ok([].concat(system).every((b) => !b.cache_control));
});

/*
 * ⚠ THE ONE THAT RETURNS REASONING INSTEAD OF AN ANSWER.
 *
 * If a future model turns thinking on, the first block in the reply is the reasoning
 * and the answer is behind it. Reading the first block blindly hands the parser a
 * paragraph of thinking, which fails as "could not parse" and points at the prompt
 * rather than at the reply.
 */
test('reasoning in the reply is skipped, not parsed', async () => {
    mockFetch({
        content: [
            { type: 'thinking', thinking: 'weighing the options' },
            { type: 'text', text: PALETTE },
        ],
        usage: { input_tokens: 1, output_tokens: 1 },
    });
    const r = await llm.generateResponses([{ role: 'partner', text: 'how are you?' }], {}, {});
    assert.equal(r.responses.length, 4);
    assert.equal(r.responses[0].text, 'Good, thanks.');
});

/*
 * Cached and uncached input bill at different rates, so they reach the cost counter
 * as separate numbers. Collapsing them into one total under-reports the bill by
 * roughly the hit rate — about ninety percent on the hot path — and a cost display
 * that reads low is worse than none here.
 */
test('the four kinds of token are reported separately', async () => {
    mockFetch({
        content: [{ type: 'text', text: PALETTE }],
        usage: {
            input_tokens: 10,
            output_tokens: 20,
            cache_creation_input_tokens: 30,
            cache_read_input_tokens: 40,
        },
    });
    let seen = null;
    llm.onUsage((u) => { seen = u; });
    await llm.generateResponses([{ role: 'partner', text: 'how are you?' }], {}, {});
    assert.deepEqual(seen, { input: 10, output: 20, cacheWrite: 30, cacheRead: 40 });
    llm.onUsage(null);
});

/*
 * The seam itself. An id from saved settings naming a provider this build does not
 * have must not stop the app starting — it degrades to the provider already in use,
 * which is visible and recoverable, rather than throwing on load.
 */
test('an unknown provider is ignored rather than fatal', () => {
    const before = provider.getProviderId();
    assert.equal(provider.setProvider('a-provider-that-does-not-exist'), before);
    assert.equal(provider.getProviderId(), before);
});

test('the shipped provider is registered and names its model', () => {
    const info = llm.providerInfo();
    assert.equal(info.id, 'anthropic');
    assert.ok(info.model, 'the About screen needs a model name to show');
});

/*
 * A provider that needs no key — anything running on the device — must not be asked
 * to prove one. The key checks are the only place the app assumes a service exists,
 * so they are the only place that has to know.
 */
test('a provider that needs no key is never asked for one', async () => {
    provider.register({
        id: 'on-device-stub',
        label: 'On this device',
        needsKey: false,
        complete: async () => ({ text: PALETTE, usage: null }),
    });
    const previous = provider.getProviderId();
    provider.setProvider('on-device-stub');
    try {
        assert.deepEqual(llm.validateKeyFormat(''), { ok: true });
        assert.deepEqual(await llm.testApiKey(null), { ok: true });
        // And it answers without a key having been set anywhere.
        const r = await llm.generateResponses([{ role: 'partner', text: 'hello' }], {}, {});
        assert.equal(r.responses.length, 4);
    } finally {
        provider.setProvider(previous);
    }
});

/*
 * A wrong key (401) and a refused connection (403) get different advice. Kenny's iPad
 * (November 29 2026) was told to re-copy a key that worked everywhere else; a VPN is
 * the likely cause, and Anthropic reports that as 403.
 */
test('the key test tells a wrong key from a refused connection', async () => {
    mockFetch({}, { ok: false, status: 401 });
    assert.equal((await llm.testApiKey('sk-ant-x')).reason, 'rejected');
    mockFetch({}, { ok: false, status: 403 });
    assert.equal((await llm.testApiKey('sk-ant-x')).reason, 'refused');
});

// CR-139. The price list, the app's fallback price and the model in use move together.
test('the price list, the fallback price and the model agree', async () => {
    const { readFileSync } = await import('node:fs');
    const pricing = JSON.parse(readFileSync(new URL('../app/data/pricing.json', import.meta.url), 'utf8'));
    const adapter = readFileSync(new URL('../app/js/suggest-anthropic.js', import.meta.url), 'utf8');
    const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
    assert.ok(adapter.includes(`'${pricing.model}'`), 'pricing.json names the model the adapter uses');
    const fb = app.slice(app.indexOf('async function loadPricing'));
    assert.ok(fb.slice(0, 1200).includes(`model: '${pricing.model}'`), 'the fallback names the same model');
    assert.ok(fb.slice(0, 1200).includes(`inputCostPerMillionTokens: ${pricing.inputCostPerMillionTokens}, outputCostPerMillionTokens: ${pricing.outputCostPerMillionTokens}`));
});

/*
 * A connection that goes quiet without closing (December 28 2026). There was no limit, so
 * the user waited with no options, no error and no Try again. Both halves are covered: no
 * answer at all, and an answer that starts and never finishes.
 */
for (const [what, reply] of [
    ['never answers', () => new Promise(() => {})],
    ['starts to answer and stops', async () => ({ ok: true, status: 200, json: () => new Promise(() => {}) })],
]) {
    test(`a request to a service that ${what} ends in an error the user can act on`, async () => {
        mock.timers.enable({ apis: ['setTimeout'] });
        const settle = async () => { for (let i = 0; i < 50; i++) await Promise.resolve(); };
        try {
            globalThis.fetch = reply;
            let failed = null;
            llm.generateResponses([{ role: 'partner', text: 'How are you?' }], {}, {})
                .catch((err) => { failed = err.message; });
            await settle();
            mock.timers.tick(15000);
            await settle();
            assert.equal(failed, null, 'a slow answer is still waited for');
            mock.timers.tick(6000);
            await settle();
            assert.match(String(failed), /took too long to answer/);
        } finally {
            mock.timers.reset();
        }
    });
}
