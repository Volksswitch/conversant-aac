// "Give me a second" - an option that PROMISES an answer - in the REAL app in a real
// browser (December 24 2026, Ken's iPad report). app.js cannot be loaded by a unit
// test, so this drives the whole path twice: in Practice, where the other person must
// reply by themselves (or on one tap of Listen when automatic listening is off), and in
// a live conversation. In both, what they say next goes on a new line below the promise,
// on screen and in the saved file, and their question is still what the AI answers.
//
// The AI, the voice and the microphone are stand-ins.
// Usage:  node scripts/promise-browser-check.mjs

import puppeteer from 'puppeteer';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8129;
const URL = `http://localhost:${PORT}/`;
const pace = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;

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
    window.__asked = [];      // requests for options
    window.__partner = [];    // requests for the practice partner's line
    const lines = ['What can I get you?', 'No rush at all.', 'Coming right up.', 'Anything else?'];
    const realFetch = window.fetch.bind(window);
    const opt = (slot, text, defers = false) => ({ slot, text, hint: text, asks: false, defers });
    window.fetch = async (url, init) => {
        const u = String(url);
        if (u.startsWith('https://api.anthropic.com/v1/messages')) {
            const body = JSON.parse(init.body);
            const messages = body.messages.map((m) => `${m.role}: ${m.content}`);
            let text;
            if (JSON.stringify(body.system).includes('You are role-playing a communication partner')) {
                window.__partner.push(messages);
                text = lines[window.__partner.length - 1] || 'Okay.';
            } else {
                window.__asked.push(messages);
                text = JSON.stringify({ partner_action: 'QUESTION', turn_status: 'COMPLETE', is_repair_initiator: false,
                    open_question: 'none', offered_options: [], offered_range: null, missing_facts: [], missing_other: [],
                    heard_uncertain: messages.at(-1).match(/[a-z]*zz[a-z]*/g) || [], responses: [opt('PREFERRED', 'An iced tea, please.'),
                        opt('DISPREFERRED', 'Give me a second.', true), opt('INITIATIVE', 'What is good here?'), opt('REPAIR', 'Sorry?')] });
            }
            return new Response(JSON.stringify({ content: [{ type: 'text', text }],
                stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 } }),
                { status: 200, headers: { 'content-type': 'application/json' } });
        }
        if (u.startsWith('https://')) return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
        return realFetch(url, init);
    };
    if (window.speechSynthesis) {
        window.speechSynthesis.speak = (utt) => {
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
    window.__hear = (text) => {
        if (!live) throw new Error('The microphone is not on');
        live.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: text, confidence: 0.95 }], { isFinal: true })] });
    };
}

const server = await startServer();
const browser = await puppeteer.launch({ headless: true, args: ['--use-fake-ui-for-media-stream'] });
// One conversation in its own private browser window, with its own storage, so the three
// below run side by side. Its results print together at the end.
async function conversation(title, auto, run) {
    const lines = [title];
    const check = (ok, what) => { lines.push(`${ok ? 'PASS' : 'FAIL'}  ${what}`); if (!ok) failures++; };
    const same = (got, want, what) => {
        const ok = JSON.stringify(got) === JSON.stringify(want);
        check(ok, ok ? what : `${what}: got ${JSON.stringify(got)}`);
    };
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    const screen = () => page.evaluate(() => [...document.querySelectorAll('#transcriptLog .turn, #liveTurn:not([hidden])')]
        .map((d) => `${d.classList.contains('turn-partner') ? 'them' : 'me'}: ${d.textContent.trim()}`));
    const saved = () => page.evaluate(async () => {
        const storage = await import('/js/storage.js');
        const all = (await storage.listConversationLogs()).map((l) => l.data).filter((d) => d && d.exchanges.some((e) => e.role === 'user'))
            .sort((a, b) => String(a.exchanges[0].timestamp).localeCompare(String(b.exchanges[0].timestamp)));
        return all.at(-1).exchanges.filter((e) => e.role === 'user' || e.role === 'partner')
            .map((e) => (e.role === 'user' ? `me: ${e.selectedText}` : `them: ${e.rawTranscript}`));
    });
    const lit = () => page.$eval('#listenBtn', (b) => b.classList.contains('listening'));
    const count = (name) => page.evaluate((n) => window[n].length, name);
    const pick = async (words) => {
        await page.evaluate((w) => [...document.querySelectorAll('#responseOptions .response-card')]
            .find((c) => `${c.getAttribute('aria-label')} ${c.textContent}`.includes(w)).click(), words);
        await pace(2500);
    };
    const listen = async () => { await page.click('#listenBtn'); await pace(1500); };
    const hear = async (t) => { await page.evaluate((x) => window.__hear(x), t); await pace(2500); };
    // End conversation always takes two taps.
    const end = async () => {
        await page.click('#endConversationBtn');
        await pace(400);
        await page.click('#endConversationBtn');
        await pace(1500);
    };


    const practice = async () => {
        await page.click('#settingsBtn');
        await pace(500);
        await page.evaluate(() => document.querySelector('.settings-tab[data-tab="practice"]').click());
        await pace(500);
        await page.evaluate(() => [...document.querySelectorAll('.practice-card')]
            .find((b) => /Ordering at a coffee shop/.test(b.textContent)).click());
        await pace(1000);
    };
    try {
        await page.setViewport({ width: 1280, height: 800 });
        await context.overridePermissions(`http://localhost:${PORT}`, ['microphone']);
        await page.evaluateOnNewDocument(stubs);
        page.on('pageerror', (e) => check(false, `page error: ${e.message}`));
        await page.goto(URL, { waitUntil: 'load' });
        await page.evaluate(async (on) => {
            const storage = await import('/js/storage.js');
            storage.saveApiKey('sk-ant-test-0000000000000000000000000000000000000000');
            storage.saveAutoRelisten(on);
            storage.saveExpressTapMode?.('single');
            storage.savePlaceholderSettings(2, 10, 0, 0);
        }, auto);
        await page.reload({ waitUntil: 'load' });
        await page.click('#startBtn');
        await pace(1500);
        await run({ page, check, same, screen, saved, lit, count, pick, listen, hear, end, practice });
    } catch (e) {
        check(false, `stopped: ${e.message}`);
    } finally {
        await context.close();
    }
    console.log(lines.join('\n'));
}

try {
    await Promise.all([
    conversation('Practice, listening automatic', true, async ({ page, same, check, screen, saved, count, pick, listen, end, practice }) => {
    await practice();
    await listen();
    same(await screen(), ['them: What can I get you?'], 'the barista opens');
    await pick('Give me a second');
    check(await count('__partner') === 2, 'the barista replies to the promise by themselves');
    same((await page.evaluate(() => window.__partner.at(-1))).slice(-2), ['assistant: What can I get you?', 'user: Give me a second.'],
        'and is told the question once, then the promise');
    same(await screen(), ['them: What can I get you?', 'me: Give me a second.', 'them: No rush at all.'],
        'their reply is a new line below the promise');
    same((await page.evaluate(() => window.__asked.at(-1))).slice(-3),
        ['user: What can I get you?', 'assistant: Give me a second.', 'user: No rush at all.'], 'the AI sees all three in order');
    await pick('Give me a second');
    same(await screen(), ['them: What can I get you?', 'me: Give me a second.', 'them: No rush at all.',
        'me: Give me a second.', 'them: Coming right up.'], 'a second promise works the same way');
    await pick('An iced tea');
    const want = ['them: What can I get you?', 'me: Give me a second.', 'them: No rush at all.', 'me: Give me a second.',
        'them: Coming right up.', 'me: An iced tea, please.', 'them: Anything else?'];
    same(await screen(), want, 'the answer follows, and the barista carries on');
    await end();
    same(await saved(), want, 'the saved conversation has the same lines, each once');
    }),
    conversation('Practice, listening not automatic', false, async ({ same, check, screen, lit, count, pick, listen, practice }) => {
    await practice();
    await listen();
    await pick('Give me a second');
    check(!(await lit()), 'Listen goes off after the promise');
    check(await count('__partner') === 1, 'and the barista waits');
    await listen();
    same(await screen(), ['them: What can I get you?', 'me: Give me a second.', 'them: No rush at all.'],
        'one tap of Listen gets the reply');
    }),
    conversation('A live conversation', true, async ({ page, same, check, screen, saved, lit, pick, listen, hear, end }) => {
    await listen();
    await hear('What would you like?');
    await pick('Give me a second');
    check(await lit(), 'the microphone stays on after the promise');
    await page.click('#regenerateBtn');
    await pace(1200);
    check((await page.evaluate(() => window.__asked.at(-1))).at(-1) === 'user: What would you like?', 'New 4 still answers their question');
    await hear('Sure, take your time.');
    same(await screen(), ['them: What would you like?', 'me: Give me a second.', 'them: Sure, take your time.'],
        'what they say next is a new line below the promise');
    await pick('An iced tea');
    const live = ['them: What would you like?', 'me: Give me a second.', 'them: Sure, take your time.', 'me: An iced tea, please.'];
    same(await screen(), live, 'and the answer follows it');
    await hear('What would you like to eat?');
    await pick('Give me a second');
    await end();
    same(await saved(), [...live, 'them: What would you like to eat?', 'me: Give me a second.'],
        'the saved conversation matches, with nothing repeated when it ends on a promise');
    }),
    // Words the AI doubts ("zz" ones here) reach the saved turn however the turn ends,
    // and the report counts them. They were lost from 0.8.3 to 0.15.48.
    conversation('Doubted words', true, async ({ page, same, pick, listen, hear, end }) => {
        await listen();
        await hear('Do you want a fizzle?');
        await pick('An iced tea');
        await hear('Large or bizzle?');
        await page.click('#pardonBtn');
        await pace(1500);
        await hear('Large or small?');
        await page.evaluate(() => [...document.querySelectorAll('#expressPanel .ep-btn')].find((b) => b.textContent.trim() === 'Yes').click());
        await pace(1500);
        await hear('Any sizzle with that?');
        await end();
        const got = await page.evaluate(async () => {
            const storage = await import('/js/storage.js');
            const { summarize } = await import('/js/usage-summary.js');
            const logs = await storage.listConversationLogs();
            const turns = logs.flatMap((l) => l.data.exchanges).filter((e) => e.role === 'partner');
            const h = summarize(logs).hearing;
            return { turns: turns.map((e) => [e.rawTranscript, e.uncertain, e.uncertainChecked]), report: [h.turns, h.flagged, h.flaggedWords] };
        });
        same(got.turns, [['Do you want a fizzle?', ['fizzle'], true], ['Large or bizzle?', ['bizzle'], true],
            ['Large or small?', [], true], ['Any sizzle with that?', ['sizzle'], true]],
        'kept after a card, "ask them to repeat", an Express phrase and End conversation');
        same(got.report, [4, 3, 3], 'and the report counts them');
    }),
    ]);
} finally {
    await browser.close();
    server.kill();
}
console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
