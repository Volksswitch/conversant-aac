/*
 * Does a set of choices come back after the user asks about one of them? (Ken,
 * December 2 2026.) Drives the real prompt, parser and engine against the live AI:
 *   1. the partner offers choices;
 *   2. the user taps one choice's button: three options should choose it, one should
 *      only ask about it, open-ended;
 *   3. the user speaks the one that asks, and the partner explains: the choices should
 *      come back;
 *   4. the same conversation where the partner asks something else first, drops the
 *      subject, or withdraws a choice, and where the user typed instead of tapping.
 * It counts what can be counted and prints the sets for a person to read.
 *
 * Run:  node --no-warnings scripts/choice-clarify-eval.mjs [runs]     (default 2)
 * Needs the API key in .anthropic-key (or ANTHROPIC_API_KEY). About 1 cent a run.
 */
import { loadApiKey } from '../tests/env.mjs';
import * as llm from '../app/js/llm.js';
import * as engine from '../app/js/engine.js';

const key = loadApiKey();
if (!key) { console.error('No API key: add .anthropic-key or set ANTHROPIC_API_KEY.'); process.exit(1); }
llm.setApiKey(key);
llm.setWorldviewBlock('About the user:\n- Name: Marc. Age: 24. Has cerebral palsy and does not speak; uses this app to talk.');
const RUNS = Number(process.argv[2]) || 2;

const PT = { who: 'a physical therapist', q: 'For the shoulder, we could try stretching, dry needling, or a nerve glide. Which would you like to do?', pick: 'dry needling', n: 3 };
const SERVER = { who: 'a server in a restaurant', q: 'For the special you can have the branzino, the risotto, or the short rib. What sounds good?', pick: 'the risotto', n: 3 };
const MOM = { who: 'Mom', q: 'Do you want to go to the lake or the museum on Saturday?', pick: 'the museum', n: 2 };
const CASES = [
    { ...PT, then: "I'd put very thin needles into the tight muscle so it lets go. It takes about ten minutes and you might be sore tomorrow.", want: 'back' },
    { ...SERVER, then: "It's mushrooms and peas with a little parmesan on top.", want: 'back' },
    { ...SERVER, then: "It's mushrooms and peas. It's really good. Want to try it?", want: 'back' },
    { ...MOM, then: "They have a new exhibit on ships. We'd be there about two hours.", want: 'back' },
    { ...PT, then: 'Sure. Have you ever had needles in a muscle before?', want: 'waiting' },
    { ...SERVER, then: 'Let me go ask the kitchen.', want: 'waiting' },
    { ...MOM, then: "Oh, never mind, I forgot we have Grandma's birthday Saturday.", want: 'closed' },
    { ...SERVER, then: "Oh, I'm sorry, we just ran out of the risotto.", want: 'back', n: 2 },
    { ...SERVER, typed: 'is the short rib big', then: "It's a pretty big plate, yeah.", want: 'back' },
    { ...SERVER, typed: 'short rib please', then: 'Great, one short rib. Anything to drink with that?', want: 'closed' },
];

let bad = 0;
const check = (ok, what) => { console.log(`   ${ok ? 'ok  ' : 'MISS'} ${what}`); if (!ok) bad++; };
const show = (snap) => { for (const p of snap.palette) console.log(`        ${p.slot.padEnd(13)} ${p.asks ? 'asks' : '    '} ${p.text}`); };

for (const c of CASES) {
    for (let run = 1; run <= RUNS; run++) {
        console.log(`\n${c.who}: ${c.q}`);
        engine.reset();
        llm.setSituationBlock(`The user is talking with: ${c.who}.`);
        const h = [{ role: 'partner', text: c.q }];
        try {
            let r = await llm.generateResponses(h, engine.buildRequestContext(), {});
            let snap = engine.ingestClassification(r, c.q);
            const offered = engine.openChoices();
            let said = c.typed;
            if (said) {
                engine.selectResponse({ text: said });
            } else {
                r = await llm.generateResponses(h, engine.buildRequestContext(), { focusChoice: c.pick });
                snap = engine.refreshPalette(r.responses);
                console.log(`   tapped "${c.pick}":`); show(snap);
                const asks = snap.palette.filter((p) => p.asks);
                check(asks.length === 1 && asks[0].slot === 'REPAIR', 'three choose it, the last one asks');
                const q = snap.palette.find((p) => p.slot === 'REPAIR');
                said = q.text;
                engine.selectResponse({ ...q, asks: true });
            }
            h.push({ role: 'user', text: said }, { role: 'partner', text: c.then });
            r = await llm.generateResponses(h, engine.buildRequestContext(), {});
            const raw = (r.responses || []).filter((p) => p.slot === 'CHOICE').length;
            snap = engine.ingestClassification(r, c.then);
            console.log(`   user: ${said}\n   then: ${c.then}`); show(snap);
            const got = r.classification.open_question;
            check(got === c.want || (c.want === 'closed' && got === 'none'), `question is "${got}" (wanted "${c.want}")`);
            if (c.want === 'back') {
                check(snap.palette.filter((p) => p.slot === 'CHOICE').length === c.n, `${c.n} choices on screen (the AI sent ${raw})`);
                check(engine.openChoices().length === c.n, `choice buttons: ${engine.openChoices().join(', ')} (offered: ${offered.join(', ')})`);
            } else if (c.want === 'closed') check(!engine.openChoices().length, 'no choice buttons left');
            else check(engine.openChoices().length === c.n, 'choice buttons stay up');
        } catch (e) { check(false, `FAILED: ${e.message}`); }
    }
}
console.log(`\n${bad ? `${bad} missed` : 'Everything as wanted'}. Read the options too: nothing here scores their wording.`);
