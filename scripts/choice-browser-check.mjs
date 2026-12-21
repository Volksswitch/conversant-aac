// Choices that stay open while the user asks about them, in the REAL app in a real
// browser (December 2 2026). app.js cannot be loaded by a unit test, so this drives the
// whole path: three choices heard, a choice button tapped, the question about it spoken,
// the buttons still up, the explanation heard, the choices back, another choice asked
// about before they have finished explaining, New 4 for a different question, and a
// choice spoken, which ends it.
//
// The AI and the microphone are stand-ins; scripts/choice-clarify-eval.mjs checks the
// real AI. Usage:  node scripts/choice-browser-check.mjs

import puppeteer from 'puppeteer';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8127;
const URL = `http://localhost:${PORT}/`;
const pace = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); if (!ok) failures++; };

async function startServer() {
    const proc = spawn('python', [path.join(ROOT, 'scripts', 'dev-server.py'), String(PORT)], { cwd: ROOT, stdio: 'ignore' });
    for (let i = 0; i < 50; i++) {
        try { if ((await fetch(URL)).ok) return proc; } catch { /* not up yet */ }
        await pace(200);
    }
    proc.kill();
    throw new Error('The local app server did not start.');
}

// Installed before the app loads.
function stubs() {
    try { delete Window.prototype.showDirectoryPicker; } catch { /* ignore */ }
    try { delete window.showDirectoryPicker; } catch { /* ignore */ }
    window.__requests = [];
    const realFetch = window.fetch.bind(window);
    const opt = (slot, text, hint, asks = false) => ({ slot, text, hint, asks });
    window.fetch = async (url, init) => {
        const u = String(url);
        if (u.startsWith('https://api.anthropic.com/v1/messages')) {
            const body = JSON.parse(init.body);
            const tail = body.system.filter((b) => !b.cache_control).map((b) => b.text).join('');
            const last = body.messages[body.messages.length - 1];
            const focus = (/picked out "([^"]+)"/.exec(tail) || [])[1];
            const open = /"open_question":\{/.test(tail);
            window.__requests.push({ focus, open, last, avoid: /Previous options to avoid/.test(tail) });
            const choices = /branzino/.test(last.content) || open;
            const reply = { partner_action: 'QUESTION', turn_status: 'COMPLETE', is_repair_initiator: false,
                open_question: open ? 'back' : 'none', offered_options: [], offered_range: null,
                missing_facts: [], missing_other: [], heard_uncertain: [], responses: [] };
            if (focus) {
                const again = /Previous options to avoid/.test(tail);
                reply.responses = [
                    opt('PREFERRED', `The ${focus}, please.`, 'choose'),
                    opt('DISPREFERRED', `I guess the ${focus}.`, 'I guess'),
                    opt('INITIATIVE', `The ${focus}, and some water.`, 'and water'),
                    opt('REPAIR', again ? `Is the ${focus} very rich?` : `Can you tell me more about the ${focus}?`, 'ask', true),
                ];
            } else if (choices) {
                reply.offered_options = ['branzino', 'risotto', 'short rib'];
                reply.responses = [
                    opt('CHOICE', "I'll have the branzino.", 'branzino'), opt('CHOICE', "I'll have the risotto.", 'risotto'),
                    opt('CHOICE', "I'll have the short rib.", 'short rib'), opt('CHOICE_ASK', 'What do you recommend?', 'ask', true),
                ];
            } else {
                reply.responses = [opt('PREFERRED', 'Just water.', 'water'), opt('DISPREFERRED', 'Nothing, thanks.', 'no'),
                    opt('INITIATIVE', 'What do you have?', 'ask', true), opt('REPAIR', 'Sorry?', 'sorry', true)];
            }
            return new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(reply) }],
                stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 } }),
                { status: 200, headers: { 'content-type': 'application/json' } });
        }
        if (u.startsWith('https://')) return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
        return realFetch(url, init);
    };
    window.__spoken = [];
    if (window.speechSynthesis) {
        window.speechSynthesis.speak = (utt) => {
            window.__spoken.push(utt.text);
            setTimeout(() => utt.onstart?.(new Event('start')), 20);
            setTimeout(() => utt.onend?.(new Event('end')), 200);
        };
        window.speechSynthesis.cancel = () => {};
    }
    let live = null;
    class StandIn {
        start() { live = this; setTimeout(() => this.onstart?.(new Event('start')), 10); }
        stop() { if (live === this) live = null; setTimeout(() => this.onend?.(new Event('end')), 10); }
        abort() { this.stop(); }
    }
    window.SpeechRecognition = StandIn;
    window.webkitSpeechRecognition = StandIn;
    window.__mic = {
        isOn: () => !!live,
        hear(text) {
            if (!live) throw new Error('The microphone is not on');
            live.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: text, confidence: 0.95 }], { isFinal: true })] });
        },
    };
}

const server = await startServer();
const browser = await puppeteer.launch({ headless: true, args: ['--use-fake-ui-for-media-stream'] });
try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });
    await browser.defaultBrowserContext().overridePermissions(`http://localhost:${PORT}`, ['microphone']);
    await page.evaluateOnNewDocument(stubs);
    page.on('pageerror', (e) => { console.log('PAGE ERROR', e.message); failures++; });
    await page.goto(URL, { waitUntil: 'load' });
    await page.evaluate(async () => {
        const storage = await import('/js/storage.js');
        storage.saveApiKey('sk-ant-test-0000000000000000000000000000000000000000');
        storage.saveAutoRelisten(true);
        storage.saveExpressTapMode?.('single');
    });
    await page.reload({ waitUntil: 'load' });
    await page.click('#startBtn');
    await pace(1500);

    const cards = () => page.$$eval('#responseOptions .response-card:not(.response-card-empty)',
        (cs) => cs.map((c) => c.getAttribute('aria-label') || c.textContent.trim()));
    const buttons = () => page.$$eval('#expressPanel .ep-choice', (bs) => bs.map((b) => b.textContent.trim()));
    const requests = () => page.evaluate(() => window.__requests.slice());
    const boxes = () => page.$$eval('#expressPanel .ep-btn', (bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }).join(' '));
    const hear = async (text) => {
        const n = (await requests()).length;
        await page.evaluate((t) => window.__mic.hear(t), text);
        await page.waitForFunction((k) => window.__requests.length > k, { timeout: 8000 }, n);
        await pace(700);
    };
    const tapButton = async (label) => {
        const n = (await requests()).length;
        await page.evaluate((l) => [...document.querySelectorAll('#expressPanel .ep-choice')].find((b) => b.textContent.trim() === l).click(), label);
        await page.waitForFunction((k) => window.__requests.length > k, { timeout: 5000 }, n).catch(() => {});
        await pace(500);
    };
    const speak = async (i) => { (await page.$$('#responseOptions .response-card:not(.response-card-empty)'))[i].click(); await pace(1500); };
    const ALL = ['branzino', 'risotto', 'short rib'].join();

    const before = await boxes();
    await page.click('#listenBtn');
    await pace(800);
    await hear('For the special we have branzino, risotto, or short rib. What sounds good?');
    check((await buttons()).join() === ALL, 'the three choices have buttons');
    check((await cards()).slice(0, 3).every((c) => /^I'll have the/.test(c)), 'and an option each');

    await tapButton('risotto');
    let c = await cards();
    check(/The risotto, please/.test(c[0]) && /tell me more about the risotto/.test(c[3]), 'a choice button gives three that choose it and one that asks');
    const asked = (await requests()).length;
    await page.click('#regenerateBtn');
    await page.waitForFunction((k) => window.__requests.length > k, { timeout: 5000 }, asked);
    await pace(500);
    check(/very rich/.test((await cards())[3]), 'New 4 gives a different question about it');

    await speak(3);
    check((await page.evaluate(() => window.__spoken)).includes('Is the risotto very rich?'), 'the question is spoken');
    check((await cards()).length === 0, 'the options clear once something is said');
    check((await buttons()).join() === ALL, 'the choice buttons stay up while they explain');
    check(await page.evaluate(() => window.__mic.isOn()), 'and the app is listening for the explanation');

    // Another choice, tapped before they have said anything.
    await tapButton('short rib');
    let r = (await requests()).at(-1);
    check(r.focus === 'short rib' && r.last.role === 'user' && /branzino/.test(r.last.content), 'another choice can be tapped meanwhile, and their question is what is answered');
    check(/tell me more about the short rib/.test((await cards())[3] || ''), 'and its four options appear');
    const n2 = (await requests()).length;
    await page.click('#regenerateBtn');
    await page.waitForFunction((k) => window.__requests.length > k, { timeout: 5000 }, n2).catch(() => {});
    await pace(500);
    r = (await requests()).at(-1);
    check(r.focus === 'short rib' && r.avoid, 'New 4 there asks for different options about that choice');

    await hear('It is pretty light, just mushrooms and peas.');
    check((await requests()).at(-1).open, 'the AI is told which question is still owed');
    c = await cards();
    check(c.length === 4 && c.slice(0, 3).every((x) => /^I'll have the/.test(x)), 'the explanation brings the choices back');
    check((await buttons()).join() === ALL, 'with their buttons');

    await tapButton('short rib');
    await speak(3);
    await hear('It is braised in red wine.');
    check((await cards()).slice(0, 3).every((x) => /^I'll have the/.test(x)), 'and again after a second question');

    await speak(2);
    check((await page.evaluate(() => window.__spoken)).includes("I'll have the short rib."), 'a choice is spoken');
    check((await buttons()).length === 0, 'choosing takes the buttons away');
    check((await boxes()) === before, 'no Express Panel button moved or changed size throughout');
    await hear('Great. Anything to drink?');
    check(!(await requests()).at(-1).open, 'the settled question is not sent again');

    const saved = await page.evaluate(async () => {
        const storage = await import('/js/storage.js');
        return (await storage.listConversationLogs()).flatMap((l) => (l.data && l.data.exchanges) || [])
            .filter((e) => e.role === 'user').map((e) => [e.selectedText, e.askedOnly === true]);
    });
    check(JSON.stringify(saved) === JSON.stringify([['Is the risotto very rich?', true],
        ['Can you tell me more about the short rib?', true], ["I'll have the short rib.", false]]),
        `the saved conversation marks which turns only asked (${JSON.stringify(saved)})`);
} finally {
    await browser.close();
    server.kill();
}
console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
