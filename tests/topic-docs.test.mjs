/* A topic's documents and the AI (December 28 2026), through the real request.
 *
 * A read that began before the topic was switched off used to put its documents back
 * afterwards, and they went with every later request with nothing on screen to say so.
 */
import { mockFetch, restoreFetch, getFetchCalls } from './env.mjs';
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as llm from '../app/js/llm.js';
import { createTopicDocs } from '../app/js/topic-docs.js';

const REPLY = JSON.stringify({ partner_action: 'QUESTION', turn_status: 'COMPLETE', is_repair_initiator: false,
    responses: [{ slot: 'PREFERRED', text: 'Fine.', hint: 'fine' }] });
const lab = { id: 'lab', sources: ['a'] };
const trip = { id: 'trip', sources: ['b'] };
const text = { a: 'A1C was 6.8', b: 'The train is at noon' };

afterEach(() => { restoreFetch(); llm.setTopicDocs([]); });

// What the AI is actually sent, taken from the request itself.
async function sent() {
    llm.setApiKey('test-key');
    mockFetch(REPLY);
    await llm.generateResponses([{ role: 'partner', text: 'How are you?' }], {}, {});
    return JSON.stringify(getFetchCalls()[0].body.system);
}

function setUp() {
    const s = { topic: null, held: {}, fail: false };
    s.sync = createTopicDocs({
        activeTopic: () => s.topic,
        listSources: async () => { if (s.fail) throw new Error('unreadable'); return [{ id: 'a' }, { id: 'b' }]; },
        readSources: async (ids) => { if (s.held[ids[0]]) await s.held[ids[0]]; return ids.map((id) => ({ name: id, text: text[id] })); },
        setDocs: llm.setTopicDocs,
    });
    s.hold = (id) => { let go; s.held[id] = new Promise((r) => { go = r; }); return () => { s.held[id] = null; go(); }; };
    return s;
}
const soon = () => new Promise((r) => setTimeout(r, 5));

test('a topic switched off while its documents were being read sends none of them', async () => {
    const s = setUp();
    const release = s.hold('a');
    s.topic = lab;
    const slow = s.sync();
    await soon();
    s.topic = null;
    await s.sync();                      // switched off: does not wait for the slow read
    release();
    await slow;
    assert.ok(!(await sent()).includes('A1C'), 'the switched-off topic is not sent');
});

test('changing topic mid-read ends with the new one, and the earlier request waits for it', async () => {
    const s = setUp();
    const releaseA = s.hold('a'), releaseB = s.hold('b');
    s.topic = lab;
    const first = s.sync();
    await soon();
    s.topic = trip;
    const second = s.sync();
    await soon();
    releaseA();
    let firstDone = false;
    first.then(() => { firstDone = true; });
    await soon();
    assert.equal(firstDone, false, 'the older call waits for the newer');
    releaseB();
    await Promise.all([first, second]);
    const body = await sent();
    assert.ok(body.includes('The train is at noon') && !body.includes('A1C'));
});

test('a list that cannot be read keeps what this topic had, and never another topic\'s', async () => {
    const s = setUp();
    s.topic = lab;
    await s.sync();
    s.fail = true;
    await s.sync();
    assert.ok((await sent()).includes('A1C'), 'this topic keeps its documents');
    s.topic = trip;
    await s.sync();
    assert.ok(!(await sent()).includes('A1C'), 'the other topic does not inherit them');
    s.fail = false;
    await s.sync();
    assert.ok((await sent()).includes('The train is at noon'), 'and it is read again next time');
});

test('app.js hands documents to the AI only through topic-docs.js', () => {
    const app = readFileSync(new URL('../app/js/app.js', import.meta.url), 'utf8');
    assert.equal(app.split('llm.setTopicDocs(').length - 1, 1);
    assert.match(app, /const syncTopicDocs = createTopicDocs\(/);
});
