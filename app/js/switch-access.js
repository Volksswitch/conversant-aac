/* SWITCH ACCESS - the one scanner for every screen.
 *
 * Ken, November 12 2026: "implement the design". The design is Documents/Conversant AAC
 * Switch Access Design.docx; the behavior is the Switch Access Proposal's and the three
 * prototypes' (prototypes/switch-access*.html). The rules that decide the next stop
 * live in scan-rules.js, where tests can check them; this file reads the screen, draws
 * the highlight, listens to the switches and presses the buttons.
 *
 * HOW IT FINDS THE STOPS. It reads the page each time something changes, so a button
 * added later is scanned without anyone remembering to add it, and a hidden, switched
 * off or blank button is skipped. Each screen's regions are the page's own containers:
 * the response options (#responseArea), the Express Panel's rows (.ep-row), "In my own
 * words" (.ep-imow), the Command Bar (#listenControls), the keyboard's rows (.kbd-row),
 * Settings' tabs and sections, and any confirmation card.
 *
 * TOUCH WORKS ALONGSIDE THE SWITCHES, FOR GOOD (Ken, November 22 2026, replacing the
 * November 12 rule that touch does nothing while switch access is on; see
 * BLOCK_TOUCH_WITH_SWITCHES). A helper touches or clicks while the user scans. A mouse's
 * buttons act as switches 1, 2 and 3 unless "Mouse buttons also act as switches" is
 * unchecked; unchecked, the mouse clicks normally too.
 *
 * NOTHING MOVES. The highlight is an outline drawn inside the button and the "Leave"
 * outline is a separate box drawn over the region, so the layout - and the keyguard -
 * are the ones a touch user has.
 */

import * as storage from './storage.js';
import * as tapGuard from './tap-guard.js';
import * as keyboard from './keyboard.js';
import { createScanner } from './scan-rules.js';
import { keyMap, keyName, isMouseCode, raceWait, STARTING_VALUES, describeOtherKey } from './switch-settings.js';
import * as pressAgain from './press-again.js';

const $ = (id) => document.getElementById(id);

let count = 0;
let scan = { ...STARTING_VALUES[1] };
let map = {};
let mouseOn = true;
let on = false;
let scanner = null;
let screenId = '';
let pendingFocus = null;      // a stop to put the highlight on when the next screen appears
let synthetic = 0;            // >0 while the scanner itself is pressing a button
let autoTimer = null;
let raceTimer = null;
let inverseTimer = null;
let holdTimer = null;
let readingNext = false;      // the next automatic wait is the reading time for new options
let readOnOptions = false;    // options arrived elsewhere: read them when the scan gets there
let stayPending = false;      // after a key: one more stop on it, then back to the top
let heldOptions = null;       // a newer set of options waiting for the highlight to leave
let updateQueued = false;
let observer = null;
let frameEl = null;           // the "Leave" outline box
const regionEls = [];         // outlines drawn OVER a highlighted region (see drawRegion)
let listEl = null;            // a drop-down list opened for scanning
let listFor = null;
let capture = null;           // { done, timer } while a switch is being set by pressing it
let lastSetCode = '';
let lastSetMouse = -1;        // the mouse button just used to set a switch: its release is not a press
let lastAccept = -1e12;
// `src` is what pressed it ("key Space", "mouse left"): a release only ends the press
// it belongs to. `lastBeat` and `beatTimer` follow a held key's repeats (see beat()).
const mkSw = () => ({ down: false, src: '', stoppedSrc: '', t: 0, lastBeat: 0, beatTimer: null, minTimer: null, raceTimer: null, raced: false });
const sw = { 1: mkSw(), 2: mkSw(), 3: mkSw() };
const BUTTON = { 0: 'left', 1: 'middle', 2: 'right' };
// Which switch a mouse button is: the starting buttons (left 1, right 2, middle 3) unless
// the user set a mouse button for a switch (see keyMap).
const mouseSwitch = (button) => map['Mouse' + button] || 0;
const mouseSrc = (button) => 'mouse ' + (BUTTON[button] || button);
// "key Enter" -> "Enter", "mouse left" -> "left mouse button": the name on screen.
function srcName(src) {
    const s = String(src || '');
    if (s.startsWith('key ')) return keyName(s.slice(4));
    if (s.startsWith('mouse ')) return s.slice(6) + ' mouse button';
    return s;
}

// ---------------------------------------------------------------- what the switches did
/*
 * A SHORT RECORD OF EVERY SWITCH PRESS AND WHAT BECAME OF IT, for the problem report
 * (Ken, November 21 2026). On his Android tablet the switches stopped doing anything after
 * switch 1 was held down, and stayed dead after the app was restarted, and nothing on
 * screen or in a report could say whether the presses were still ARRIVING and being
 * ignored, or had stopped arriving at all. Those call for completely different fixes,
 * so each press is noted with what it did, or why it did nothing.
 *
 * NO WORDS. A key that is a switch is named (the user chose it); any other key is noted
 * only as "a letter key" or "a number key" when it would type something, so typing on a
 * physical keyboard cannot be read back out of a report. A press is noted by the stop it
 * acted on (its position, '#startBtn' or 'epGrid/2.1'), never by a phrase's words.
 *
 * Kept in browser storage as well, so a report sent after a restart still carries the
 * session that went wrong.
 */
const TRACE_MAX = 80;
const TRACE_KEY = 'aac_switch_trace';
const TRACE_MAX_AGE_MS = 7 * 24 * 3600 * 1000;
const sessionStart = new Date().toISOString();
const trace = [];
let previousTrace = null;
let traceSaveTimer = null;
try {
    const raw = JSON.parse(localStorage.getItem(TRACE_KEY));
    if (raw && Array.isArray(raw.entries) && raw.entries.length && raw.at
        && Date.now() - Date.parse(raw.at) < TRACE_MAX_AGE_MS) previousTrace = raw;
} catch { previousTrace = null; }

function note(what, { src = '', n = 0, did = '' } = {}) {
    try {
        const t = Math.round(performance.now());
        const last = trace[trace.length - 1];
        const said = String(did).slice(0, 80);
        // The same thing again is counted, not listed: a held key's repeats or a run of
        // blocked touches would otherwise push everything useful out of the record.
        if (last && last.what === what && last.src === src && last.n === n && last.did === said) {
            last.times = (last.times || 1) + 1;
            last.until = t;
        } else {
            trace.push({ t, what, src, n, did: said });
            while (trace.length > TRACE_MAX) trace.shift();
        }
        if (!traceSaveTimer) traceSaveTimer = setTimeout(saveTrace, 1000);
    } catch { /* never what breaks the switches */ }
}
function saveTrace() {
    traceSaveTimer = null;
    try { localStorage.setItem(TRACE_KEY, JSON.stringify({ at: sessionStart, entries: trace })); } catch { /* full or private */ }
}

/*
 * A FAILURE IN ONE STEP MUST NOT STOP THE SCAN. The automatic scan, racing and the
 * inverse scan are each a chain of timers, and an exception part-way through a step
 * used to end the chain silently: the highlight froze and the switches looked dead.
 * Now the failure is noted, logged (at most a few times a session), and the chain
 * carries on.
 */
let loggedFailures = 0;
function guarded(what, fn) {
    try { return fn(); }
    catch (err) {
        const msg = (err && err.message) || String(err);
        note('failure', { did: `${what}: ${msg}` });
        if (loggedFailures++ < 3) {
            try { storage.logError('switch-access', `${what}: ${(err && err.stack) || msg}`); } catch { /* best effort */ }
        }
        return undefined;
    }
}

// The screens by the names a person would use, for the report (currentScreen's ids are
// for the code).
const SCREEN_NAMES = {
    list: 'a drop-down list', dialog: 'a card', kbd: 'the keyboard', settings: 'Settings',
    prestart: 'the start screen', composer: '"In my own words"', conversation: 'the conversation screen',
};
const screenName = (id) => SCREEN_NAMES[id] || id;

/*
 * TOUCH WORKS ALONGSIDE THE SWITCHES, AND THAT IS NOW THE DESIGN, NOT A STOPGAP (Ken,
 * November 22 2026: "Ignore my Nov 21 decision. I've run into too many situations where
 * having an alternative mode to interact with Conversant was useful"). The November 12
 * rule - touch does nothing while switch access is on, so the user commits to one way of
 * using the app - was put off on November 21 because a tablet whose switches stopped
 * left nothing working, and is now dropped: a support person touching or clicking while
 * the user scans is a combination worth having, not a risk to remove. So touch, a pen and
 * a mouse whose buttons are not switches work as they do without switches. A mouse whose
 * buttons ARE switches is a set of switches. tests/switch-settings.test.mjs fails if this
 * is set to true. "?block-touch" in the address still turns the old rule on, only so the
 * code that does it can be tried; nothing a user can reach turns it on.
 */
const BLOCK_TOUCH_WITH_SWITCHES = false;
const blockTouch = BLOCK_TOUCH_WITH_SWITCHES || (() => {
    try { return new URLSearchParams(location.search).has('block-touch'); } catch { return false; }
})();

/*
 * WHAT STILL TAKES TOUCH WHEN THE RULE IS ON. The report link on the start screen exists
 * for when the app cannot be driven, and when the SWITCHES are what stopped working, a
 * helper holding the tablet has nothing but touch. So the report link, the "Send a report"
 * button on the start-up failure card, the start screen's "Switches not working?" link,
 * and the cards they open, take touch. A mouse whose buttons are switches stays a set of
 * switches even there.
 */
const TOUCH_ESCAPES = '#startReportBtn, #startupErrorReportBtn, #switchOffBtn';
let touchDepth = 0;
function escapesBlock(t) {
    if (!(t instanceof Element)) return false;
    if (t.closest(TOUCH_ESCAPES)) return true;
    return touchDepth > 0 && !!t.closest('dialog[open]');
}

/*
 * THE NOTE WHEN A TOUCH IS IGNORED (Ken, November 21 2026). With nothing on screen to
 * say so, a touch that does nothing reads as a frozen app - it read that way to Ken, who
 * decided touch should be off. Shown only while the rule above is on. Drawn over the
 * screen in the switch highlight's colors, so nothing moves.
 */
let touchNoteEl = null;
let touchNoteTimer = null;
function showTouchNote() {
    try {
        if (!touchNoteEl) {
            touchNoteEl = document.createElement('div');
            touchNoteEl.id = 'touchOffNote';
            touchNoteEl.setAttribute('role', 'status');
        }
        const host = topDialog() || (settingsOpen() ? $('settingsDialog') : null) || document.body;
        if (touchNoteEl.parentNode !== host) host.appendChild(touchNoteEl);
        touchNoteEl.textContent = prestart()
            ? 'Touch is off while switch access is on. If the switches are not working, tap "Switches not working?" below.'
            : 'Touch is off while switch access is on. If the switches are not working, close and reopen the app to turn switch access off.';
        touchNoteEl.hidden = false;
        clearTimeout(touchNoteTimer);
        touchNoteTimer = setTimeout(() => { if (touchNoteEl) touchNoteEl.hidden = true; }, 5000);
    } catch { /* a note must never be what breaks the switches */ }
}
/*
 * DID THIS EVENT COME FROM A MOUSE? Decided by the PRESS, never by what the later events
 * say about themselves. One tap makes a whole run of events (a press, mouse events, a
 * click), and only the press names its source reliably.
 *
 * Until December 4 2026 each event was judged on its own: a click was a mouse's if it said
 * so, or if it came more than 0.8 seconds after the finger went down. A mouse's clicks are
 * switch presses and are stopped, so a tap judged wrongly did NOTHING. On Ken's iPad 10
 * (iPadOS 27) that was every tap, the start screen included, with "Use switches" on: the
 * app looked frozen and reopening it did not help. A click with no press at all, which is
 * how a device's own switch feature or a screen reader can choose a button, was stopped
 * for the same reason.
 */
let lastMouseAt = -1e12;
let lastFingerAt = -1e12;
let mouseHeld = false;
const MOUSE_TAIL_MS = 1000;   // how long after a mouse press its click and menu can follow
function followPress(e) {
    if (e.type !== 'pointerdown' && e.type !== 'pointerup') return;
    if (e.pointerType === 'mouse') {
        mouseHeld = e.type === 'pointerdown';
        lastMouseAt = performance.now();
    } else {
        mouseHeld = false;
        lastFingerAt = performance.now();
    }
}
function fromMouse(e) {
    if (e.type.startsWith('touch')) return false;
    if (e.type === 'pointerdown' || e.type === 'pointerup') return e.pointerType === 'mouse';
    if (lastFingerAt >= lastMouseAt) return false;
    return mouseHeld || performance.now() - lastMouseAt < MOUSE_TAIL_MS;
}
/** Run a problem report with touch allowed on the cards it opens. */
export async function withTouch(run) {
    touchDepth++;
    try { return await run(); } finally { touchDepth--; }
}

// ---------------------------------------------------------------- reading the page

function shown(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest('[hidden]')) return false;
    if (el.closest('[inert]') && !el.closest('dialog[open]')) return false;
    if (!el.getClientRects().length) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
}
function usable(el) {
    return shown(el) && !el.disabled && el.getAttribute('aria-disabled') !== 'true';
}

// A key that survives a redraw: the element's id, or its position under the nearest
// ancestor that has one. The Express Panel and the keyboard redraw often, and a key
// tied to the element itself would lose the highlight's place every time.
function keyFor(el) {
    if (!el) return '';
    if (el.id) return '#' + el.id;
    const parts = [];
    let node = el;
    while (node && node.parentElement && !node.id) {
        parts.unshift([...node.parentElement.children].indexOf(node));
        node = node.parentElement;
    }
    return (node && node.id ? node.id : '') + '/' + parts.join('.');
}
function labelOf(el) {
    return (el.getAttribute('aria-label') || el.textContent || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 80);
}

// Which buttons need a second press is tap-guard's one list, for touch and switches
// alike (End conversation and "Don't save" always do).
function itemNode(el, extra = {}) {
    return { key: keyFor(el), kind: 'item', label: labelOf(el), el,
             needsTwo: tapGuard.needsSecondTap(el), ...extra };
}
function groupNode(key, label, el, kids, extra = {}) {
    return { key, kind: 'group', label, el, kids, exitByPass: scan.exit === 'pass', ...extra };
}
function leaveNode(key, frame, label, extra = {}) {
    return { key, kind: 'leave', label, frame, ...extra };
}
const leaving = () => scan.exit === 'leave';

// ---------------------------------------------------------------- which screen

function topDialog() {
    const open = [...document.querySelectorAll('dialog[open]')].filter((d) => d.id !== 'settingsDialog');
    return open[open.length - 1] || null;
}
function keyboardShowing() {
    const k = $('appKeyboard');
    return !!k && !k.classList.contains('hidden') && shown(k);
}
function typingIn(container) {
    const a = document.activeElement;
    return keyboardShowing() && !!a && container.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName);
}
function prestart() {
    const main = document.querySelector('main');
    return !!main && main.classList.contains('disabled');
}
function composerOpen() {
    const c = $('composerOverlay');
    return !!c && !c.hidden;
}
function settingsOpen() {
    const d = $('settingsDialog');
    return !!d && d.open;
}

function currentScreen() {
    if (listEl) return 'list';
    const dlg = topDialog();
    if (dlg) return typingIn(dlg) ? 'kbd' : 'dialog';
    if (settingsOpen()) return typingIn($('settingsDialog')) ? 'kbd' : 'settings';
    if (prestart()) return 'prestart';
    if (composerOpen()) return 'composer';
    return 'conversation';
}

function buildRoot() {
    switch (currentScreen()) {
        case 'list': return listRoot();
        case 'dialog': return controlsIn(topDialog(), []);
        case 'kbd': return keyboardRoot();
        case 'settings': return settingsRoot();
        case 'prestart': return controlsIn($('startBlock'), []);
        case 'composer': return composerRoot();
        default: return conversationRoot();
    }
}

// ---------------------------------------------------------------- the conversation screen

function optionEls() {
    const box = $('responseOptions');
    if (!box) return [];
    return [...box.querySelectorAll('button.response-card:not(.response-card-empty)')].filter((el) => usable(el) && labelOf(el));
}
function expressRows(grid = $('epGrid')) {
    if (!grid) return [];
    const rows = [...grid.querySelectorAll('.ep-row')].map((row) => {
        let cells = [...row.querySelectorAll('.ep-btn')].filter((b) => usable(b)
            && !b.classList.contains('ep-imow') && !b.classList.contains('ep-undefined'));
        if (scan.moreFirst === 'first') {
            const more = cells.filter((b) => b.classList.contains('ep-more'));
            cells = more.concat(cells.filter((b) => !b.classList.contains('ep-more')));
        }
        return { row, cells, flex: !!row.querySelector('.ep-band-flex') };
    }).filter((r) => r.cells.length);
    if (scan.flexFirst) return rows.filter((r) => r.flex).concat(rows.filter((r) => !r.flex));
    return rows;
}
const rowGroup = (r, i) => groupNode('row' + i, `Row ${i + 1}`, r.row, () => expressRows(r.row.closest('#epGrid')).find((x) => x.row === r.row)?.cells.map((b) => itemNode(b)) || [],
                                    { exitByPass: true });
function commandEls() {
    const bar = $('listenControls');
    return bar ? [...bar.querySelectorAll('button')].filter(usable) : [];
}

function conversationRoot() {
    const new4 = $('regenerateBtn');
    const imow = document.querySelector('#epGrid .ep-imow');
    if (scan.pattern === 'items') {
        return [
            ...optionEls().map((el) => itemNode(el)),
            ...(optionEls().length && usable(new4) ? [itemNode(new4)] : []),
            ...expressRows().flatMap((r) => r.cells.map((b) => itemNode(b))),
            ...(usable(imow) ? [itemNode(imow)] : []),
            ...commandEls().map((b) => itemNode(b)),
        ];
    }
    const nodes = [];
    if (optionEls().length) {
        nodes.push(groupNode('options', 'Response options', $('responseArea'), () => [
            ...optionEls().map((el) => itemNode(el)),
            ...(usable($('regenerateBtn')) ? [itemNode($('regenerateBtn'))] : []),
            ...(leaving() ? [leaveNode('leave-options', $('responseArea'), 'Leave the response options')] : []),
        ]));
    }
    // The Express Panel is never a stop itself: the scan goes straight to its first row
    // (Ken, November 12 2026).
    if (expressRows().length) {
        nodes.push(groupNode('express', 'Express Panel', $('epGrid'), () => [
            ...expressRows().map(rowGroup),
            ...(leaving() ? [leaveNode('leave-express', $('epGrid'), 'Leave the Express Panel')] : []),
        ], { enterDirect: true }));
    }
    if (usable(imow)) nodes.push(itemNode(imow));
    if (commandEls().length) {
        nodes.push(groupNode('commands', 'Command Bar', $('listenControls'), () => [
            ...commandEls().map((b) => itemNode(b)),
            ...(leaving() ? [leaveNode('leave-commands', $('listenControls'), 'Leave the Command Bar')] : []),
        ]));
    }
    return nodes;
}

// ---------------------------------------------------------------- the keyboard

function keyRows() {
    const kbd = $('appKeyboard');
    if (!kbd) return [];
    return [...kbd.querySelectorAll('.kbd-row')].map((row) => ({
        row,
        keys: [...row.querySelectorAll('button.kbd-key')].filter((k) => usable(k)
            && !(k.classList.contains('kbd-suggest') && scan.suggest !== 'key')),
    })).filter((r) => r.keys.length);
}
const keyItem = (k) => itemNode(k, { after: 'key' });

// The word suggestion as its own stop: the text box itself is highlighted, and choosing
// it finishes the word and adds a space. Only when there is a suggestion.
function suggestionStop(field) {
    if (!field || !keyboard.suggestionWord() || !['first', 'last'].includes(scan.suggest)) return [];
    return [{ key: 'suggest', kind: 'item', label: 'Suggested word: ' + keyboard.suggestionWord(), el: field,
              act: () => { keyboard.acceptSuggestion(); return 'top'; } }];
}

function keyboardGroup(field, leaveAct) {
    const kbd = $('appKeyboard');
    const sug = suggestionStop(field);
    const kids = () => {
        const rows = keyRows();
        const body = scan.pattern === 'items'
            ? rows.flatMap((r) => r.keys.map(keyItem))
            : rows.map((r, i) => groupNode('krow' + i, labelOf(r.row).slice(0, 30), r.row,
                () => (keyRows()[i] ? keyRows()[i].keys.map(keyItem) : []), { exitByPass: true }));
        return [
            ...(scan.suggest === 'first' ? sug : []),
            ...body,
            ...(scan.suggest === 'last' ? sug : []),
            // "Leave keyboard" is always there, however the scan moves, and always last.
            leaveNode('leave-kbd', kbd, 'Leave keyboard', leaveAct ? { act: leaveAct } : {}),
        ];
    };
    // The keyboard never leaves on its own, and the scan goes straight inside it.
    return groupNode('kbd', 'Keyboard', kbd, kids, { enterDirect: true, exitByPass: false });
}

// "In my own words": the keyboard, then Speak / Reframe / Cancel, then the Command Bar.
function composerRoot() {
    const field = $('composerInput');
    const btns = ['speakBtn', 'reframeBtn', 'cancelComposerBtn'].map($).filter(usable);
    const nodes = [keyboardGroup(field, null)];
    if (scan.pattern === 'items') {
        nodes.push(...btns.map((b) => itemNode(b)), ...commandEls().map((b) => itemNode(b)));
        return nodes;
    }
    if (btns.length) nodes.push(groupNode('composerBtns', 'Speak, Reframe, Cancel', $('composerControls'),
        () => ['speakBtn', 'reframeBtn', 'cancelComposerBtn'].map($).filter(usable).map((b) => itemNode(b)), { exitByPass: true }));
    if (commandEls().length) nodes.push(groupNode('commands', 'Command Bar', $('listenControls'),
        () => commandEls().map((b) => itemNode(b)), { exitByPass: true }));
    return nodes;
}

// Typing in a box in Settings, About Me or a card: the keyboard alone, and leaving it
// puts the box down and the highlight back on it.
function keyboardRoot() {
    const field = document.activeElement;
    return [keyboardGroup(field, () => {
        const key = keyFor(field);
        field.blur();
        keyboard.hideKeyboard();
        pendingFocus = key;
        return 'stay';
    })];
}

// ---------------------------------------------------------------- Settings and cards

const CONTROL = 'button, select, textarea, summary, input, [role="button"], .settings-tab';
function isControl(el) {
    if (!el.matches(CONTROL)) return false;
    if (el.tagName === 'INPUT' && el.type === 'hidden') return false;
    return true;
}
// A slider with − and + buttons beside it is reached through the buttons: on a slider
// the press itself would be the value.
function skipControl(el) {
    if (el.tagName === 'INPUT' && el.type === 'range') {
        return !!(el.parentElement && el.parentElement.querySelector('button'));
    }
    return false;
}

function controlNode(el, scope) {
    const node = itemNode(el, { scope, after: 'stay' });
    if (el.tagName === 'SELECT') {
        node.needsTwo = false;
        node.act = () => (scan.dropdown === 'cycle' ? cycleSelect(el) : openList(el));
    } else if (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|range|color|file)$/.test(el.type))) {
        node.act = () => { el.focus(); keyboard.showFor(el); return 'stay'; };
    } else if (el.tagName === 'INPUT' && el.type === 'range') {
        node.act = () => { stepRange(el); return 'stay'; };
    }
    return node;
}

// The stops inside a container, in page order. A closed section is its heading; an
// open section's controls take its heading's place (Ken, November 10 2026).
function controlsIn(container, scope) {
    const out = [];
    if (!container) return out;
    const walk = (el) => {
        for (const child of el.children) {
            if (child.hidden || child.id === 'appKeyboard' || child.id === 'predGhost' || child.id === 'scanFrame') continue;
            // A control meant for a helper's touch, not the switches (data-scan-skip):
            // "Switches not working?" would otherwise let a stray press turn the
            // switches off.
            if (child.dataset && 'scanSkip' in child.dataset) continue;
            if (child.tagName === 'DETAILS') { out.push(...sectionNodes(child, scope)); continue; }
            if (isControl(child)) {
                if (usable(child) && !skipControl(child)) out.push(controlNode(child, scope));
                continue;
            }
            if (child.id === 'expressPanel') { out.push(...hostedPanel(child, scope)); continue; }
            walk(child);
        }
    };
    walk(container);
    return out;
}

function sectionNodes(details, scope) {
    const sum = details.querySelector(':scope > summary');
    if (!sum || !shown(sum)) return [];
    const k = keyFor(sum);
    if (!details.open) {
        return [itemNode(sum, { scope, needsTwo: false, act: () => { press(sum); return { focusFirstIn: details }; } })];
    }
    const sc = [...scope, 'sec:' + k];
    const inner = [];
    for (const child of details.children) {
        if (child === sum) continue;
        if (child.tagName === 'DETAILS') inner.push(...sectionNodes(child, sc));
        else if (isControl(child)) { if (usable(child) && !skipControl(child)) inner.push(controlNode(child, sc)); }
        else inner.push(...controlsIn(child, sc));
    }
    if (leaving()) {
        inner.push(leaveNode('leave-' + k, details, 'Leave this section', {
            scope: sc, act: () => { press(sum); return { focusKey: k }; } }));
    }
    return inner.length ? inner : [itemNode(sum, { scope, needsTwo: false })];
}

// The Express Panel shown beside the Express tab: its rows, to pick a button to edit.
function hostedPanel(panel, scope) {
    const grid = panel.querySelector('#epGrid');
    const rows = expressRows(grid);
    if (!rows.length) return [];
    return [groupNode('ep-settings', 'Express Panel', grid, () => expressRows(grid).map((r, i) =>
        groupNode('srow' + i, `Row ${i + 1}`, r.row, () => (expressRows(grid)[i] ? expressRows(grid)[i].cells.map((b) => itemNode(b, { after: 'stay', needsTwo: false })) : []),
                  { exitByPass: true })), { scope })];
}

// Settings is one cycle: the tabs, with the chosen tab's sections in its place, then
// the help and close buttons.
function settingsRoot() {
    const nodes = [];
    const tabs = [...document.querySelectorAll('#settingsTabs .settings-tab')].filter(shown);
    tabs.forEach((t, i) => {
        if (!t.classList.contains('active')) {
            nodes.push(itemNode(t, { needsTwo: false, act: () => { press(t); return { focusFirstIn: activePanel() }; } }));
            return;
        }
        const sc = ['tab:' + (t.dataset.tab || i)];
        const panel = activePanel();
        const inner = controlsIn(panel, sc);
        // On the Express tab the panel is shown beside Settings, hosted in the dialog.
        const hosted = $('settingsDialog').querySelector('#expressPanel');
        if (hosted && panel && !panel.contains(hosted)) inner.unshift(...hostedPanel(hosted, sc));
        nodes.push(...(inner.length ? inner : [itemNode(t, { needsTwo: false })]));
        if (leaving() && inner.length) {
            const next = tabs[i + 1] || $('closeSettingsBtn');
            nodes.push(leaveNode('leave-tab', panel, 'Leave this tab', { scope: sc, act: () => ({ focusKey: keyFor(next) }) }));
        }
    });
    for (const id of ['settingsHelpBtn', 'closeSettingsBtn']) if (usable($(id))) nodes.push(itemNode($(id), { needsTwo: false }));
    return nodes;
}
function activePanel() {
    return document.querySelector('#settingsContent .tab-panel.active');
}

// A drop-down list, two ways (a setting): each press moves to the next choice, or a
// press opens the list and the choices are scanned.
function cycleSelect(el) {
    const n = el.options.length;
    if (!n) return 'stay';
    let i = el.selectedIndex;
    for (let step = 0; step < n; step++) {
        i = (i + 1) % n;
        if (!el.options[i].disabled) break;
    }
    el.selectedIndex = i;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return 'stay';
}
function openList(el) {
    closeList();
    listFor = el;
    listEl = document.createElement('div');
    listEl.id = 'scanList';
    listEl.setAttribute('role', 'listbox');
    const r = el.getBoundingClientRect();
    listEl.style.left = `${Math.max(4, r.left)}px`;
    listEl.style.top = `${Math.max(4, Math.min(r.bottom, window.innerHeight * 0.4))}px`;
    listEl.style.minWidth = `${r.width}px`;
    [...el.options].forEach((o, i) => {
        if (o.disabled) return;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'scan-list-item' + (i === el.selectedIndex ? ' scan-list-current' : '');
        b.textContent = o.textContent;
        b.dataset.index = String(i);
        listEl.appendChild(b);
    });
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'scan-list-item scan-list-cancel';
    cancel.textContent = 'Close the list';
    listEl.appendChild(cancel);
    (el.closest('dialog[open]') || document.body).appendChild(listEl);
    pendingFocus = keyFor(listEl.children[Math.max(0, [...listEl.children].findIndex((c) => c.classList.contains('scan-list-current')))]);
    return 'stay';
}
function closeList() {
    if (listEl) listEl.remove();
    listEl = null;
}
function listRoot() {
    return [...listEl.querySelectorAll('button')].map((b) => itemNode(b, { needsTwo: false, act: () => {
        const sel = listFor;
        if (b.dataset.index !== undefined && sel) {
            sel.selectedIndex = Number(b.dataset.index);
            sel.dispatchEvent(new Event('input', { bubbles: true }));
            sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        closeList();
        pendingFocus = sel ? keyFor(sel) : null;
        return 'stay';
    } }));
}
function stepRange(el) {
    const step = Number(el.step) || 1;
    const max = Number(el.max || 100), min = Number(el.min || 0);
    let v = Number(el.value) + step;
    if (v > max) v = min;
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
}

// ---------------------------------------------------------------- pressing a button

// A complete touch, start and end: some buttons act at the start of a touch (the
// keyboard keys), so a click alone would not do (Design section 2.2).
function press(el, opts = {}) {
    if (!el || !el.isConnected) return;
    synthetic++;
    try {
        if (opts.confirmed || tapGuard.needsSecondTap(el)) tapGuard.letNextThrough(true);
        const o = { bubbles: true, cancelable: true, composed: true, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, pointerId: 1 };
        el.dispatchEvent(new PointerEvent('pointerdown', o));
        if (el.isConnected) el.dispatchEvent(new MouseEvent('mousedown', o));
        if (el.isConnected) el.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0 }));
        if (el.isConnected) el.dispatchEvent(new MouseEvent('mouseup', { ...o, buttons: 0 }));
        if (el.isConnected) el.click();
    } finally {
        tapGuard.letNextThrough(false);
        synthetic--;
    }
}

function perform(effect) {
    const n = effect.node;
    markChosen(n.el || n.frame);
    let how = n.after || 'region';
    if (n.act) {
        const r = n.act();
        if (r) how = r;
    } else if (n.el) {
        press(n.el, { confirmed: effect.confirmed });
    }
    if (how === 'key') {
        if (scan.stayKey) { stayPending = true; scanner.afterAct('stay'); }
        else scanner.afterAct(scan.pattern === 'items' ? 'top' : 'region');
    } else if (how && typeof how === 'object' && how.focusFirstIn) {
        const first = firstKeyIn(how.focusFirstIn);
        scanner.afterAct(first ? { focusKey: first } : 'stay');
    } else {
        scanner.afterAct(how);
    }
    // The screen may have changed under the press; the next update catches up.
    queueUpdate();
}

function firstKeyIn(container) {
    if (!container) return null;
    const keys = [];
    const walkNodes = (nodes) => { for (const n of nodes) { if (n.el && container.contains(n.el)) { keys.push(n.key); return; } } };
    walkNodes(buildRoot());
    return keys[0] || null;
}

// ---------------------------------------------------------------- moving and choosing

// Returns what it did, for the record of switch presses.
function move(dir) {
    if (!scanner) return 'no scanner';
    // The reading time is for the wait on the options themselves. Any move makes a
    // pending one stale, or it would surface later as one long, unexplained pause.
    readingNext = false;
    if (stayPending) {
        stayPending = false;
        scanner.afterAct(scan.pattern === 'items' ? 'top' : 'region');
    } else if (dir > 0) {
        scanner.advance();
    } else {
        scanner.retreat();
    }
    afterMove();
    const n = scanner.current();
    return (dir > 0 ? 'moved to ' : 'moved back to ') + (n ? n.key : 'nothing');
}
function afterMove() {
    const n = scanner.current();
    // Options that arrived while the user was elsewhere get their reading time now.
    if (readOnOptions && n && n.key === 'options') { readingNext = true; readOnOptions = false; }
    releaseHeldOptions();
    draw();
    schedule();
}

// Returns what it did, for the record of switch presses.
function choose() {
    if (!scanner) return 'no scanner';
    const effect = scanner.choose();
    stayPending = false;
    clearTimeout(holdTimer);
    if (!effect) { draw(); schedule(); return 'nothing to choose'; }
    if (effect.type === 'hold') {
        // Waiting for the second press, for as long as "Time allowed between the two
        // taps" allows; then the scan carries on.
        holdTimer = setTimeout(() => guarded('waiting for a second press', () => { scanner.cancelHold(); draw(); schedule(); }), secondPressMs());
        clearTimeout(autoTimer);
        draw();
        return 'waiting for a second press on ' + effect.node.key;
    }
    if (effect.type === 'act') perform(effect);
    releaseHeldOptions();
    draw();
    schedule();
    const key = effect.node ? effect.node.key : '';
    return (effect.type === 'act' ? 'pressed ' : effect.type === 'entered' ? 'went into ' : 'left ') + key;
}

// How long the scan waits for the second press. NOT the touch "Time allowed between the
// two taps" alone: that defaults to 0.4 s, and a switch press within 0.3 s of the last
// is thrown away as a bounce, so End conversation - which always asks for a second
// press - could almost never be confirmed (Ken, November 13 2026). At least 2 s, the
// prototype's value; longer if the user has set a longer tap window.
const SECOND_PRESS_MIN_MS = 2000;
function secondPressMs() {
    return Math.max(SECOND_PRESS_MIN_MS, storage.loadDoubleTapMs(), (scan.repeatMs || 0) + 1000);
}

function schedule() {
    clearTimeout(autoTimer);
    autoTimer = null;
    if (!on || scan.method !== 'auto' || !scanner || scanner.held()) return;
    const wait = (readingNext ? scan.reading : scan.speed) * 1000;
    readingNext = false;
    autoTimer = setTimeout(() => {
        autoTimer = null;
        guarded('automatic scan', () => move(1));
        // move() schedules the next step itself; if it failed before getting there,
        // the scan must not stop.
        if (!autoTimer) schedule();
    }, Math.max(200, wait));
}

// ---------------------------------------------------------------- the switches

/*
 * A SWITCH WHOSE RELEASES STOPPED ARRIVING IS TREATED AS TAP-ONLY (Ken's iPad 10, December
 * 9 2026: "The highlight started advancing rapidly and I couldn't stop it"). Partway
 * through a session every mouse switch press arrived with a finger-type press beside it
 * and no release ever followed. Each press was taken as a hold, so the highlight raced;
 * the next press stopped that race (the missing release is noticed then) but lost its own
 * release too, and raced again 0.4 s later. No press could stop it.
 *
 * So the first time a press arrives with the last one from the same source never let go,
 * that source stops racing: its presses step or choose and nothing waits on a release.
 * A release that does arrive from that source ends this, since releases are working again -
 * ONCE. After a second lost release in a session the source never races again (Ken's iPad,
 * December 24 2026: releases came and went, so each one that arrived set up the next
 * runaway).
 *
 * ANY PRESS OF ANY SWITCH STOPS A RACE AND DOES NOTHING ELSE (same report: "Select didn't
 * work, it just started cycling in the selected region"). The choose switch used to act on
 * whatever the running highlight was passing, and the race went on inside it. The switch
 * that was racing is let go, and if its release never does arrive, its next press counts
 * that release as lost (stoppedSrc).
 *
 * Inverse scanning is not covered: it needs releases to choose at all, and a source whose
 * releases are lost cannot drive it.
 */
const noReleaseFrom = new Set();
const lostReleases = new Map();   // source -> how many of its releases have gone missing
const LOST_LIMIT = 2;
function stopTrusting(src, n) {
    if (!src || noReleaseFrom.has(src)) return;
    noReleaseFrom.add(src);
    const lost = (lostReleases.get(src) || 0) + 1;
    lostReleases.set(src, lost);
    note('tap only', { src, n, did: lost >= LOST_LIMIT
        ? 'a second release went missing: no more racing this session'
        : 'its releases are not arriving: no racing until one does' });
}
function trustAgain(src, n) {
    if ((lostReleases.get(src) || 0) >= LOST_LIMIT) return;
    if (!noReleaseFrom.delete(src)) return;
    note('releases back', { src, n, did: 'a release arrived: holding races again' });
}
// Which mouse switch is down, for the record ("switch 2 (mouse right)"), or ''.
function mouseSwitchDown() {
    const n = [1, 2, 3].find((k) => sw[k].down && sw[k].src.startsWith('mouse'));
    return n ? `switch ${n} (${sw[n].src})` : '';
}
// What kind of pointer a press that is not a mouse switch said it was.
const pointerDesc = (e) => `${e.pointerType || 'no type'} pointer, button ${e.button}`;

let raceSteps = 0;
function stopRace() {
    if (raceTimer) note('racing stopped', { did: `after ${raceSteps} stop${raceSteps === 1 ? '' : 's'}` });
    clearTimeout(raceTimer); raceTimer = null; raceSteps = 0;
}
function race(dir, k = 1) {
    guarded('racing', () => move(dir));
    raceSteps++;
    raceTimer = setTimeout(() => race(dir, k + 1), raceWait(k, scan) * 1000);
}
// `src` says what pressed the switch: "key Space", "mouse left".
function rawDown(n, src) {
    lightTest(n, true);
    showLastPress(`${srcName(src)}: switch ${n}${on && n > count ? `, which is not used with ${count === 1 ? 'one switch' : `${count} switches`}` : ''}`);
    if (!on) { note('press', { src, n, did: 'ignored: switch access is off' }); return; }
    if (n > count) {   // a switch the user doesn't have does nothing
        note('press', { src, n, did: `ignored: ${count === 1 ? 'only one switch is' : `only ${count} switches are`} set` });
        return;
    }
    const s = sw[n];
    // The highlight is racing: this press stops it, whichever switch it is, and that is
    // all it does. The user pressed to make it stop, not to choose what it was passing.
    if (raceTimer) {
        const racer = [1, 2, 3].find((k) => sw[k].down && sw[k].raced);
        const racerSrc = racer ? sw[racer].src : '';
        const again = racer === n && racerSrc === src;
        if (racer) release(racer, again ? 'pressed again with no release in between' : 'another press stopped the race');
        stopRace();
        if (again) stopTrusting(src, n);
        else if (racer) sw[racer].stoppedSrc = racerSrc;
        lastAccept = performance.now();   // a bounce of this press must not act either
        note('press', { src, n, did: 'stopped the race' });
        draw();
        schedule();
        return;
    }
    // Stopped by another switch, and pressed again with its release still not here.
    if (s.stoppedSrc && s.stoppedSrc === src) { s.stoppedSrc = ''; stopTrusting(src, n); }
    if (s.down) {
        // One interface that sends a key AND a click for the same switch: the first one
        // is the press, the other is the same press arriving twice.
        if (s.src !== src) { note('press', { src, n, did: 'ignored: already down from ' + s.src }); return; }
        // The same switch pressed again with no release in between: the release never
        // reached the page. Let go of the old press, or the switch stays dead, and stop
        // waiting on releases from it (see noReleaseFrom).
        release(n, 'pressed again with no release in between');
        stopTrusting(src, n);
    }
    const tapOnly = noReleaseFrom.has(src);
    s.down = true; s.src = src; s.t = performance.now(); s.lastBeat = s.t; s.raced = false;
    // Inverse: hold switch 1 and the highlight moves; let go to choose.
    if (n === 1 && scan.method === 'inverse') {
        if (!scanner.held()) {
            clearInterval(inverseTimer); clearTimeout(autoTimer);
            inverseTimer = setInterval(() => guarded('inverse scan', () => move(1)), scan.speed * 1000);
        }
        note('press', { src, n, did: 'holding: the highlight moves' });
        return;
    }
    // Hold to move with releases not arriving: a tap cannot be told from a hold, so the
    // press chooses at once rather than doing nothing.
    if (n === 1 && scan.method === 'hold' && tapOnly) {
        s.down = false; s.src = '';
        note('press', { src, n, did: guarded('choosing', () => accept(1)) || '' });
        return;
    }
    // Hold to move: hold to move, let go to stop, tap to choose.
    if (n === 1 && scan.method === 'hold') {
        if (!scanner.held()) s.raceTimer = setTimeout(() => guarded('hold to move', () => {
            if (!s.down) return;
            s.raced = true;
            note('racing', { src, n });
            move(1);
            raceSteps = 1;
            raceTimer = setTimeout(() => race(1, 2), raceWait(1, scan) * 1000);
        }), scan.tapMs);
        note('press', { src, n, did: 'a tap chooses, a hold moves' });
        return;
    }
    // Step: holding a switch that moves races once the press is a hold.
    if (scan.method === 'step' && n !== 2 && !tapOnly) {
        s.raceTimer = setTimeout(() => {
            if (!s.down || scanner.held()) return;
            s.raced = true;
            note('racing', { src, n });
            race(n === 1 ? 1 : -1);
        }, scan.tapMs);
    }
    // A switch whose releases are not arriving acts when pressed: waiting for its release
    // would be waiting for ever.
    if (scan.actOn === 'press' || tapOnly) {
        if (scan.minMs > 0 && !tapOnly) {
            s.minTimer = setTimeout(() => { if (s.down) note('press held long enough', { src, n, did: guarded('choosing', () => accept(n)) || '' }); }, scan.minMs);
            note('press', { src, n, did: `waiting: presses shorter than ${scan.minMs} ms are ignored` });
        } else {
            note('press', { src, n, did: accept(n) });
        }
    } else {
        note('press', { src, n, did: 'acts when let go' });
    }
}
function rawUp(n, src) {
    lightTest(n, false);
    const s = sw[n];
    if (s.stoppedSrc === src) s.stoppedSrc = '';   // it was being held after all
    if (!s.down) { note('release', { src, n, did: 'no press to end' }); return; }
    // Only the press it belongs to: a key and a click from one interface are one press.
    if (src && s.src && s.src !== src) { note('release', { src, n, did: 'ignored: the press came from ' + s.src }); return; }
    s.down = false; s.src = '';
    clearTimeout(s.minTimer); clearTimeout(s.raceTimer); clearTimeout(s.beatTimer);
    if (s.raced) stopRace();
    const wasTapOnly = noReleaseFrom.has(src);
    trustAgain(src, n);
    if (!on) return;
    // The press already acted (see rawDown); its release only proves releases work again.
    if (wasTapOnly) { note('release', { src, n, did: '' }); return; }
    const held = performance.now() - s.t;
    if (n === 1 && scan.method === 'inverse') { clearInterval(inverseTimer); note('release', { src, n, did: accept(1) }); return; }
    if (n === 1 && scan.method === 'hold') {
        note('release', { src, n, did: s.raced ? 'stopped moving' : held >= scan.minMs ? accept(1) : 'ignored: too short' });
        return;
    }
    if (scan.actOn === 'release' && !s.raced) {
        note('release', { src, n, did: held >= scan.minMs ? accept(n) : 'ignored: too short' });
        return;
    }
    note('release', { src, n, did: s.raced ? 'stopped racing' : '' });
}
function accept(n) {
    const now = performance.now();
    if (now - lastAccept < scan.repeatMs) return 'ignored: too soon after the last press';   // a bounce
    lastAccept = now;
    if (scan.method === 'step') {
        if (n === 1) return move(1);
        if (n === 3) return move(-1);
        return choose();
    }
    return choose();
}

/*
 * LETTING GO OF A SWITCH WHOSE RELEASE NEVER ARRIVED. A switch that is down ignores
 * further presses until it comes up, so a release that is lost - the page lost focus
 * while it was held, the browser canceled the press, the key-up went elsewhere - used
 * to leave that switch dead, and a race it had started running, until the app was
 * restarted. This lets it go without counting as a press: nothing is chosen.
 */
function release(n, why) {
    const s = sw[n];
    if (!s.down) return;
    s.down = false; s.src = '';
    clearTimeout(s.minTimer); clearTimeout(s.raceTimer); clearTimeout(s.beatTimer);
    if (s.raced) stopRace();
    if (n === 1 && scan.method === 'inverse') clearInterval(inverseTimer);
    lightTest(n, false);
    note('let go', { n, did: why });
}
function releaseAll(why) { for (const n of [1, 2, 3]) release(n, why); }

// A held key repeats many times a second. When the repeats stop and no release follows,
// the key came up and its release went missing. Only armed once repeats have been seen:
// an interface that sends no repeats would otherwise be let go of during a long hold.
const BEAT_GAP_MS = 1500;
// A key-down not marked as a repeat, for a switch already down from the same key, is
// read as a repeat when it comes this soon after the press or the last repeat, and as
// a new press (its release lost) when it comes later. Long enough to cover a keyboard's
// wait before it starts repeating (about half a second), so a device that does not mark
// its repeats cannot turn one held press of the choose switch into two.
const REPEAT_WINDOW_MS = 700;
function beat(n) {
    const s = sw[n];
    s.lastBeat = performance.now();
    clearTimeout(s.beatTimer);
    s.beatTimer = setTimeout(() => release(n, 'the key stopped repeating and no release came'), BEAT_GAP_MS);
}

// The line on the Switch Access tab that lights up when a switch is pressed.
function lightTest(n, lit) {
    const el = $('switchTest' + n);
    if (el) el.classList.toggle('switch-test-lit', !!lit);
}
// The line under it that names what the last press SENT (Ken, November 22 2026: "report
// which key the switch is sending"), switch or not, so a switch interface sending an
// unexpected key can be seen and then set. On screen only: never stored or reported.
function showLastPress(text) {
    const el = $('switchLastPress');
    if (el) el.textContent = 'Last press: ' + text;
}

// ---------------------------------------------------------------- drawing

function ensureFrame(host) {
    if (!frameEl) {
        frameEl = document.createElement('div');
        frameEl.id = 'scanFrame';
        frameEl.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.className = 'scan-frame-label';
        frameEl.appendChild(label);
    }
    if (frameEl.parentNode !== host) host.appendChild(frameEl);
    return frameEl;
}
function clearMarks() {
    document.querySelectorAll('.scan-hl, .scan-held, .scan-in, .scan-chosen').forEach((e) => e.classList.remove('scan-hl', 'scan-held', 'scan-in'));
    if (frameEl) frameEl.hidden = true;
    for (const r of regionEls) r.hidden = true;
    pressAgain.hide();
}
// A REGION's highlight is a box drawn OVER it, not an outline on the region itself: the
// buttons inside a region cover its own outline, so the response options' highlight was
// mostly hidden behind the cards (Ken, November 13 2026). Paint only, like the "Leave"
// outline: nothing moves.
function drawRegion(target, i, strong) {
    let el = regionEls[i];
    if (!el) {
        el = document.createElement('div');
        el.className = 'scan-region';
        el.setAttribute('aria-hidden', 'true');
        regionEls[i] = el;
    }
    const host = target.closest('dialog[open]') || document.body;
    if (el.parentNode !== host) host.appendChild(el);
    const r = target.getBoundingClientRect();
    Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    el.classList.toggle('scan-region-strong', !!strong);
    el.hidden = false;
}
// `reveal`: scroll the highlighted button into view. Only when the highlight has gone
// somewhere new - never on a redraw caused by scrolling, or the highlight would pull
// back a panel the user, or a helper, is scrolling, and a scroll that the reveal itself
// causes could set off another redraw and another reveal.
let lastDrawnKey = null;
function draw(reveal = true) {
    clearMarks();
    if (!on || !scanner) { flush(); return; }
    const n = scanner.current();
    if (!n) { flush(); return; }
    const moved = n.key !== lastDrawnKey;
    lastDrawnKey = n.key;
    let ri = 0;
    for (const g of scanner.path()) if (g.el) { g.el.classList.add('scan-in'); drawRegion(g.el, ri++, false); }
    if (n.kind === 'group' && n.el) drawRegion(n.el, ri++, true);
    if (n.kind === 'leave') {
        const target = n.frame;
        if (target) {
            const f = ensureFrame(target.closest('dialog[open]') || document.body);
            const r = target.getBoundingClientRect();
            Object.assign(f.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
            f.firstChild.textContent = n.label;
            f.hidden = false;
        }
    } else if (n.el) {
        n.el.classList.add(scanner.held() ? 'scan-held' : 'scan-hl');
        if (scanner.held()) pressAgain.show(n.el);
        if (reveal || moved) {
            try { n.el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch { /* ignore */ }
        }
    }
    flush();
}
function markChosen(el) {
    if (!el || !el.classList) return;
    el.classList.remove('scan-chosen');
    void el.offsetWidth;
    el.classList.add('scan-chosen');
    setTimeout(() => el.classList.remove('scan-chosen'), 900);
}
// Our own class changes must not count as the screen changing.
function flush() { if (observer) observer.takeRecords(); }

// ---------------------------------------------------------------- keeping up with the screen

function queueUpdate() {
    if (updateQueued || !on) return;
    updateQueued = true;
    requestAnimationFrame(() => { updateQueued = false; guarded('reading the screen', update); });
}
function update() {
    if (!on || !scanner) return;
    const id = currentScreen();
    if (id !== screenId) {
        note('screen', { did: screenName(id) });
        screenId = id;
        stayPending = false;
        scanner.reset();
        if (pendingFocus) { scanner.afterAct({ focusKey: pendingFocus }); pendingFocus = null; }
        releaseHeldOptions();
        draw();
        schedule();
        return;
    }
    // The same screen, changed: keep the highlight where it is and the timer running.
    // Rescheduling here would freeze the scan while anything on screen keeps changing.
    scanner.refresh();
    if (pendingFocus) { scanner.afterAct({ focusKey: pendingFocus }); pendingFocus = null; schedule(); }
    releaseHeldOptions();
    draw(false);
}

// ---------------------------------------------------------------- new options

/**
 * New options while the user is scanning them (Proposal section 3.4): with "hold", the
 * newer set waits until the highlight leaves the options, so the cards do not change
 * under a press. Returns true when the caller should NOT show them yet; `render` is
 * called when they can be.
 */
export function holdOptions(render) {
    if (!on || scan.newOpts !== 'hold' || !scanner || currentScreen() !== 'conversation') return false;
    const inOptions = scanner.path().some((g) => g.key === 'options');
    if (!inOptions) return false;
    heldOptions = render;
    return true;
}
/** Drop a held set (the conversation moved on, so it is stale). */
export function dropHeldOptions() { heldOptions = null; }
function releaseHeldOptions() {
    if (!heldOptions || !scanner) return;
    if (scanner.path().some((g) => g.key === 'options')) return;
    const r = heldOptions;
    heldOptions = null;
    r();
}

/**
 * A new set of options is on screen. When the highlight is not inside a group, it
 * goes to the whole response options region for the reading time, and a press then
 * enters it; otherwise the reading time waits until the scan gets there.
 */
export function optionsArrived() {
    if (!on || !scanner) return;
    requestAnimationFrame(() => {
        if (currentScreen() !== 'conversation' || scan.pattern !== 'regions') return;
        if (pinnedKey) { readOnOptions = true; return; }
        scanner.refresh();
        if (!scanner.path().some((g) => g.key === 'options') && scanner.focus('options')) {
            readingNext = true; draw(); schedule(); return;
        }
        readOnOptions = true;
    });
}

// ---------------------------------------------------------------- input wiring

/*
 * SETTING UP SWITCHES WHILE SWITCH ACCESS IS OFF (Ken, November 22 2026: "I should be
 * able to set the number of switches and select which switch is 1/2/3 without first
 * choosing to turn switch support on"). While off, nothing is pressed or scanned: a
 * press only lights the test line and names what it sent, and only while the Switch
 * Access tab is on screen, so ordinary typing and clicking elsewhere are untouched and
 * nothing goes into the record of switch presses. "Set" still takes the next key, or
 * mouse button when mouse buttons are switches.
 */
let swallowMouseUntil = 0;
function switchTabShowing() {
    const panel = document.querySelector('.tab-panel[data-tab="switch"]');
    return !!(panel && panel.offsetParent);
}
function previewPress(code, down) {
    if (!code || !switchTabShowing()) return;
    const n = map[code] && (mouseOn || !isMouseCode(code)) ? map[code] : 0;
    if (n) lightTest(n, down);
    if (down) showLastPress(`${keyName(code)}: ${n ? `switch ${n}` : 'not one of your switches'}`);
}
function whileOff(e) {
    if (!fromMouse(e) || !mouseOn) return;
    const swallow = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    // The rest of a mouse press that set a switch (its release, the click that follows,
    // a right button's menu) must not also act on whatever is under the pointer.
    if (performance.now() < swallowMouseUntil) { swallow(); return; }
    if (e.type === 'pointerdown' && e.pointerType === 'mouse') {
        if (capture) { swallow(); swallowMouseUntil = performance.now() + 800; endCapture('Mouse' + e.button); return; }
        previewPress('Mouse' + e.button, true);
    }
    if (e.type === 'pointerup' && e.pointerType === 'mouse') previewPress('Mouse' + e.button, false);
}

/*
 * TWO MOUSE SWITCHES DOWN AT ONCE. A mouse is one pointer, so the browser sends
 * pointerdown for the FIRST button down and pointerup only when the LAST one comes up; a
 * button that goes down or up in between arrives as a pointermove naming it. Listening
 * for down and up alone, pressing Select a moment before Next was fully up lost the
 * Select press AND Next's release, so Next looked held and the highlight ran away
 * (reproduced December 24 2026 with a real mouse in Chrome, from Ken's iPad reports).
 */
const BUTTON_BIT = { 0: 1, 1: 4, 2: 2, 3: 8, 4: 16 };
function overlappingButton(e) {
    if (!on || synthetic || !mouseOn || capture || e.pointerType !== 'mouse' || e.button < 0) return;
    const n = mouseSwitch(e.button);
    if (!n) return;
    if (e.buttons & BUTTON_BIT[e.button]) rawDown(n, mouseSrc(e.button));
    else rawUp(n, mouseSrc(e.button));
}
// Every button is up, so any mouse switch still marked down has come up too.
function releaseOtherButtons(button) {
    for (const n of [1, 2, 3]) {
        if (sw[n].down && sw[n].src.startsWith('mouse') && sw[n].src !== mouseSrc(button)) rawUp(n, sw[n].src);
    }
}

let installed = false;
function install() {
    if (installed) return;
    installed = true;
    // While switch access is on, a mouse whose buttons are switches is a set of switches,
    // and - once the rule comes back (blockTouch) - touch does nothing.
    const block = (e) => {
        if (synthetic) return;
        followPress(e);
        if (!on) { whileOff(e); return; }
        const mouse = fromMouse(e);
        // So a report shows whether a finger's taps are arriving at all.
        // It names the kind of pointer and the button, and whether a mouse switch was down
        // at the time: on Ken's iPad (December 9 2026) a finger-type press came with every
        // mouse switch press and the mouse button's release never arrived, so a report
        // must show whether that release turns up labeled as something else.
        if (!mouse && !blockTouch && (e.type === 'pointerdown' || e.type === 'pointerup')) {
            const held = mouseSwitchDown();
            if (e.type === 'pointerdown') note('touch', { src: pointerDesc(e), did: held ? `left to the app, while ${held} was down` : 'left to the app' });
            else if (held) note('touch release', { src: pointerDesc(e), did: `left to the app, while ${held} was down` });
        }
        if (mouse && mouseOn) {
            // Every press is a switch press, never a click - even over the report link.
            guarded('a mouse switch', () => {
                if (e.type === 'pointerdown' && e.pointerType === 'mouse') {
                    if (capture) { lastSetMouse = e.button; endCapture('Mouse' + e.button); return; }
                    const n = mouseSwitch(e.button);
                    if (n) rawDown(n, mouseSrc(e.button));
                    else {
                        note('mouse', { src: mouseSrc(e.button), did: 'not a switch button' });
                        showLastPress(`${keyName('Mouse' + e.button)}: not one of your switches`);
                    }
                }
                if (e.type === 'pointerup' && e.pointerType === 'mouse') {
                    if (e.button === lastSetMouse) { lastSetMouse = -1; return; }
                    const n = mouseSwitch(e.button);
                    if (n) rawUp(n, mouseSrc(e.button));
                    if (e.buttons === 0) releaseOtherButtons(e.button);
                }
            });
        } else {
            // Touch, a pen, or a mouse whose buttons are not switches: direct select, which
            // works alongside the switches until the rule comes back, and even then on the
            // report link, the "Switches not working?" link and the cards they open.
            if (!blockTouch || escapesBlock(e.target)) return;
            if (e.type === 'pointerdown') {
                note(mouse ? 'mouse' : 'touch', { did: 'ignored: touch is off while switch access is on' });
                showTouchNote();
            }
        }
        e.preventDefault();
        e.stopImmediatePropagation();
    };
    for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'contextmenu']) {
        window.addEventListener(t, block, { capture: true, passive: false });
    }
    window.addEventListener('pointermove', (e) => guarded('a mouse switch', () => overlappingButton(e)), { capture: true, passive: true });
    // Touch events are only ever stopped while the rule is on. A listener that might stop
    // them makes every touch wait for the app before the page can scroll, so they are
    // only listened to that way then.
    for (const t of ['touchstart', 'touchend']) {
        window.addEventListener(t, block, { capture: true, passive: !blockTouch });
    }
    // A mouse press the browser canceled never sends its release.
    window.addEventListener('pointercancel', (e) => {
        if (on && e.pointerType !== 'mouse') {
            const held = mouseSwitchDown();
            if (held) note('touch canceled', { src: pointerDesc(e), did: `while ${held} was down` });
        }
        if (e.pointerType === 'mouse') mouseHeld = false;
        if (!on || e.pointerType !== 'mouse') return;
        for (const n of [1, 2, 3]) if (sw[n].down && sw[n].src.startsWith('mouse')) release(n, 'the browser canceled the press');
    }, true);
    // A switch held while the app loses focus or is hidden never sends its release here.
    window.addEventListener('blur', (e) => { if (on && e.target === window) releaseAll('the app lost focus'); });
    document.addEventListener('visibilitychange', () => { if (on && document.hidden) releaseAll('the app was hidden'); });
    window.addEventListener('keydown', (e) => {
        // Setting a switch belongs to the Settings panel: closed, the wait is over.
        if (capture && !document.getElementById('settingsDialog')?.open) endCapture(null);
        if (capture) {
            e.preventDefault(); e.stopImmediatePropagation();
            if (e.repeat || !e.code) return;
            if (e.code !== 'Escape') { lastSetCode = e.code; endCapture(e.code); }
            else endCapture(null);
            return;
        }
        if (!on) { if (!e.repeat) previewPress(e.code, true); return; }
        const n = isMouseCode(e.code) ? 0 : map[e.code];
        if (!n) {
            if (!e.repeat) {
                note('other key', { src: e.code ? describeOtherKey(e.code) : `a key with no code (${(e.key || '').length > 1 ? e.key : 'a character'})`, did: 'not a switch key' });
                showLastPress(`${e.code ? keyName(e.code) : 'a key with no name'}: not one of your switches`);
            }
            return;
        }
        e.preventDefault(); e.stopImmediatePropagation();
        const src = 'key ' + e.code;
        const s = sw[n];
        // A held key's repeats keep it down. A "repeat" not marked as one but arriving
        // soon after the last is one too (REPEAT_WINDOW_MS).
        if (s.down && s.src === src && (e.repeat || performance.now() - s.lastBeat < REPEAT_WINDOW_MS)) {
            beat(n);
            note('repeat', { src, n });
            return;
        }
        if (e.repeat) return;   // the repeat of a press that began before this page saw it
        guarded('a switch press', () => rawDown(n, src));
    }, true);
    window.addEventListener('keyup', (e) => {
        if (e.code && e.code === lastSetCode) { lastSetCode = ''; e.preventDefault(); e.stopImmediatePropagation(); return; }
        if (!on) { previewPress(e.code, false); return; }
        const n = isMouseCode(e.code) ? 0 : map[e.code];
        if (!n) return;
        e.preventDefault(); e.stopImmediatePropagation();
        guarded('a switch release', () => rawUp(n, 'key ' + e.code));
    }, true);
    observer = new MutationObserver(() => queueUpdate());
    observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true,
        attributeFilter: ['class', 'hidden', 'disabled', 'open', 'inert', 'aria-disabled'] });
    window.addEventListener('resize', () => queueUpdate());
    // The region and "Leave" outlines are placed by screen position, so a scroll (a
    // long Settings tab) must move them with what they outline.
    let scrollQueued = false;
    window.addEventListener('scroll', () => {
        if (!on || scrollQueued) return;
        scrollQueued = true;
        requestAnimationFrame(() => { scrollQueued = false; guarded('redrawing after a scroll', () => draw(false)); });
    }, true);
}

/**
 * Put the highlight on one stop (a key from keyFor, such as '#listenBtn'), e.g. the
 * Listen button after a goodbye, so listening can be turned off (Ken, November 13 2026).
 */
// ⚠ DONE A FRAME LATER, and the arrival below stands aside meanwhile: re-offering the
// goodbyes reports "new options", whose own frame would otherwise pull the highlight
// back to them.
let pinnedKey = null;
export function focusStop(key) {
    if (!on || !scanner) return;
    pinnedKey = key;
    requestAnimationFrame(() => {
        const k = pinnedKey;
        pinnedKey = null;
        if (!k || !on || !scanner || currentScreen() !== 'conversation') return;
        readingNext = false;
        stayPending = false;
        scanner.afterAct({ focusKey: k });
        draw();
        schedule();
    });
}

/** Read the settings from storage and turn scanning on or off to match. */
export function configure() {
    count = storage.loadSwitchCount();
    scan = storage.loadSwitchScan(count);
    map = keyMap(storage.loadSwitchKeys());
    mouseOn = storage.loadMouseSwitches();
    const wasOn = on;
    on = count > 0;
    note('settings', { did: on ? `${count} switch${count === 1 ? '' : 'es'}, ${scan.method}${mouseOn ? '' : ', mouse buttons not switches'}` : 'switch access off' });
    document.body.classList.toggle('switch-access-on', on);
    clearTimeout(autoTimer); autoTimer = null;
    readingNext = false; readOnOptions = false;
    clearInterval(inverseTimer); stopRace();
    for (const s of Object.values(sw)) {
        s.down = false; s.src = ''; s.stoppedSrc = '';
        clearTimeout(s.minTimer); clearTimeout(s.raceTimer); clearTimeout(s.beatTimer);
    }
    if (!on) { heldOptions = null; closeList(); clearMarks(); return; }
    install();
    if (!scanner) scanner = createScanner({ build: buildRoot, cfg: () => scan, now: () => performance.now() });
    if (!wasOn) { screenId = currentScreen(); scanner.reset(); }
    else scanner.refresh();
    draw();
    schedule();
}

export function init() { configure(); }
/** Listen for presses on the Switch Access tab even while switch access is off. */
export function listenForSetup() { install(); }
export function isOn() { return on; }
export function switchCount() { return count; }

/*
 * SETTING A SWITCH BY PRESSING IT. Wait for the next key, or mouse button when mouse
 * buttons are switches, and hand it to `done(code)`: a key code, 'MouseN', or null when
 * Escape is pressed or nothing arrives within CAPTURE_MS (a touch user has no Escape).
 */
const CAPTURE_MS = 15000;
export function captureKey(done) {
    install();
    if (capture) clearTimeout(capture.timer);
    capture = { done, timer: setTimeout(() => endCapture(null), CAPTURE_MS) };
}
function endCapture(code) {
    const c = capture;
    if (!c) return;
    capture = null;
    clearTimeout(c.timer);
    if (code) showLastPress(`${keyName(code)}: set`);
    try { c.done(code); } catch (err) { note('failure', { did: 'setting a switch: ' + ((err && err.message) || err) }); }
}
export function isCapturing() { return !!capture; }
export function keyLabel(code) { return keyName(code); }

/** Show which keys (and mouse buttons, when they are switches) each switch answers to. */
export function keysFor(n) {
    // Keys first, then mouse buttons, so a key you set reads first.
    return Object.keys(map).filter((c) => map[c] === n && (mouseOn || !isMouseCode(c)))
        .sort((a, b) => isMouseCode(a) - isMouseCode(b)).map(keyName);
}

/*
 * The "SWITCH PRESSES" part of a problem report: how switch access is set, where the
 * highlight is, and the record of presses (see note()) for this session and the one
 * before it. Empty when switch access is off and nothing was recorded, so a direct
 * select user's report is unchanged.
 */
export function describeForReport() {
    try {
        if (!on && !trace.length && !previousTrace) return '';
        const lines = [];
        if (on) {
            lines.push(`Switch access: on, ${count} switch${count === 1 ? '' : 'es'}, ${scan.method === 'auto' ? 'automatic' : scan.method} scanning, acts on ${scan.actOn}`);
            for (const n of [1, 2, 3].filter((k) => k <= count)) lines.push(`  switch ${n}: ${keysFor(n).join(', ') || '(no keys)'}`);
            lines.push(`  mouse buttons are switches: ${mouseOn ? 'yes' : 'no'}`);
            lines.push(`  ignore presses shorter than ${scan.minMs} ms; ignore repeats within ${scan.repeatMs} ms`);
            const cur = scanner ? scanner.current() : null;
            lines.push(`Screen: ${screenName(currentScreen())}; highlight on: ${cur ? cur.key : '(nothing)'}${scanner && scanner.held() ? ' (waiting for a second press)' : ''}`);
            const down = [1, 2, 3].filter((n) => sw[n].down).map((n) => `switch ${n} (${sw[n].src}, ${((performance.now() - sw[n].t) / 1000).toFixed(1)} s)`);
            lines.push(`Held down now: ${down.join('; ') || 'none'}${raceTimer ? ', racing' : ''}`);
            if (noReleaseFrom.size) lines.push(`Releases not arriving from: ${[...noReleaseFrom].join(', ')} (its presses act at once and never race)`);
        } else {
            lines.push('Switch access: off');
        }
        lines.push('', `This session (opened ${sessionStart.slice(11, 19)} UTC):`);
        lines.push(...formatTrace(trace));
        if (previousTrace) {
            lines.push('', `The session before (opened ${String(previousTrace.at).slice(0, 19).replace('T', ' ')} UTC):`);
            lines.push(...formatTrace(previousTrace.entries));
        }
        return lines.join('\n');
    } catch (err) {
        return `(could not describe switch access: ${(err && err.message) || err})`;
    }
}
function formatTrace(entries) {
    if (!entries || !entries.length) return ['  (no switch presses)'];
    const clock = (ms) => {
        const s = Math.max(0, ms) / 1000;
        return `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;
    };
    return entries.map((e) => {
        const times = e.times > 1 ? ` (x${e.times} to ${clock(e.until)})` : '';
        return `  ${clock(e.t)}  ${e.what}${e.src ? '  ' + e.src : ''}${e.n ? '  switch ' + e.n : ''}${e.did ? '  -> ' + e.did : ''}${times}`;
    });
}

/*
 * THE FIRST-LAUNCH QUESTION (Switch Access Design section 2.7). On the very first
 * launch the start screen asks once: direct select, one switch, two or three. A direct
 * select user taps "Direct select" (not "Touch": eye gaze is direct select too, Ken,
 * November 13 2026). For a switch user the choices are highlighted in turn and switch 1, on one
 * of the starting keys, picks the highlighted one. Switch access is not on yet, so
 * touch works here; the keys are listened to directly.
 */
export function runChooser(buttons, onPick) {
    let i = 0;
    let timer = null;
    const paint = () => buttons.forEach((b, k) => b.classList.toggle('scan-hl', k === i));
    const tick = () => { i = (i + 1) % buttons.length; paint(); timer = setTimeout(tick, STARTING_VALUES[1].speed * 1000); };
    const keyHandler = (e) => {
        if (!['Space', 'Digit1', 'Numpad1', 'Enter', 'NumpadEnter'].includes(e.code)) return;
        e.preventDefault(); e.stopImmediatePropagation();
        if (e.repeat) return;
        finish(buttons[i].dataset.count);
    };
    const finish = (n) => {
        clearTimeout(timer);
        window.removeEventListener('keydown', keyHandler, true);
        buttons.forEach((b) => b.classList.remove('scan-hl'));
        onPick(Number(n) || 0);
    };
    buttons.forEach((b) => b.addEventListener('click', () => finish(b.dataset.count), { once: true }));
    window.addEventListener('keydown', keyHandler, true);
    paint();
    timer = setTimeout(tick, STARTING_VALUES[1].speed * 1000);
}
