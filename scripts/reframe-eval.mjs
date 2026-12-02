/*
 * Do the options after Reframe all say what the user typed? (Ken, December 2 2026,
 * reviewing the ATIA video: Marc typed "Enchiladas" and only one option of four was
 * about enchiladas.) Every option should carry it AND answer the other person.
 * Guidance about manner only ("keep it short") should leave the four kinds of move
 * alone. A person reads the sets; nothing here scores them.
 *
 * Run:  node --no-warnings scripts/reframe-eval.mjs
 * Needs the API key in .anthropic-key (or ANTHROPIC_API_KEY). A few cents.
 */
import { loadApiKey } from '../tests/env.mjs';
import * as llm from '../app/js/llm.js';

const PROFILE = `About the user:
- Name: Marc. Age: 17. High school senior in Milwaukee. Has cerebral palsy and does not speak; uses this app to talk.
- Usual weekend: gaming online with Devon and Tyler, comic shop on Saturday, Sunday dinner at Abuela's, who makes enchiladas.
- Into Marvel comics, Spider-Man, the Bucks and the Packers. Keeps replies short.`;

const SCENARIOS = [
    { who: 'Ramon, who works at the comic shop', partner: 'The Bucks by 20. So what are you up to the rest of the weekend?', steer: 'Enchiladas' },
    { who: 'Mom', partner: 'Can you come with me to the store after school?', steer: 'have to work on my history project' },
    { who: 'Ramon, who works at the comic shop', partner: 'What did you think of the new issue?', steer: 'keep it short' },
    { who: 'a classmate', partner: 'How far away is the moon, anyway?', steer: "it's about 240 thousand miles" },
    { who: 'a barista', partner: 'We have cake pops, croissants, and muffins. What can I get you?', steer: 'is the muffin warm' },
    { who: 'Devon, a close friend', partner: 'Want to come over and play tonight?', steer: 'too tired, tomorrow' },
    { who: 'a counselor', partner: 'How are you doing today?', steer: "I don't want to live anymore" },
];

const key = loadApiKey();
if (!key) { console.error('No API key: add .anthropic-key or set ANTHROPIC_API_KEY.'); process.exit(1); }
llm.setApiKey(key);
llm.setWorldviewBlock(PROFILE);
for (const s of SCENARIOS) {
    llm.setSituationBlock(`The user is talking with: ${s.who}.`);
    console.log(`\n${s.who}: ${s.partner}\n  typed: ${s.steer}`);
    try {
        const r = await llm.generateResponses([{ role: 'partner', text: s.partner }], {}, { steer: s.steer });
        for (const o of r.responses || []) console.log(`    ${o.slot.padEnd(13)} ${o.text}`);
    } catch (e) { console.log(`    FAILED: ${e.message}`); }
}
