/*
 * Every request the app makes to the AI EXCEPT the everyday four options, on two models
 * side by side (Ken, December 21 2026, moving to Sonnet 5.6). run.mjs measures the four
 * options; a model change can break the others on its own, because some allow only a
 * short reply and some rely on the model following a shape nothing enforces.
 *
 * Each case says whether the reply could be used at all, how long it took and what it
 * cost in tokens, and prints the words for a person to read. Nothing scores the wording.
 *
 * Run:  node --no-warnings scripts/model-trial/other-requests.mjs [--arms claude-sonnet-5-5,claude-sonnet-5-6] [--doc file.txt]
 * --doc is the talk's document, as plain text; without it the talk answers use a short
 * made-up one. Needs .anthropic-key. Under half a dollar. Prints only.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { readFileSync } from 'node:fs';
import { loadApiKey } from '../../tests/env.mjs';
import * as llm from '../../app/js/llm.js';
import * as qs from '../../app/js/question-session.js';
import { MODELS } from '../../app/js/suggest-anthropic.js';

const argOf = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const arms = (argOf('--arms') || 'claude-sonnet-5-5,claude-sonnet-5-6').split(',');
const key = loadApiKey();
if (!key) { console.error('No API key: add .anthropic-key or set ANTHROPIC_API_KEY.'); process.exit(1); }

const where = new AsyncLocalStorage();
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
    const at = where.getStore();
    if (!at || !String(url).includes('/v1/messages')) return realFetch(url, init);
    const body = JSON.parse(init.body);
    const own = MODELS[llm.providerInfo().model] || {};
    const want = MODELS[at.arm] || {};
    // Take off what the app adds for its own model, and put on what this one needs.
    let system = [].concat(typeof body.system === 'string' ? { type: 'text', text: body.system } : body.system)
        .filter((b) => b.text !== own.endWith);
    if (want.endWith) system = [...system, { type: 'text', text: want.endWith }];
    body.system = system;
    body.model = at.arm;
    body.max_tokens += (want.room || 0) - (own.room || 0);
    if (want.thinking) body.thinking = want.thinking; else delete body.thinking;
    const oc = { ...(body.output_config || {}) };
    delete oc.effort;
    if (want.effort) oc.effort = want.effort;
    if (Object.keys(oc).length) body.output_config = oc; else delete body.output_config;
    const t0 = performance.now();
    const res = await realFetch(url, { ...init, body: JSON.stringify(body) });
    const data = await res.clone().json().catch(() => null);
    at.calls.push({ ms: Math.round(performance.now() - t0), out: data?.usage?.output_tokens, stop: data?.stop_reason || res.status });
    return res;
};

llm.setApiKey(key);
llm.setWorldviewBlock('About the user:\n- Name: Marc. Age: 24. Has cerebral palsy and does not speak; uses this app to talk.\n- Into Marvel comics, Spider-Man and the Packers. Works two days a week at a comic shop.');

const ASKING = {
    title: 'Asking for more hours', description: 'Asking my boss for a third day', opensWith: 'user',
    partnerPersona: 'Ramon, who owns the comic shop where you work two days a week. He likes you but watches the money.',
    register: 'friendly, at work', behavior: 'businesslike', details: 'You want a third day, on Fridays.',
};
const docFile = argOf('--doc');
const material = [{ name: 'Talk notes', text: docFile ? readFileSync(docFile, 'utf8')
    : 'Conversant AAC offers four spoken replies within a few seconds of a partner speaking. The user picks one. It runs in a browser. It has not been studied in a trial yet.' }];
const talk = (question, extra = {}) => llm.generateAnswers({ question, material,
    speakerNote: 'I lead the project that makes Conversant AAC. I am not an AAC user.',
    audience: 'Speech-language pathologists', ...extra });
const show = (r) => r.map((x) => `- ${x}`).join('\n');
const opts = (r) => show((r.responses || []).map((o) => `${o.slot}: ${o.text}`));
const answers = (r) => {
    const british = JSON.parse(readFileSync(new URL('../../app/data/slip-words.json', import.meta.url), 'utf8'));
    return r.answers.map((a, i) => {
        const slips = qs.answerSlips(a.text, british);
        return `- [${a.kind} | ${a.label}] ${a.text}${slips.length ? `\n  SLIPS: ${JSON.stringify(slips)}` : ''}`;
    }).join('\n');
};
const partner = (text) => ({ role: 'partner', text });
const user = (text) => ({ role: 'user', text });

const CASES = {
    'connection check': async () => { const r = await llm.testSuggestions(); if (r.result !== 'ok') throw new Error(r.message); return r.message; },
    'eight options, two of each kind': async () => {
        const r = await llm.generateResponses([partner('Want to come over Saturday and watch the game?')], {}, { perCategory: 2 });
        if (r.responses.length !== 8) throw new Error(`${r.responses.length} options, not 8`);
        return opts(r);
    },
    'practice partner opens': () => llm.generatePartnerUtterance({ ...ASKING, opensWith: 'partner' }, []),
    'practice partner answers': () => llm.generatePartnerUtterance(ASKING, [user('Ramon, could I work Fridays too?')]),
    'practice partner carries on': () => llm.generatePartnerUtterance(ASKING, [user('Ramon, could I work Fridays too?'), partner('Fridays? Hmm. What brought this on?')]),
    'write a practice scenario': async () => {
        const r = await llm.draftScenario('I need to tell my sister Dana I am not coming to her wedding because I cannot travel that far');
        if (!r) throw new Error('could not be used');
        return JSON.stringify(r, null, 1);
    },
    'openers for a practice': async () => {
        const r = await llm.generatePracticeOpeners(ASKING);
        if (!r || r.length < 4) throw new Error(`${r && r.length} openers, not 4`);
        return show(r.map((o) => o.text || o));
    },
    'statements toward a direction': async () => opts(await llm.generateStatements('ask if they want to see the new Spider-Man movie', [partner('That was a good game.'), user('Best one all year.')])),
    'statements, no direction': async () => opts(await llm.generateStatements('', [partner('That was a good game.'), user('Best one all year.')])),
    'say it another way (both)': async () => {
        const r = await llm.repairOptions('The new issue ends on a cliffhanger', [partner('Did you like it?')]);
        if (!r.rephrase || !r.expand) throw new Error('missing wording');
        return JSON.stringify(r);
    },
    'say it another way (garbled)': async () => JSON.stringify(await llm.repairOptions('wnat go stor latr')),
    'rephrase one': () => llm.repairSelf('The new issue ends on a cliffhanger', 'rephrase'),
    'expand one': () => llm.repairSelf('The new issue ends on a cliffhanger', 'expand'),
    'fix a talk answer': () => llm.rewriteAnswer({ text: "Great question. To be honest, it hasn't been studied in a trial yet, so I'd whinge about it too.", slips: [{ kind: 'lead-in', found: 'Great question' }, { kind: 'own honesty', found: 'To be honest' }, { kind: 'British word', found: 'whinge' }] }),
    'talk: in the material': async () => answers(await talk("If the AI writes the sentences, how is that still the person's own voice?")),
    'talk: not in the material': async () => answers(await talk('Is this covered by Medicaid or insurance?')),
    'talk: second question': async () => answers(await talk('Is there any research yet showing this improves outcomes?', { alreadySaid: [{ q: 'How does it work?', a: 'It listens, offers four replies in a few seconds, and speaks the one the user picks.' }] })),
};

const jobs = [];
for (const [name, fn] of Object.entries(CASES)) {
    for (const arm of arms) {
        const at = { arm, calls: [] };
        jobs.push({ name, arm, at, fn });
    }
}
// Three at a time: quick, without the requests slowing one another down.
const queue = [...jobs];
await Promise.all([1, 2, 3].map(async () => {
    for (let j = queue.shift(); j; j = queue.shift()) {
        try { j.text = await where.run(j.at, j.fn); j.ok = true; } catch (e) { j.text = `FAILED: ${e.message} ${e.reply || ''}`; }
    }
}));
for (const name of Object.keys(CASES)) {
    console.log(`\n## ${name}`);
    for (const j of jobs.filter((x) => x.name === name)) {
        const c = j.at.calls[0] || {};
        console.log(`\n[${j.arm}] ${j.ok ? 'ok' : 'FAILED'} ${(c.ms / 1000).toFixed(1)} s, ${c.out} tokens, ${c.stop}\n${j.text}`);
    }
}
const bad = jobs.filter((j) => !j.ok);
console.log(`\n${bad.length ? `${bad.length} FAILED: ${bad.map((j) => `${j.name} (${j.arm})`).join(', ')}` : 'Every request came back usable.'}`);
