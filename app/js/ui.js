import { setIconButton } from './icons.js';
import { choiceCells } from './express-items.js';
import { panelRoles, setRowColumns } from './keyboard-layouts.js';
import * as chime from './chime.js';
import { focusMark, focusReturn } from './focus-keep.js';

const responseOptions = document.getElementById('responseOptions');
// Screen readers are told THAT the suggestions changed, not read every card again at
// each pause (CR-105). The cards stay buttons whose names are the full wording.
const paletteStatus = document.getElementById('paletteStatus');
function announcePalette(msg) {
    if (!paletteStatus) return;
    paletteStatus.textContent = '';
    if (msg) setTimeout(() => { paletteStatus.textContent = msg; }, 50);
}
const statusBar = document.getElementById('statusBar');
const listenBtn = document.getElementById('listenBtn');
const transcriptBox = document.getElementById('transcript');     // fixed-height scroller
const transcriptLog = document.getElementById('transcriptLog');  // committed turns
const liveTurn = document.getElementById('liveTurn');            // in-progress partner turn
const coachLine = document.getElementById('coachLine');          // controls-tour instruction
const modeChip = document.getElementById('modeChip');
const nowPlaying = document.getElementById('nowPlaying');
const nowPlayingText = document.getElementById('nowPlayingText');

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
}

// --- Conversation transcript (scrolling, FIXED height — the layout never grows,
// for the static keyguard). Committed turns are rendered from history (partner
// vs user styled differently); the in-progress partner turn is a separate live
// entry; the now-playing placeholder is a transient entry. All scroll INSIDE the box. ---

// Keep the newest content in view. Scrolls TWICE: once now, and once on the next
// frame (Ken, July 2026 — the partner's in-progress line was often left hidden
// behind the command bar while they spoke). Anything that restyles the live turn
// AFTER we scroll can rewrap it taller — `state-uncleaned` adds italics, which
// changes text metrics — and the box was then one line short of the bottom. A
// synchronous scroll can't see a reflow that hasn't happened yet, so we follow up
// once the frame has settled. Cheap, and idempotent when nothing moved.
let pendingScroll = 0;
function scrollLogToBottom() {
    if (!transcriptBox) return;
    transcriptBox.scrollTop = transcriptBox.scrollHeight;
    if (pendingScroll) return;              // one follow-up per frame is enough
    pendingScroll = requestAnimationFrame(() => {
        pendingScroll = 0;
        if (transcriptBox) transcriptBox.scrollTop = transcriptBox.scrollHeight;
    });
}

// Render the committed conversation (array of {role:'partner'|'user', text}).
//
// ⚠ IT UPDATES IN PLACE RATHER THAN REDRAWING (CR-103). The log is a live region for
// screen readers, and a redraw made every line new again, so the whole conversation
// was re-read at each turn - and several times a second while the partner was talking.
// Now only a new line is ADDED (and announced); a line whose words changed has its
// existing text edited, which is not announced; lines are removed only when the
// conversation got shorter (a new one began).
export function renderConversation(history) {
    if (!transcriptLog) return;
    const turns = history || [];
    // Conversation Review draws its own lines here; anything not drawn by this
    // function means start again from empty.
    if (transcriptLog.querySelectorAll(':scope > [data-conv]').length !== transcriptLog.children.length) {
        transcriptLog.innerHTML = '';
    }
    while (transcriptLog.children.length > turns.length) transcriptLog.lastElementChild.remove();
    turns.forEach((t, i) => {
        const cls = `turn turn-${t.role === 'partner' ? 'partner' : 'user'}`;
        const text = String(t.text == null ? '' : t.text);
        let div = transcriptLog.children[i];
        if (!div) {
            div = document.createElement('div');
            div.dataset.conv = '1';
            div.className = cls;
            div.textContent = text;
            transcriptLog.appendChild(div);
            return;
        }
        if (div.className !== cls) div.className = cls;
        const node = div.firstChild;
        if (node && node.nodeType === 3 && !node.nextSibling) {
            if (node.data !== text) node.data = text;
        } else if (div.textContent !== text) {
            div.textContent = text;
        }
    });
    scrollLogToBottom();
}

// The in-progress partner turn (live STT, provisional) — shown below the
// committed turns. Empty text hides it.
export function setLiveTranscript(text) {
    if (!liveTurn) return;
    if (text) { liveTurn.textContent = text; liveTurn.hidden = false; }
    else { liveTurn.textContent = ''; liveTurn.hidden = true; }
    scrollLogToBottom();
}

/**
 * The controls tour's current instruction. Empty text hides it.
 *
 * Kept OUT of the conversation history on purpose — the tour is the app talking
 * about itself, which neither party said. Putting it in history would write it to
 * the saved conversation file and, in any scenario that reaches the AI, hand it to
 * the model as though the partner had spoken it.
 */
export function setCoachLine(text) {
    if (!coachLine) return;
    if (text) { coachLine.textContent = text; coachLine.hidden = false; }
    else { coachLine.textContent = ''; coachLine.hidden = true; }
    scrollLogToBottom();
}

// --- Region A: mode chip + three-state transcript display (UI-Design.docx
// §3.1, §6). The chip names the engine's inferred mode; the transcript panel's
// state (UNCONFIRMED → GENERATING → OPTIONS READY) is informational — it no
// longer GATES generation (generation fires on the silence period, Ken's
// decision), so the states reassure rather than block. ---

// Friendly, user-facing mode labels (the engine's enum is internal). The
// dominant slot color of each mode drives the chip color (token table §10).
const MODE_CHIP = {
    STANDBY:             { label: 'Standby',             cls: 'chip-standby' },
    LISTENING:           { label: 'Listening',           cls: 'chip-listening' },
    RESPONDING:          { label: 'Choose a response',   cls: 'chip-responding' },
    REPAIR_OF_SELF:      { label: 'They need that again', cls: 'chip-repair' },
    INITIATING:          { label: 'Start the conversation', cls: 'chip-initiating' },
    PRE_CLOSING_CLOSING: { label: 'Wrapping up',         cls: 'chip-closing' },
};

function renderModeChip() {
    if (!modeChip || !lastSnap) return;
    const s = lastSnap;
    // STANDBY relabel when genuinely at rest (mirrors the diagnostic Mode cell):
    // the engine's resting mode is LISTENING, but with the mic off and nothing
    // owed it reads wrong — show Standby instead.
    const atRest = !capturing
        && s.mode === 'LISTENING'
        && (s.floor || 'open') === 'open'
        && (!s.sequenceStack || s.sequenceStack.length === 0)
        && (!s.palette || s.palette.length === 0);
    const key = atRest ? 'STANDBY' : s.mode;
    const meta = MODE_CHIP[key] || MODE_CHIP.LISTENING;
    modeChip.textContent = meta.label;
    modeChip.className = `mode-chip ${meta.cls}`;
}

// Three-state cue (UNCONFIRMED → GENERATING → READY) applied subtly to the live
// partner turn (a colored left accent) — informational, doesn't gate anything.
export function setTranscriptState(state) {
    if (!liveTurn) return;
    liveTurn.classList.remove('state-unconfirmed', 'state-generating', 'state-ready', 'state-uncleaned');
    if (state && state !== 'idle') liveTurn.classList.add(`state-${state}`);
    // These classes change how the live line renders (state-uncleaned italicises
    // it), which can rewrap it taller — so re-assert the bottom rather than leaving
    // the partner's in-progress words pushed below the fold.
    scrollLogToBottom();
}

// Faint-red wash on the whole transcript box, signalling that the app hit an
// error during this conversation (any error routed through storage.logError —
// a thrown API/parse failure OR a silent no-usable-responses path). It is a
// non-verbal heads-up to the user/partner ("expect a hiccup; pass it to
// support") — no worded message on screen; the details go to the error log.
// STICKY until the next working cycle: cleared the moment a real response
// palette renders (see showResponses) or the conversation resets.
export function setTranscriptError(on) {
    if (!transcriptBox) return;
    transcriptBox.classList.toggle('has-error', !!on);
}

// The currently-playing automatic utterance (placeholder) or spoken response, shown
// as text so the system never speaks on the user's behalf invisibly (§7).
export function setNowPlaying(text) {
    if (!nowPlaying || !nowPlayingText) return;
    if (text) {
        nowPlayingText.textContent = text;
        nowPlaying.hidden = false;
    } else {
        nowPlayingText.textContent = '';
        nowPlaying.hidden = true;
    }
    // This line sits BELOW the live partner turn in the same scroll box, so showing
    // it adds height at the bottom and would push the partner's in-progress words
    // out of view if we didn't follow.
    scrollLogToBottom();
}

// --- Region B: the response palette (UI-Design.docx §4).
// Each card carries: slot color (a tinted fill and a hued left border), the
// glanceable hint (primary reading target) and the full utterance.
//
// CODED BY POSITION AND COLOR — the category is NOT written on the card, and the
// badge that used to name it is gone (Ken, September 8 2026: "The badges are
// unnecessary and should be eliminated"). It had stopped being visible long
// before that, surviving only in the accessible name, so the visible coding had
// been position + color for some time and the "triple coding" description had
// drifted from the app. What the old rule existed to guarantee is unchanged and
// still holds: MEANING NEVER RESTS ON COLOR ALONE, because the four categories
// sit in fixed positions a user learns. The color-blind scheme additionally codes
// the category by the left bar's STYLE, which is what carries it where color
// cannot (see tests/color-blind.test.mjs).
//
// ⚠ IF THE APP IS EVER EXTENDED TO NON-SPEAKING BLIND USERS, this is the decision
// to reopen: with position and color both unavailable, the category would need
// naming again in the accessible name. Ken judged that unlikely and the badge not
// worth carrying for it in the meantime.

// slot enum → { css class }. Covers the four RESPONDING slots plus the
// repair-of-self ops and the opener/closer palettes the engine also emits, so
// every response the engine can produce renders.
const SLOT_META = {
    PREFERRED:       { cls: 'slot-preferred' },
    DISPREFERRED:    { cls: 'slot-dispreferred' },
    INITIATIVE:      { cls: 'slot-initiative' },
    REPAIR:          { cls: 'slot-repair' },
    REPAIR_RESPEAK:  { cls: 'slot-repair' },
    REPAIR_REPHRASE: { cls: 'slot-repair' },
    REPAIR_EXPAND:   { cls: 'slot-repair' },
    REPAIR_RETRY:    { cls: 'slot-repair' },
    OPENER:          { cls: 'slot-initiative' },
    // Wind-down and closing never appear together, so they share the slate
    // "persistent" hue (the wrapping-up family); position + timing distinguish them.
    WIND_DOWN:       { cls: 'slot-persistent' },
    CLOSING:         { cls: 'slot-persistent' },
    // Declining the partner's closing is an INITIATIVE move — the user is seizing
    // the floor rather than winding up — so it takes the initiative blue and reads
    // apart from the slate goodbyes it sits beside.
    CLOSING_DECLINE: { cls: 'slot-initiative' },
    // Lead statements from Reframe-to-steer (the user holds the floor and wants to
    // take the conversation somewhere) — initiative-colored, one per cell.
    STATEMENT:       { cls: 'slot-initiative' },
    // Closed-set turns: one card per alternative the partner offered, plus an
    // escape hatch. The choices are all straightforward answers, so they take the
    // preferred hue; the "none of these / in between" card takes the dispreferred
    // amber, which is what it is. Being outside CATEGORY_SLOTS, they lay out one
    // per cell like the openers rather than grouping into the four categories.
    CHOICE:          { cls: 'slot-preferred' },
    // The free-cell fillers keep the hue of the structural move they stand in for,
    // so the colors mean the same thing on a closed-set turn as on any other.
    CHOICE_OTHER:    { cls: 'slot-dispreferred' },
    CHOICE_ASK:      { cls: 'slot-initiative' },
    CHOICE_REPAIR:   { cls: 'slot-repair' },
    // Question sessions: the short answer is a plain answer (preferred green); the
    // three that go deeper take the initiative blue, since each takes the answer
    // somewhere further. One per cell, like the choices.
    ANSWER_SHORT:    { cls: 'slot-preferred' },
    ANSWER:          { cls: 'slot-initiative' },
};

// The response footprint is a fixed RESERVED grid of 4 CELLS (Rule 1) — 2×2 with
// a side dock, 1×4 with a bottom dock. Each cell is one category; it holds 1 or 2
// stacked option buttons (the "responses per category" setting). Empty cells are
// real estate held open even at rest (the "In my own words" box overlays here).
const RESERVED_SLOTS = 4;
const SLOT_ORDER = ['slot-preferred', 'slot-dispreferred', 'slot-initiative', 'slot-repair'];
const CATEGORY_SLOTS = ['PREFERRED', 'DISPREFERRED', 'INITIATIVE', 'REPAIR'];

// How many option cards each of the four fixed cells holds (the "responses per
// category" setting): 1 or 2. In 2-mode the four cells are split (8 slots total),
// so the reserved/empty footprint must ALSO show split cells — otherwise the app
// launches (and rests between turns) showing 4 slots but fills 8 (Ken). app.js
// keeps this in sync via setCardsPerCategory.
let cardsPerCategory = 1;
export function setCardsPerCategory(n) { cardsPerCategory = Number(n) === 2 ? 2 : 1; }

// Which of the two forms of a suggestion the cards show (Settings -> Conversation).
// Applied as a class on the palette container so the CHOICE IS PURE CSS: every card
// is built the same way and carries both forms, so changing the setting mid-turn
// re-styles the cards already on screen instead of needing a fresh generation.
// Only what is VISIBLE changes -- the accessible name always carries the full
// wording, because that is what will actually be spoken.
const CARD_TEXT_CLASSES = {
    'full':           'cards-full',
    'condensed':      'cards-condensed',
    'both-full':      'cards-both-full',
    'both-condensed': 'cards-both-condensed',
};
export function setCardTextMode(mode) {
    const cls = CARD_TEXT_CLASSES[mode] || CARD_TEXT_CLASSES['both-full'];
    Object.values(CARD_TEXT_CLASSES).forEach(c => responseOptions.classList.toggle(c, c === cls));
    // Re-fit for the new mode (CR-091): the trimming is written as inline styles, which
    // would otherwise keep the old mode's wording showing or leave new wording untrimmed.
    fitCardsAndCommands();
}

// A card shows ONLY the RESPONSE TEXT, large and easy to read (Ken): the slot
// color + fixed position carry the category, so the category pill is gone, and
// every card is spoken instantly, so the latency dot is gone too. `half` shrinks
// the text for a 2-up (stacked) category cell.
function buildResponseCard(response, index, onSelect, half) {
    const meta = SLOT_META[response.slot] || { cls: 'slot-persistent' };
    const roundtrip = response.latency === 'roundtrip';
    // Round-trip responses (rephrase/expand) have no text yet → show their hint label.
    const text = (response.text && response.text.trim()) ? response.text : (response.hint || '');

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `response-card ${meta.cls}${half ? ' response-card-half' : ''}`;
    // Which entry of the palette this card is. The DOM order follows the four category
    // cells, not the palette, so anything that needs to find "card 2" asks this
    // (Conversation Review marks the card spoken and the card wanted).
    card.dataset.index = String(index);
    // The accessible name is the FULL wording, whatever the card-text setting has
    // on screen, because the full wording is what will actually be spoken.
    //
    // The category is deliberately NOT named here any more (Ken, September 8 2026).
    // ⚠ BUT "my best guess" IS KEPT, and it is not a badge: it warns that these
    // words are the app's inference rather than the user's own. The hint span
    // carrying it is aria-hidden as a duplicate for a sighted reader, so this is
    // the only channel that has it.
    card.setAttribute('aria-label', response.guessed ? `My best guess: ${text}` : text);
    // The model returns a short glanceable label ("hint") alongside the full wording.
    // BOTH are always put in the card and the setting decides which are visible
    // (see setCardTextMode) -- so the user's choice costs no round trip and cannot
    // leave a card showing something the model was never asked for.
    //
    // `has-hint` is the load-bearing part: it marks the cards that HAVE two distinct
    // forms, and it is the only thing the "short label only" rule may hide the full
    // wording on. A suggestion whose label is its own wording -- an opener, a
    // wind-down, a goodbye, a repair card with no text yet -- carries no hint span,
    // so it keeps showing its words in every mode. A blank card is a response the
    // user cannot make, which is a worse failure than a card that is too wordy.
    //
    // The hint is hidden from screen readers throughout: the card's accessible name
    // already carries the full wording, so reading the label too is duplication.
    const hint = (response.hint || '').trim();
    const showHint = hint && hint.toLowerCase() !== text.trim().toLowerCase();
    if (showHint) card.classList.add('has-hint');
    card.innerHTML = `<span class="response-text">${escapeHtml(text)}</span>`
        + (showHint ? `<span class="response-hint" aria-hidden="true">${escapeHtml(hint)}</span>` : '');
    card.addEventListener('click', () => {
        if (roundtrip) card.classList.add('working');
        onSelect(response, index);
    });
    return card;
}

// `split` (2-per-category mode) renders the cell as two stacked empty slots so an
// empty/reserved cell matches the height and slot count of a filled 8-card cell.
function buildEmptyCell(slotCls, split = false) {
    const cell = document.createElement('div');
    cell.className = `response-cell ${slotCls}${split ? ' response-cell-split' : ''}`;
    const n = split ? 2 : 1;
    for (let i = 0; i < n; i++) {
        const empty = document.createElement('div');
        empty.className = `response-card response-card-empty ${slotCls}${split ? ' response-card-half' : ''}`;
        empty.setAttribute('aria-hidden', 'true');
        cell.appendChild(empty);
    }
    return cell;
}

// A round trip is in flight, so the cards on screen may be replaced at any moment
// (Ken, August 20 2026). Before this the swap happened with no warning at all: the
// partner carried on talking, a fresh request went out, and the options changed
// under a user who was halfway through reading them. Every round trip shows it —
// the automatic refresh AND the ones the user asks for (New N, Reframe, a choice
// chip) — because the fact the user needs is the same either way.
//
// LOOK-ONLY, and that is the constraint that shapes it: nothing moves (Rule 1 —
// a keyguard's holes must still line up) and every card stays selectable, because
// selecting one is exactly how the user aborts the refresh.
//
// Deliberately NOT cleared here by a matching setPaletteBusy(false) at each call
// site. It is cleared by whatever renders next — showResponses, clearResponseOptions
// or showResponseError below — which every completion, failure and abort path
// already goes through. A superseded request that returns and bails out leaves it
// ON, which is right: a newer request is still running.
export function setPaletteBusy(on) {
    responseOptions.classList.toggle('palette-refreshing', !!on);
    responseOptions.setAttribute('aria-busy', on ? 'true' : 'false');
}

export function showResponses(palette, onSelect) {
    const focusWas = focusMark(responseOptions);
    // A real palette rendering means a working cycle completed — clear any
    // sticky error wash on the transcript (sticky-until-next-success).
    setTranscriptError(false);
    // 'has-error' must go too: showResponseError sets it, it switches the grid to a
    // single flex row, and "Try again" lands here — so leaving it on laid the four
    // cards out side by side instead of 2x2 on a side dock.
    responseOptions.classList.remove('is-empty', 'palette-refreshing', 'has-error');
    responseOptions.innerHTML = '';
    // Brief crossfade of contents on each render (geometry never moves, §5).
    responseOptions.classList.remove('palette-enter');
    void responseOptions.offsetWidth; // restart the animation
    responseOptions.classList.add('palette-enter');

    if (!palette || palette.length === 0) { clearResponseOptions(); return; }

    // RESPONDING palettes group into the 4 fixed category cells (each may hold
    // 1–2 stacked options); other palettes (openers / closers / repair-of-self)
    // place one response per cell.
    const isResponding = palette.some((m) => CATEGORY_SLOTS.includes(m.slot));
    let cells;
    if (isResponding) {
        cells = CATEGORY_SLOTS.map((slot, i) => ({
            responses: palette.filter((m) => m.slot === slot),
            slotCls: SLOT_ORDER[i],
        }));
    } else {
        // Openers / closers / repair-of-self distribute across the fixed 4-cell
        // footprint. A palette of four or fewer (repair-of-self = 4, a short
        // opener list) always shows one per cell. When it exceeds four (openers /
        // closers can be up to eight) the user's "responses per category" setting
        // decides: 1-card mode caps to four (one per cell); 8-card mode stacks TWO
        // per cell (up to eight) — matching the responding footprint so a single
        // keyguard lines up either way (Ken). A partner's reply to a wind-down
        // comes back as the FULL closer list, so without the cap it showed eight
        // closers even in 1-card mode.
        const perCell = (palette.length > RESERVED_SLOTS && cardsPerCategory === 2) ? 2 : 1;
        const capped = palette.slice(0, RESERVED_SLOTS * perCell);
        cells = [];
        for (let i = 0; i < capped.length; i += perCell) {
            const group = capped.slice(i, i + perCell);
            cells.push({ responses: group, slotCls: (SLOT_META[group[0].slot] || {}).cls || 'slot-persistent' });
        }
        // Never exceed the four fixed cells (the caller caps too, but be safe).
        if (cells.length > RESERVED_SLOTS) cells.length = RESERVED_SLOTS;
    }

    const count = Math.max(RESERVED_SLOTS, cells.length);
    for (let i = 0; i < count; i++) {
        const cell = cells[i];
        if (!cell || !cell.responses.length) {
            responseOptions.appendChild(buildEmptyCell(cell ? cell.slotCls : (SLOT_ORDER[i] || 'slot-persistent'), cardsPerCategory === 2));
            continue;
        }
        const el = document.createElement('div');
        el.className = `response-cell ${cell.slotCls}${cell.responses.length > 1 ? ' response-cell-split' : ''}`;
        const half = cell.responses.length > 1;
        cell.responses.forEach((response) => el.appendChild(buildResponseCard(response, palette.indexOf(response), onSelect, half)));
        responseOptions.appendChild(el);
    }
    fitCardsAndCommands();
    focusReturn(responseOptions, focusWas, document.getElementById('regenerateBtn'));
    responseOptions.setAttribute('aria-busy', 'false');
    announcePalette('New suggestions');
}

export function clearResponseOptions() {
    // Keep the reserved footprint: 4 empty slot-colored cells (not a placeholder
    // line), so the region's size is held even with no options / no conversation.
    const focusWas = focusMark(responseOptions);
    responseOptions.classList.remove('is-empty', 'palette-enter', 'has-error', 'palette-refreshing');
    responseOptions.setAttribute('aria-busy', 'false');
    responseOptions.innerHTML = '';
    const split = cardsPerCategory === 2;
    for (let i = 0; i < RESERVED_SLOTS; i++) responseOptions.appendChild(buildEmptyCell(SLOT_ORDER[i], split));
    // The empty cells are not buttons, so focus goes to "New N" rather than the top.
    if (focusWas) { const r = document.getElementById('regenerateBtn'); if (r) try { r.focus({ preventScroll: true }); } catch { /* gone */ } }
}

// Show a VISIBLE error in the response region (Ken, July 2026): when a generation
// call fails the region would otherwise just sit empty (the status bar is hidden),
// which reads as "no response options for no reason". This surfaces the reason and
// a Try again action right where the options would have been.
export function showResponseError(message, onRetry) {
    responseOptions.setAttribute('aria-busy', 'false');
    responseOptions.classList.remove('is-empty', 'palette-enter', 'palette-refreshing');
    responseOptions.classList.add('has-error');
    responseOptions.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'response-error';
    const msg = document.createElement('p');
    msg.className = 'response-error-msg';
    msg.textContent = message;
    box.appendChild(msg);
    if (onRetry) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'response-error-retry';
        btn.textContent = 'Try again';
        btn.addEventListener('click', onRetry);
        box.appendChild(btn);
    }
    responseOptions.appendChild(box);
}

// --- Express Panel (base UI quick-speak, Rules 9/10). The grid mirrors the
// SELECTED KEYBOARD LAYOUT cell-for-cell (so one static keyguard overlays both):
// each key cell becomes a category-colored phrase button (phrases drawn in order
// from the pool); the keyboard's SPACE cell becomes the "In my own words" button
// (distinct color, same span); blank cells and any leftover cells stay
// blank. (The persistent overrides that used to sit above the grid have moved to
// the Command Bar — Ken, June 29 2026 — so the panel is just the phrase grid.)
// Activation: one tap, or two when the user's "One tap or two" setting asks for it -
// decided for the whole screen by tap-guard.js, not here.
// Speaking / opening the modal is the caller's job, so this stays presentational.
const epGrid = document.getElementById('epGrid');

// --- Making the panel live over the Settings dialog --------------------------
//
// Settings opens with showModal(), which makes everything OUTSIDE the dialog
// inert. The panel is already VISIBLE beside Settings (the dialog is deliberately
// inset to clear the dock), it is simply untappable — so on the Express tab, where
// the user is looking straight at the panel they are editing, it has to be
// reachable (Ken, August 8 2026).
//
// The fix is the one the keyboard already uses (keyboard.js previewShow): move the
// element INTO the open dialog so it shares the modal's top layer. #dockArea is not
// movable — it is an in-flow flex child in the bottom dock — so #expressPanel moves
// instead and .ep-in-settings pins it to exactly the rect #dockArea occupied, off
// the same CSS variables, so nothing shifts by a pixel.
const expressPanel = document.getElementById('expressPanel');
const dockArea = document.getElementById('dockArea');


/**
 * Host the Express Panel inside `dialog` (live) or back in the dock (`null`).
 * Idempotent — safe to call on every tab switch.
 */
export function setExpressPanelHost(dialog) {
    if (!expressPanel || !dockArea) return;
    const host = (dialog && dialog.open) ? dialog : dockArea;
    expressPanel.classList.toggle('ep-in-settings', host !== dockArea);
    if (expressPanel.parentNode !== host) host.appendChild(expressPanel);
}

// Render the editable, ordered typed-item list (phrase / partner / feeling) into
// the grid cells of the paired keyboard layout, in order. The space cell becomes
// "In my own words". Phrase buttons speak (single/double tap); partner and
// feeling buttons are TOGGLES with distinct colors and an active (selected)
// state. `items` are the typed items; opts carries the lookups + callbacks.
export function renderExpressPanel(layoutRows, items, opts = {}) {
    if (!epGrid) return;
    const {
        categories = {}, influencerColors = {},
        activePartnerId = null, activeFeelingId = null, activePlaceId = null, activeTopicId = null,
        justListening = false, onToggleListening,
        takingQuestions = false, onToggleQuestions,
        onSpeak, onTogglePartner, onToggleFeeling, onTogglePlace, onToggleTopic, onInMyOwnWords,
        // Choice chips take the leading cells for exactly as long as the partner has
        // a closed set on the table, and only as many cells as there are choices
        // (Ken, July 2026 — no standing reservation). With none on offer the panel
        // is byte-for-byte the phrase grid it was before the feature existed; with
        // N on offer the phrases shift N cells along and the last N drop off the end.
        choiceChips = [], choiceColor = {}, onChoiceChip, activeChoice = null,
        // A cell the user has not defined yet is RENDERED — an outlined, text-less
        // button — rather than left as an inert spacer, because an undefined cell
        // that cannot be tapped is a position the user can never claim (Ken, August
        // 8 2026). Called with the item-list index the cell occupies.
        onDefineCell,
        // The cell being edited on the Settings Express tab, marked so the user can
        // see which button their tap chose. Stays until they tap another, change tab
        // or close Settings — never a transient flash (Ken, August 9 2026).
        pickedId = null,
        // Which band each cell belongs to, in reading order (express-bands.composePanel).
        // The renderer needs this ONLY to pick a background: bands change what goes in
        // a cell, never where the cells are, so nothing about placement consults it.
        bands = [],
        // How the three kinds of Context button are told apart inside their shared
        // background: 'color' | 'thick' | 'side' | 'shape'. A setting, not a decision.
        contextMark = 'shape',
        // CONVERSATION REVIEW (design document §6). `usedId` is the button the user
        // tapped at the time; `wantId` is the one they now say they would rather have
        // tapped. Paint only, never the box, so no keyguard hole moves.
        reviewMarks = null,
        // The cells the partner's offered choices will land on (express-bands). An empty
        // one says what it is FOR rather than looking like a cell somebody forgot to
        // fill - the space is spoken for, and a panel that says so reads as finished
        // rather than half set up (Ken, August 23 2026).
        choiceSlots = [],
        // The goal buttons currently switched on, by goal key. A LIST rather than one
        // value, because several goals can be in force at once (Ken, September 10
        // 2026: all goals are equivalent, ordered, and more than one may be checked)
        // - "talk about last night's argument" and "keep the relationship" are a
        // normal pair, and a single-value control could not express it.
        activeGoalIds = [],
        onToggleGoal,
        // The More / Close buttons, one per band that has more entries than positions
        // (express-bands.composePanel): { index, band, label }. Tapping one calls onMore.
        moreCells = [],
        onMore,
        // Sound buttons: which one is playing right now (shown ON), and what a tap does.
        playingAudioId = null,
        onPlayAudio,
        // Fill in {name} and {time of day} on a phrase's face (fill-ins.js), so the
        // button shows what it will say. Left out in Settings, where the template is
        // what is being edited.
        fillText = (t) => t,
    } = opts;
    const moreAt = new Map((moreCells || []).map((m) => [m.index, m]));
    const goalOn = new Set(activeGoalIds || []);
    const choiceSlotAt = new Map(choiceSlots.map((cellIndex, n) => [cellIndex, n + 1]));
    epGrid.classList.remove('ep-mark-color', 'ep-mark-thick', 'ep-mark-side', 'ep-mark-shape');
    epGrid.classList.add('ep-mark-' + (['color', 'thick', 'side', 'shape'].includes(contextMark) ? contextMark : 'shape'));
    const focusWas = focusMark(epGrid);
    epGrid.innerHTML = '';

    const blank = (span) => {
        const f = document.createElement('div');
        f.className = 'ep-cell-blank';
        f.style.gridColumn = `span ${span}`;
        return f;
    };
    const setColor = (b, color, tint) => {
        b.style.setProperty('--ep-color', color || 'var(--edge-strong)');
        b.style.setProperty('--ep-tint', tint || 'var(--surface-panel)');
    };

    const buildItemBtn = (item, span) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ep-btn';
        b.style.gridColumn = `span ${span}`;

        if (item.type === 'partner') {
            // Resolved from About Me by app.js before it reaches here; `name` is the
            // fallback for a button whose person is no longer in the graph.
            const label = item.label || item.name || 'Partner';
            const ic = influencerColors.partner || {};
            setColor(b, ic.color, ic.tint);
            b.classList.add('ep-partner');
            if (item.id && item.id === activePartnerId) b.classList.add('ep-on');
            b.title = `Talking with ${label}`;
            b.setAttribute('aria-label', `Talking with ${label}${item.id === activePartnerId ? ' (on)' : ''}`);
            b.setAttribute('aria-pressed', String(item.id === activePartnerId));
            b.innerHTML = `<span class="ep-text">${escapeHtml(label)}</span>`;
            b.addEventListener('click', () => onTogglePartner && onTogglePartner(item));
            return b;
        }
        if (item.type === 'place') {
            // Where the user is. Same toggle shape as partner — this is the GPS-free
            // situational-awareness signal, so it reads as an influencer, not a phrase.
            const label = item.name || 'Place';
            const ic = influencerColors.place || {};
            setColor(b, ic.color, ic.tint);
            b.classList.add('ep-place');
            if (item.id && item.id === activePlaceId) b.classList.add('ep-on');
            b.title = `I'm at ${label}`;
            b.setAttribute('aria-label', `I'm at ${label}${item.id === activePlaceId ? ' (on)' : ''}`);
            b.setAttribute('aria-pressed', String(item.id === activePlaceId));
            b.innerHTML = `<span class="ep-text">${escapeHtml(label)}</span>`;
            b.addEventListener('click', () => onTogglePlace && onTogglePlace(item));
            return b;
        }
        if (item.type === 'topic') {
            // A topic and its documents (November 9 2026). Switched on, it lends its
            // documents to the options; with "Taking questions" on, it answers questions.
            const label = item.name || 'Topic';
            const ic = influencerColors.topic || {};
            const on = !!item.id && item.id === activeTopicId;
            setColor(b, ic.color, ic.tint);
            b.classList.add('ep-topic');
            if (on) b.classList.add('ep-on');
            b.title = `Topic: ${label}`;
            b.setAttribute('aria-label', `Topic: ${label}${on ? ' (on)' : ''}`);
            b.setAttribute('aria-pressed', String(on));
            b.innerHTML = `<span class="ep-text">${escapeHtml(label)}</span>`;
            b.addEventListener('click', () => onToggleTopic && onToggleTopic(item));
            return b;
        }
        if (item.type === 'listening') {
            // "Just listening" (December 7 2026): the user is overhearing, not being
            // spoken to. A switch, like the other Context buttons; it never speaks.
            setColor(b);
            b.classList.add('ep-listening');
            if (justListening) b.classList.add('ep-on');
            b.title = 'Just listening: no holding phrases, and options for joining in';
            b.setAttribute('aria-label', `Just listening${justListening ? ' (on)' : ''}`);
            b.setAttribute('aria-pressed', String(justListening));
            b.innerHTML = '<span class="ep-text">Just listening</span>';
            b.addEventListener('click', () => onToggleListening && onToggleListening(item));
            return b;
        }
        if (item.type === 'questions') {
            // "Taking questions" (December 20 2026): the user is the center of attention.
            // With a topic on, each question gets four answers from its documents.
            setColor(b);
            b.classList.add('ep-questions');
            if (takingQuestions) b.classList.add('ep-on');
            b.title = 'Taking questions: longer answers drawn from the topic that is on';
            b.setAttribute('aria-label', `Taking questions${takingQuestions ? ' (on)' : ''}`);
            b.setAttribute('aria-pressed', String(takingQuestions));
            b.innerHTML = '<span class="ep-text">Taking questions</span>';
            b.addEventListener('click', () => onToggleQuestions && onToggleQuestions(item));
            return b;
        }
        if (item.type === 'feeling') {
            const ic = influencerColors.feeling || {};
            setColor(b, ic.color, ic.tint);
            b.classList.add('ep-feeling');
            if (item.id && item.id === activeFeelingId) b.classList.add('ep-on');
            b.title = `Feeling ${item.text}`;
            b.setAttribute('aria-label', `Feeling ${item.text}${item.id === activeFeelingId ? ' (on)' : ''}`);
            b.setAttribute('aria-pressed', String(item.id === activeFeelingId));
            b.innerHTML = `<span class="ep-text">${escapeHtml(item.text)}</span>`;
            b.addEventListener('click', () => onToggleFeeling && onToggleFeeling(item));
            return b;
        }
        if (item.type === 'goal') {
            // A GOAL: what the user wants out of talking with this person. It does
            // NOT speak - it re-asks the AI with that goal in mind - which is why it
            // is single-tap whatever the tap-mode setting says: the double-tap
            // safeguard exists so a stray touch cannot say something irreversible
            // aloud, and a mis-tap here costs a round trip that reaches nobody.
            //
            // It sits in the Flex band among buttons that DO speak, so it has to be
            // tellable apart from them. It is marked by the SAME setting that tells
            // the Context band's three kinds apart (.ep-goal, see the .ep-mark-*
            // rules): the question is the same question, so a second, separate marker
            // for it would be one more thing to understand for no gain (Ken).
            const on = goalOn.has(item.id);
            const label = item.label || item.text || 'Goal';
            setColor(b, 'var(--goal)');   // no --goal-tint exists; the band supplies the fill (CR-197)
            b.classList.add('ep-goal');
            if (on) b.classList.add('ep-on');
            // The tooltip and the spoken name carry the FULL wording, because the
            // face is a short reminder and on its own may not say which goal it is.
            b.title = `${item.text} - rebuilds the response options with this in mind`;
            b.setAttribute('aria-label', `Goal: ${item.text}${on ? ' (on)' : ''}`);
            b.setAttribute('aria-pressed', String(on));
            b.innerHTML = `<span class="ep-text">${escapeHtml(label)}</span>`;
            b.addEventListener('click', () => onToggleGoal && onToggleGoal(item));
            return b;
        }
        if (item.type === 'audio') {
            // A SOUND BUTTON (September 14 2026). Starting it follows the phrase tap
            // setting, because it makes a sound the other person hears. STOPPING it is
            // always one tap: it cannot say anything, and a second tap has to work for
            // somebody who needs it to stop now.
            const playing = !!playingAudioId && item.id === playingAudioId;
            const label = String(item.label || '').trim() || 'Sound';
            b.classList.add('ep-phrase', 'ep-audio');
            if (playing) b.classList.add('ep-on');
            if (!item.file) b.classList.add('ep-audio-missing');
            b.title = playing ? `Stop ${label}` : `Play ${label}`;
            b.setAttribute('aria-label', playing ? `Stop playing ${label}` : `Play ${label}`);
            b.setAttribute('aria-pressed', String(playing));
            b.innerHTML = `<span class="ep-text">${escapeHtml(label)}</span>`;
            // One tap or two is decided by tap-guard.js, for the whole screen; stopping a
            // playing sound is exempt there.
            b.addEventListener('click', () => { onPlayAudio && onPlayAudio(item); });
            return b;
        }
        // phrase. Its color comes from the BAND it is in (set by the caller on the
        // cell below), not from a per-phrase swatch: one background per band is what
        // makes the three readable at a glance, and it is why the swatches left the
        // editor. `categories` is still accepted so nothing that passes it breaks.
        void categories;
        // Marked so a tap on a phrase can be told apart from a tap on a toggle: in
        // double-tap mode the first tap only arms it, and must not send a paged band
        // back to its first set before the second tap arrives.
        b.classList.add('ep-phrase');
        const face = fillText(item.text || '');
        b.title = face;
        b.setAttribute('aria-label', face);
        b.innerHTML = `<span class="ep-text">${escapeHtml(face)}</span>`;
        // One tap or two is decided by tap-guard.js, for the whole screen.
        b.addEventListener('click', () => { onSpeak && onSpeak(item); });
        return b;
    };

    // A choice chip: one of the alternatives the partner just offered.
    const buildChoiceCell = (chip, span) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ep-btn ep-choice';
        b.style.gridColumn = `span ${span}`;
        setColor(b, choiceColor.color, choiceColor.tint);
        // A tapped chip STAYS selected while its steering is in effect (Rule 6 — a
        // latched action shows as a selected button). Without this the steering was
        // invisible: "New N" does re-send it, but nothing on screen said so, so the
        // cards coming back about the same alternative read as the button having
        // done nothing.
        // The number-pad button is the same shape and the same non-speaking promise,
        // but it opens the composer's number page rather than steering the cards, so
        // it is never "chosen" and says what it does instead.
        if (chip.range) {
            b.classList.add('ep-choice-range');
            b.title = 'Answer with a number';
            b.setAttribute('aria-label', 'Answer with a number');
            b.innerHTML = `<span class="ep-text">${escapeHtml(chip.label || '123')}</span>`;
            b.addEventListener('click', () => onChoiceChip && onChoiceChip(chip));
            return b;
        }
        const on = activeChoice != null && chip.label === activeChoice;
        if (on) b.classList.add('ep-on');
        b.title = `Answer with "${chip.label}" — rebuilds the response options around it`;
        b.setAttribute('aria-label', `Answer with ${chip.label}${on ? ' (chosen)' : ''}`);
        b.setAttribute('aria-pressed', String(on));
        b.innerHTML = `<span class="ep-text">${escapeHtml(chip.label)}</span>`;
        // Always single-tap: this doesn't speak, it asks the AI for responses built
        // around the chosen alternative, so a mis-tap costs a round-trip, not a
        // wrong thing said aloud. The double-tap safeguard guards SPEAKING.
        b.addEventListener('click', () => onChoiceChip && onChoiceChip(chip));
        return b;
    };

    // MORE / CLOSE (Ken, September 14 2026). An .ep-btn like every other cell, so its
    // box is identical and no keyguard hole moves. It follows the phrase tap setting,
    // because a stray tap on it replaces what is on the panel.
    const buildMoreCell = (m, span) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ep-btn ep-more';
        b.style.gridColumn = `span ${span}`;
        const closing = m.label === 'Close';
        b.title = closing ? 'Put the panel back as it was' : 'Show more buttons';
        b.setAttribute('aria-label', closing ? 'Close, put the panel back as it was' : 'More buttons');
        b.innerHTML = `<span class="ep-text">${escapeHtml(m.label)}</span>`;
        b.addEventListener('click', () => { onMore && onMore(m); });
        return b;
    };

    // An UNDEFINED cell: the outline of a button with nothing in it. Kept as an
    // .ep-btn (with a modifier) rather than a bespoke element so its box — padding
    // and both border widths — is identical to a defined button's; a narrower box
    // would shift every cell after it and the keyguard holes would stop lining up
    // (Rule 1, the hard requirement). Same reason .ep-cell-blank matches the box.
    const buildUndefinedCell = (index, span) => {
        const b = document.createElement('button');
        // Outside Settings an empty slot does nothing, so it is taken out of the Tab
        // order and marked unavailable - attributes only, the box is unchanged (CR-120).
        if (!onDefineCell) { b.tabIndex = -1; b.setAttribute('aria-disabled', 'true'); }
        b.type = 'button';
        b.className = 'ep-btn ep-undefined';
        b.style.gridColumn = `span ${span}`;
        // A reserved choice cell names itself. It is still tappable-to-define in
        // Settings, because at rest it can hold a partner, place or feeling like any
        // other Context cell - the choices only borrow it for one exchange.
        const slot = choiceSlotAt.get(index);
        if (slot) {
            b.classList.add('ep-choice-slot');
            b.innerHTML = `<span class="ep-text">Choice button #${slot}</span>`;
            b.title = onDefineCell
                ? `Kept for the choices the other person offers - tap to put a button here instead`
                : 'Kept for the choices the other person offers';
            b.setAttribute('aria-label', onDefineCell
                ? `Choice button ${slot}, kept for the choices the other person offers. Tap to put a button here.`
                : `Choice button ${slot}, kept for the choices the other person offers`);
            if (onDefineCell) b.addEventListener('click', () => onDefineCell(index));
            return b;
        }
        // Buttons are defined in Settings and nowhere else (Ken, August 15 2026), so
        // outside Settings there is no handler and the cell must not offer one — a
        // label promising something that will not happen is worse than a plain empty
        // slot. The cell looks and MEASURES the same either way: only the words and
        // the handler differ, never the box (Rule 1).
        b.title = onDefineCell ? 'Empty — tap to put a button here' : 'Empty button slot';
        b.setAttribute('aria-label', onDefineCell
            ? 'Empty button slot — tap to add a button here'
            : 'Empty button slot');
        if (onDefineCell) b.addEventListener('click', () => onDefineCell(index));
        return b;
    };

    // WHERE THE TRANSIENT CHOICE BUTTONS GO: THE CELLS THE CONTEXT BAND RESERVES FOR THEM, AND
    // ONLY THOSE (Ken, August 26 2026). Two earlier versions were wrong in different
    // ways. They first claimed the LEADING cells, which pushed every phrase along by
    // however many alternatives were offered — spatial stability broken across the
    // whole panel for one turn. They then took the last cells of the WHOLE PANEL, which
    // is the same thing as the reserved run ONLY while the Flex band is empty (the
    // shipped default, which is why it looked right): with a Flex band the choice buttons
    // landed on Flex phrases while the Context band went on drawing "Choice button #1" over
    // cells that never received one. Reserving cells the user can see and then using
    // different ones is not allowed.
    // What each cell of the layout is FOR on the panel — see panelRoles. Asking one
    // place means the count below and the loop underneath cannot disagree about which
    // cell is the compose key, which is how one layout ended up with two of them.
    const roles = panelRoles(layoutRows);
    // cell ordinal -> the alternative drawn there this turn.
    const choiceAt = new Map(choiceCells(choiceSlots, choiceChips.length).map((cell, n) => [cell, choiceChips[n]]));

    let pi = 0;              // index into the ordered item list AND the cell ordinal
    roles.forEach((row) => {
        const rowEl = document.createElement('div');
        rowEl.className = 'ep-row';
        // Equal columns, as many as this row's spans add up to (see .ep-row in
        // styles.css). Taken from the row itself rather than from --kbd-cols, so the
        // track count can never disagree with the cells about to go in it.
        setRowColumns(rowEl, row);
        (row || []).forEach((cell) => {
            const span = cell.span || 1;
            if (cell.role === 'compose') {
                // The space counterpart: "In my own words" (distinct color, single
                // tap). It is a CONSTANT control (not a user-editable phrase), so per
                // the icon-only rule it shows a compose (pencil) icon + tooltip, not
                // its text label (Ken).
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'ep-btn ep-imow';
                b.style.gridColumn = `span ${span}`;
                setIconButton(b, 'compose', 'In my own words');
                // In review: typed at the time (solid, dashed once replaced), or the
                // answer chosen now (solid) - the same marks as every other button.
                if (reviewMarks && reviewMarks.composeWant) b.classList.add('ep-review-want');
                else if (reviewMarks && reviewMarks.composeUsed) {
                    b.classList.add('ep-review-used');
                    if (reviewMarks.usedReplaced) b.classList.add('ep-review-replaced');
                }
                b.addEventListener('click', () => onInMyOwnWords && onInMyOwnWords());
                rowEl.appendChild(b);
                return;
            }
            if (cell.role === 'gap') {
                rowEl.appendChild(blank(span));
                return;
            }
            // A panel position. Its ordinal is fixed by the layout, so an item's cell
            // never depends on how many chips are showing.
            const index = pi++;
            // A reserved Context cell belongs to the partner's offered alternatives
            // while any are on the table. The items they cover are not re-homed and not
            // lost — they are simply not drawn for this turn, and come back untouched
            // when it ends (Ken: covering an existing Context button is correct).
            const choice = choiceAt.get(index);
            if (choice) {
                rowEl.appendChild(buildChoiceCell(choice, span));
                return;
            }
            // More sits under the choices, not over them (Ken): while the partner's
            // alternatives are up they cover it, and it comes back when they go.
            const m = moreAt.get(index);
            if (m) {
                const moreEl = buildMoreCell(m, span);
                if (bands[index]) moreEl.classList.add('ep-band-' + bands[index]);
                rowEl.appendChild(moreEl);
                return;
            }
            // Two cases render as an undefined cell: an explicit 'empty' item (a
            // position the user opened up but has not filled), and anything past the end
            // of the list (a band with more cells than phrases, which is the Flex band's
            // resting state and every new partner's and place's starting state).
            const item = items[index];
            // A phrase with no words yet (just added, or cleared) is an empty outline
            // on the conversation screen - never a live blank button (CR-041). In
            // Settings it stays a real button so tapping it still selects it to edit.
            const blankPhrase = !onDefineCell && item && item.type === 'phrase'
                && !String(item.text || '').trim() && !String(item.speak || '').trim();
            const cellEl = (!item || item.type === 'empty' || blankPhrase)
                ? buildUndefinedCell(index, span)
                : buildItemBtn(item, span);
            // ONE BACKGROUND COLOR PER BAND, and the band is what the color says. It
            // goes on every cell including the undefined ones, so a reserved Context
            // position reads as part of its band rather than as a hole in the panel -
            // which is the whole reason the floor of four is tolerable.
            const band = bands[index];
            if (band) cellEl.classList.add('ep-band-' + band);
            // The same button after a redraw, for the two-tap safeguard (CR-161).
            if (item) cellEl.dataset.tapKey = `${index}|${item.id || item.type}|${item.text || item.label || item.name || ''}`;
            // Marked here rather than inside the two builders, so an undefined cell
            // and a defined one cannot drift apart — a cell tapped while empty keeps
            // its mark through the moment it becomes a phrase.
            if (pickedId && item && item.id === pickedId) {
                cellEl.classList.add('ep-picked');
                // The ring is the whole signal for a sighted user; say it too, or a
                // screen-reader user has no way to tell which cell the editor is on.
                cellEl.setAttribute('aria-label', `${cellEl.getAttribute('aria-label') || ''} (being edited)`.trim());
            }
            if (reviewMarks && item && item.id) {
                const sameWords = (a, b) => !!a && !!b && String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
                if (item.id === reviewMarks.usedId || sameWords(item.text, reviewMarks.usedText)) {
                    cellEl.classList.add('ep-review-used');
                    if (reviewMarks.usedReplaced) cellEl.classList.add('ep-review-replaced');
                    cellEl.setAttribute('aria-label', `${cellEl.getAttribute('aria-label') || ''} (you tapped this)`.trim());
                }
                if (item.id === reviewMarks.wantId) {
                    cellEl.classList.add('ep-review-want');
                    cellEl.setAttribute('aria-label', `${cellEl.getAttribute('aria-label') || ''} (you would rather have tapped this)`.trim());
                }
            }
            rowEl.appendChild(cellEl);
        });
        epGrid.appendChild(rowEl);
    });
    fitPanelText();
    focusReturn(epGrid, focusWas);
}

/**
 * Trim ONE piece of text to the lines that fit its box, so anything too long ends in
 * an ellipsis rather than stopping mid-word (Ken's rule, September 2026).
 *
 * ⚠ IT ONLY INTERVENES WHEN THE TEXT ACTUALLY OVERFLOWS, and that is what keeps it
 * safe to point at anything. Clamping needs the element laid out as a vertical box,
 * which loses whatever vertical centring it had - so doing it unconditionally would
 * shunt every short response to the top of its card for no reason. Text that
 * overflows fills its box anyway, so there is no centring left to lose in the one
 * case that needs the clamp.
 *
 * Anything already set is cleared first: the question "does this overflow?" cannot
 * be answered while a previous answer is still clamping it.
 *
 * `room` defaults to the element's own box. Pass one where the element sizes itself
 * to its content, in which case its own height can never report an overflow.
 */
export function fitText(el, room) {
    if (!el) return;
    el.style.removeProperty('-webkit-line-clamp');
    el.style.removeProperty('display');
    el.style.removeProperty('-webkit-box-orient');
    el.style.removeProperty('align-items');
    const box = room != null ? room : el.clientHeight;
    if (!(box > 0)) return;                     // not laid out - leave it be
    const cs = getComputedStyle(el);
    const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.15;
    if (!(line > 0)) return;
    if (el.scrollHeight <= box + 0.5) return;   // it fits - nothing to do
    // +0.01 so a box exactly two lines tall counts as two: sub-pixel layout leaves
    // these a hair under a whole multiple.
    el.style.display = '-webkit-box';
    el.style.webkitBoxOrient = 'vertical';
    el.style.alignItems = 'initial';
    el.style.webkitLineClamp = String(Math.max(1, Math.floor(box / line + 0.01)));
}

/**
 * The response cards and the Command Bar's worded faces, re-fitted. Both are drawn
 * into a box whose size comes from the layout, so both can be handed more words than
 * they have room for - a long opener the user wrote, or a response the model made
 * longer than usual.
 *
 * ⚠ THE SHORT LABEL UNDER A RESPONSE IS DELIBERATELY NOT TOUCHED. It sizes itself to
 * its own content rather than taking a share of the card, so it cannot overflow
 * ITSELF - a long one pushes the card instead, which is a different fault needing a
 * decision about how much of a card a short label may take, not a clamp.
 */
export function fitCardsAndCommands() {
    if (responseOptions) {
        responseOptions.querySelectorAll('.response-text').forEach((el) => fitText(el));
    }
    document.querySelectorAll('#listenControls > button.cmd-worded').forEach((btn) => {
        const bs = getComputedStyle(btn);
        fitText(btn, btn.clientHeight
            - parseFloat(bs.paddingTop) - parseFloat(bs.paddingBottom));
    });
}

/**
 * Trim every panel label to the number of lines that actually FIT, so anything too
 * long ends in an ellipsis instead of being cut off (Ken, September 2026: "a label
 * too long to fit on a button should be trimmed sufficiently to provide room for a
 * terminating ellipsis").
 *
 * ⚠ WHY THE LINE COUNT CANNOT SIMPLY BE 3, WHICH IS WHAT IT WAS. A line clamp puts
 * its ellipsis at the end of the LAST LINE IT ALLOWS - so a clamp of 3 in a box only
 * two lines tall puts the ellipsis on a line nobody can see, and what the user gets
 * is a sentence stopping mid-word with no sign that anything is missing. Measured
 * before this: seven of the shipped phrases on a side dock, at DEFAULT settings.
 *
 * The clamp has to match the box, and the box is a function of the dock size, the
 * layout's rows, the gap and the text size - so it is worked out from the rendered
 * box rather than re-derived from those four, which would be a second opinion about
 * a number the browser already knows.
 *
 * ⚠ A BOX OF ZERO HEIGHT MEANS "NOT LAID OUT YET", NOT "NO ROOM". The panel is
 * rendered while it is hidden (before Start) and while Settings covers it, and a
 * clamp of 0 there would blank every button on the dock. Those are left alone, and
 * the next call - the panel re-renders on every settings change, and this also runs
 * on a resize - puts the real number in.
 */
export function fitPanelText() {
    if (!epGrid) return;
    epGrid.querySelectorAll('.ep-btn').forEach((btn) => {
        const t = btn.querySelector('.ep-text');
        if (!t) return;
        // ⚠ MEASURE THE BUTTON, NOT THE TEXT. The text element is itself clamped, so
        // its own height is however tall the CLAMP has made it - ask it how much room
        // it has and it answers with how much room it is already taking, which is
        // circular. The room available is the button's, less its padding.
        const bs = getComputedStyle(btn);
        const room = btn.clientHeight
            - parseFloat(bs.paddingTop) - parseFloat(bs.paddingBottom);
        if (!(room > 0)) return;                // not laid out - see above
        const ts = getComputedStyle(t);
        const line = parseFloat(ts.lineHeight)
            || parseFloat(ts.fontSize) * 1.12;  // the stylesheet's own line-height
        if (!line) return;
        // +0.01 so a box that is exactly two lines tall counts as two, not one:
        // sub-pixel layout leaves these a hair under a whole multiple.
        const lines = Math.max(1, Math.floor(room / line + 0.01));
        t.style.webkitLineClamp = String(lines);
    });
}

// --- Diagnostic engine-state panel (temporary, replaced by the real UI later) ---

const engineEls = {
    mode: document.getElementById('engineMode'),
    floor: document.getElementById('engineFloor'),
    phase: document.getElementById('enginePhase'),
    action: document.getElementById('engineAction'),
    turnStatus: document.getElementById('engineTurnStatus'),
    repair: document.getElementById('engineRepair'),
    stack: document.getElementById('engineStack'),
    lastUser: document.getElementById('engineLastUser'),
};

// The Mode cell depends on BOTH the engine snapshot and the mic-capture state:
// when the engine is genuinely at rest we show "STANDBY" instead of the engine's
// resting "LISTENING" (which otherwise reads as if the mic were live). This is a
// presentation-only relabel — the engine's internal mode stays LISTENING. Kept
// as a separate helper because either input (snapshot or capture) can change
// independently and must re-render the cell.
let lastSnap = null;
let capturing = false;

function renderModeCell() {
    if (!engineEls.mode || !lastSnap) return;
    const s = lastSnap;
    const atRest = !capturing
        && s.mode === 'LISTENING'
        && (s.floor || 'open') === 'open'
        && (!s.sequenceStack || s.sequenceStack.length === 0)
        && (!s.palette || s.palette.length === 0);
    engineEls.mode.textContent = atRest ? 'STANDBY' : s.mode;
}

export function showEngineState(snap) {
    if (!snap) return;
    lastSnap = snap;
    renderModeCell();
    renderModeChip();
    if (!engineEls.phase) return; // diagnostics panel collapsed/absent
    engineEls.phase.textContent = snap.phase;
    if (engineEls.floor) {
        const floor = snap.floor || 'open';
        engineEls.floor.textContent = floor;
        engineEls.floor.className = `engine-val floor-${floor}`;
    }
    const c = snap.lastClassification;
    engineEls.action.textContent = c ? c.partner_action : '—';
    engineEls.turnStatus.textContent = c ? c.turn_status : '—';
    engineEls.repair.textContent = c ? (c.is_repair_initiator ? 'yes' : 'no') : '—';
    engineEls.stack.textContent = snap.sequenceStack.length
        ? snap.sequenceStack.map(s => `${s.action}${s.openedBy === 'USER' ? '*' : ''}`).join(' › ')
        : '(empty)';
    engineEls.lastUser.textContent = snap.lastUserUtterance || '—';
}

export function onInitiateClick(handler) {
    document.getElementById('initiateBtn').addEventListener('click', handler);
}
export function onSayAgainClick(handler) {
    document.getElementById('sayAgainBtn').addEventListener('click', handler);
}
export function onHoldOnClick(handler) {
    document.getElementById('holdOnBtn').addEventListener('click', handler);
}
export function onPardonClick(handler) {
    document.getElementById('pardonBtn').addEventListener('click', handler);
}
export function onWindDownClick(handler) {
    document.getElementById('windDownBtn').addEventListener('click', handler);
}
export function onEndConversationClick(handler) {
    document.getElementById('endConversationBtn').addEventListener('click', handler);
}
export function onPrivacyToggleClick(handler) {
    document.getElementById('privacyBtn').addEventListener('click', handler);
}

// Reflect the "don't save this conversation" state on the Command Bar button —
// a sticky toggle shown as a selected button (Rule 6). `private` true = saving OFF.
// The last state each latch was drawn in, so redrawing the icons can put the matching
// label back (CR-121) instead of a label that says the opposite of the button's state.
let lastPrivacy = false, lastWrapUp = false, lastStart = false, lastRegenCount = null;

export function setPrivacyState(isPrivate) {
    lastPrivacy = !!isPrivate;
    const btn = document.getElementById('privacyBtn');
    if (!btn) return;
    btn.classList.toggle('private-on', isPrivate);
    btn.setAttribute('aria-pressed', String(isPrivate));
    const label = isPrivate
        ? 'This conversation is NOT being saved — tap to save'
        : "Don't save this conversation";
    btn.setAttribute('aria-label', label);
    btn.title = label;
}

// Reflect the "Wrap up" latch on the Command Bar button (Rule 6: a sticky action is
// shown as a selected button). This does double duty: it is how the user cancels, and
// it is the only thing on screen that says a wrap-up is in progress at all - without it
// the wind-down statements just look like a strange set of suggestions.
export function setWrapUpState(on) {
    lastWrapUp = !!on;
    const btn = document.getElementById('windDownBtn');
    if (!btn) return;
    btn.classList.toggle('wrapup-on', !!on);
    btn.setAttribute('aria-pressed', String(!!on));
    const label = on ? 'Wrapping up - tap to go back' : 'Wrap up';
    btn.setAttribute('aria-label', label);
    btn.title = label;
}

// Reflect the "Start conversation" latch. Same idea as the Wrap up latch: pressing it
// mid-conversation puts the openers up WITHOUT ending anything, so the button has to
// show that it is on and that pressing it again is the way back.
export function setStartConversationState(on) {
    lastStart = !!on;
    const btn = document.getElementById('initiateBtn');
    if (!btn) return;
    btn.classList.toggle('opener-on', !!on);
    btn.setAttribute('aria-pressed', String(!!on));
    const label = on ? 'Choosing an opener - tap to go back' : 'Start conversation';
    btn.setAttribute('aria-label', label);
    btn.title = label;
}

// What the status line currently says, so a caller that is about to replace it can put
// it back afterwards.
export function getStatus() {
    return statusBar ? statusBar.textContent : '';
}

export function setStatus(message) {
    statusBar.textContent = message;
}

export function setListenButtonState(listening) {
    // Recording indicator (Ken, July 18 2026). The transition INTO capture is the
    // single choke point for the start-of-listening chime — audible, so it reaches a
    // partner not looking at the screen. Only on the false→true edge: the recognizer's
    // mid-session restarts don't re-emit 'listening', so this fires once per genuine
    // listen start, not on every restart. `capturing` still holds the PREVIOUS state
    // here (reassigned below). The on-screen half is the pulsing red Listen button
    // (.listening) set below — no screen-wide frame.
    if (listening && !capturing) chime.onCaptureStarted();

    // Icon-only (Rule 4); the .listening (selected/red) state signals capture is
    // on (Rule 6 — a sticky action shown as a selected button).
    setCommandFace(listenBtn, 'mic', listening ? 'Stop listening' : 'Start listening', 'Listen');
    listenBtn.classList.toggle('listening', listening);
    // Mic capture is an I/O state, separate from the engine's CA mode — surface
    // it on its own row so "Mode: LISTENING" (the engine's resting mode) isn't
    // misread as "the microphone is on".
    const cap = document.getElementById('engineCapture');
    if (cap) {
        cap.textContent = listening ? 'on' : 'off';
        cap.classList.toggle('capture-on', listening);
        cap.classList.toggle('capture-off', !listening);
    }
    // Mic state feeds the STANDBY-vs-LISTENING relabel — re-render the Mode cell
    // so it flips the instant capture toggles, not only on the next snapshot.
    capturing = listening;
    renderModeCell();
    renderModeChip();
}

// What the Command Bar buttons show: 'icon' (Rule 12) or 'words'. Held here so
// setListenButtonState — which re-renders the Listen button on every mic
// transition — draws the same face as the rest of the bar without asking storage
// each time.
let commandLabelMode = 'icon';

// The short faces, for the 'words' mode. One or two words each (Ken, August 30
// 2026), NOT a truncation of the accessible name: the name says what the button
// does, the face is only what fits on it. The accessible name is unchanged in
// both modes, so a screen reader and the spoken help hear the same thing either
// way. Listen keeps ONE word across both mic states — the fill is what says it
// is on (Rule 6), and a face that changed with state would be a second, weaker
// signal for the same thing.
const COMMAND_FACES = {
    listenBtn: 'Listen',
    sayAgainBtn: 'Say again',
    holdOnBtn: 'Hold on',
    pardonBtn: 'What?',     // Ken, November 25 2026: "Pardon is a bit refined."
    windDownBtn: 'Wrap up',
    initiateBtn: 'Start',
    endConversationBtn: 'End',
    privacyBtn: "Don't save",
    settingsBtn: 'Settings',
};

// Draw one Command Bar button in the current mode. The accessible name (aria-label
// + title) is set identically either way; only the face differs.
function setCommandFace(btn, iconName, label, face) {
    if (!btn) return;
    if (commandLabelMode !== 'words' || !face) {
        setIconButton(btn, iconName, label);
        btn.classList.remove('cmd-worded');
        // The word face was fitted with inline styles that the fitting pass, which
        // only visits worded buttons, can no longer reach - left behind they pushed the
        // icon off-center (CR-262).
        ['-webkit-line-clamp', 'display', '-webkit-box-orient', 'align-items']
            .forEach((p) => btn.style.removeProperty(p));
        return;
    }
    btn.textContent = face;
    btn.classList.remove('icon-btn');
    btn.classList.add('cmd-worded');
    btn.setAttribute('aria-label', label);
    btn.title = label;
}

// Draw one Command Bar button with a face that is not its own - Conversation Review
// rebinds the bar and gives each button the face of the review action it now does.
// Exported so the review screen draws in the user's chosen mode (icon or words) like
// every other button; applyControlIcons() puts the usual faces back.
export function setCommandBarFace(id, iconName, label, face) {
    setCommandFace(document.getElementById(id), iconName, label, face);
}

// Switch the Command Bar between icons and short labels. Re-draws the buttons
// already on screen — no reload, and the Listen button keeps whatever mic state
// it was in (re-rendering it with the CURRENT `capturing` cannot fire the
// start-of-listening chime, which needs a false->true edge).
export function setCommandLabelMode(mode) {
    commandLabelMode = mode === 'words' ? 'words' : 'icon';
    applyControlIcons();
    // The faces have just been written, so any that do not fit their button need
    // trimming - and switching back to icons needs the clamps taken off again.
    fitCardsAndCommands();
}

// Convert the control buttons to icon-only (Rule 4), keeping each one's
// accessible name (aria-label + title). Content buttons — response cards
// and Express Panel buttons — are intentionally NOT touched (they show text).
// Called once at startup, and again whenever the icon/words setting changes.
export function applyControlIcons() {
    // Two distinct repeat controls, named speaker-specifically (Ken): one
    // re-speaks the USER's last words, one asks the PARTNER to repeat.
    const cmd = (id, icon, label) =>
        setCommandFace(document.getElementById(id), icon, label, COMMAND_FACES[id]);
    cmd('sayAgainBtn', 'replay', 'Repeat what I said');
    cmd('holdOnBtn', 'pause', 'Hold on');
    cmd('pardonBtn', 'pardon', 'Ask them to repeat');
    cmd('windDownBtn', 'windDown', 'Wrap up');
    cmd('initiateBtn', 'startChat', 'Start conversation');
    cmd('endConversationBtn', 'endChat', 'End conversation');
    cmd('privacyBtn', 'noSave', "Don't save this conversation");
    cmd('settingsBtn', 'settings', 'Settings');
    // Not on the Command Bar, so the words setting does not reach them: these
    // sit in Settings and on the composer, where Rule 12 stands unqualified.
    setIconButton(document.getElementById('settingsHelpBtn'), 'help', 'Explain a setting — tap this, then tap a setting to hear what it does');
    setIconButton(document.getElementById('closeSettingsBtn'), 'close', 'Close settings');
    setIconButton(document.getElementById('regenerateBtn'), 'shuffle', 'New 4 — different options');
    setIconButton(document.getElementById('speakBtn'), 'speak', 'Speak');
    setIconButton(document.getElementById('reframeBtn'), 'reframe', 'Reframe — new options from this');
    setIconButton(document.getElementById('cancelComposerBtn'), 'clear', 'Cancel');
    // The faces above carry the resting labels; put back the ones that match each
    // latch's real state (CR-121). Review draws its own faces, so not during Review.
    if (!document.body.classList.contains('reviewing')) {
        setPrivacyState(lastPrivacy);
        setWrapUpState(lastWrapUp);
        setStartConversationState(lastStart);
        if (lastRegenCount != null) setRegenerateLabel(lastRegenCount);
    }
    setListenButtonState(capturing); // (re)draw the Listen button's face in this mode
}

// --- "In my own words" modal overlay (Rule 8). Shows the input box over the
// reserved response footprint without blurring the base UI; focusing the textarea
// brings up the keyboard in the dock region. ---

// The composer is a "soft" modal — the base UI is deliberately left interactive
// (Rule 8), NOT inert — so a physical-keyboard Tab would leak focus straight into
// the base controls behind/under it (Command Bar, Express Panel) and appear to do
// nothing useful (Ken). Trap Tab / Shift+Tab so it cycles the composer's own
// controls (textarea → Speak → Reframe → Cancel → back), the way a real modal
// dialog does.
function composerTabTrap(e) {
    if (e.key !== 'Tab') return;
    const ov = document.getElementById('composerOverlay');
    if (!ov || ov.hidden) return;
    const items = [...ov.querySelectorAll('textarea, button')]
        .filter((el) => !el.disabled && el.getClientRects().length > 0);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey) {
        if (active === first || !ov.contains(active)) { e.preventDefault(); last.focus(); }
    } else if (active === last || !ov.contains(active)) {
        e.preventDefault();
        first.focus();
    }
}

// What had keyboard focus when the composer opened, so closing it returns there
// rather than to the top of the page (CR-016).
let focusBeforeComposer = null;

export function showComposerOverlay() {
    const a = document.activeElement;
    focusBeforeComposer = (a && a !== document.body && a.tagName === 'BUTTON') ? a : null;
    const ov = document.getElementById('composerOverlay');
    if (ov) ov.hidden = false;
    document.addEventListener('keydown', composerTabTrap, true);
    const ta = document.getElementById('composerInput');
    if (ta) ta.focus(); // triggers the on-screen keyboard (if onscreen mode)
}

export function hideComposerOverlay() {
    document.removeEventListener('keydown', composerTabTrap, true);
    const ta = document.getElementById('composerInput');
    const hadFocus = !!(ta && document.activeElement === ta) || !!(document.activeElement && document.getElementById('composerOverlay')?.contains(document.activeElement));
    if (ta) ta.blur(); // dismisses the on-screen keyboard
    const ov = document.getElementById('composerOverlay');
    if (ov) ov.hidden = true;
    if (hadFocus) {
        const back = (focusBeforeComposer && focusBeforeComposer.isConnected) ? focusBeforeComposer
            : document.querySelector('#epGrid .ep-imow');
        if (back) try { back.focus({ preventScroll: true }); } catch { /* gone */ }
    }
    focusBeforeComposer = null;
}

export function onListenClick(handler) {
    listenBtn.addEventListener('click', handler);
}

export function onRegenerateClick(handler) {
    document.getElementById('regenerateBtn').addEventListener('click', handler);
}

// Update the regenerate button's accessible name / tooltip to match how many
// cards are actually shown — "New 4" with 1 per category, "New 8" with 2 (Ken).
export function setRegenerateLabel(count) {
    lastRegenCount = count;
    const btn = document.getElementById('regenerateBtn');
    if (!btn) return;
    const label = `New ${count} — different options`;
    btn.setAttribute('aria-label', label);
    btn.title = label;
}

export function onSettingsClick(handler) {
    document.getElementById('settingsBtn').addEventListener('click', handler);
}
// (onAboutMeClick removed — About Me is now launched from the Settings panel's
// "About Me" tab, not a title-bar button.)

// --- "In your own words" composer ---

export function onSpeakClick(handler) {
    document.getElementById('speakBtn').addEventListener('click', handler);
}

export function onReframeClick(handler) {
    document.getElementById('reframeBtn').addEventListener('click', handler);
}

export function onCancelComposerClick(handler) {
    document.getElementById('cancelComposerBtn').addEventListener('click', handler);
}

export function getComposerText() {
    return document.getElementById('composerInput').value.trim();
}

export function clearComposer() {
    document.getElementById('composerInput').value = '';
}

// Open the box with something already in it, caret at the end so the user can edit
// rather than retype. Used by the "let me try that again" repair card.
export function setComposerText(text) {
    const el = document.getElementById('composerInput');
    el.value = text || '';
    const end = el.value.length;
    try { el.setSelectionRange(end, end); } catch { /* not focused yet -- harmless */ }
}
