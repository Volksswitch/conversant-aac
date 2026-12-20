/* Settings → Express Panel — the band editor (rewritten August 23 2026)
 *
 * Three lists, one per band, in the order the user works through them: the Always
 * phrases, the Flex phrases for a chosen partner and place, then the Context buttons.
 * The live panel sits beside this tab and stays in step with every change; tapping a
 * button there selects its row here, which is how a phrase is edited in the position
 * the user actually wants it rather than typed into a list and then shuffled until it
 * lands there.
 *
 * ⚠ THIS IS A LIST AGAIN, AND THAT IS NOT A REGRESSION. August 2026 replaced the list
 * with an editor for one selected button, because every row carried seven color
 * swatches and six tools and at a narrow width the swatches painted over the tools.
 * Both causes are gone: color now comes from the BAND, so the swatches are deleted
 * outright, and the tools have left the rows for one fixed toolbar. A button that
 * stays put is far easier to hit than one that travels up and down with the item it
 * acts on — which is Ken's observation and the reason the toolbar is where it is.
 *
 * ⚠ THE SITUATION BEING EDITED MUST NEVER BE AMBIGUOUS. Two selection lists name the
 * partner and the place, each offering "Anyone" and "Anyplace", and together they read
 * as a sentence. Somebody who believes they are editing their clinic phrases and is in
 * fact editing everybody's has been misled — and the opposite mistake is worse,
 * because it is silent: they add a phrase, then wonder for weeks why it is missing
 * everywhere else.
 */

import * as expressPanel from './express-panel.js';
import * as relationships from './relationships.js';
import * as places from './places.js';
import * as topics from './topics.js';
import { makeId, newEmptyItem } from './express-items.js';
import {
    ANYONE, ANYPLACE, flexKey, parseFlexKey, topicFlexKey, composePanel, CONTEXT_ORDER,
} from './express-bands.js';
import { confirmDanger } from './confirm-dialog.js';
import { focusMark, focusReturn } from './focus-keep.js';
import { makeCollapsible } from './sections.js';
import * as tts from './tts.js';
import { buildInsertRow, fillIn } from './fill-ins.js';
import * as storage from './storage.js';
import { setIconButton } from './icons.js';
import {
    AUDIO_KIND, AUDIO_KIND_LABELS, checkAudioFile, audioFileName,
} from './express-audio.js';

let container = null;
let onChangeCb = null;
let onPickCb = null;
let onAutoFocusCb = null;
let layoutRowsFn = () => [];

// The row the user last tapped — in the panel or in a list. It STAYS marked until
// they tap a different one, switch tabs or close Settings (Ken, August 9 2026).
let pickedId = null;
// Which situation the Flex section is editing. Held here rather than in the model so
// that leaving the tab and coming back does not silently move the user somewhere else.
let flexPartner = ANYONE;
let flexPlace = ANYPLACE;
// A topic's own list, when one is chosen instead of a who-and-where (November 9 2026).
let flexTopic = null;
// Which section to force open after the next render, when something else has decided
// (a tap on a panel cell, or adding an item to a band). Ordinary open/closed state is
// NOT tracked here: sections.js owns it, keyed by position within this scope, which is
// what survives the rebuilds this editor does on add / delete / reorder.
let openAfterRender = null;

export function init(el, opts = {}) {
    container = el;
    onChangeCb = opts.onChange || null;
    onPickCb = opts.onPick || null;
    onAutoFocusCb = opts.onAutoFocus || null;
    if (typeof opts.layoutRows === 'function') layoutRowsFn = opts.layoutRows;
}

/** The cell currently being edited, for the panel to mark. */
export function getPickedId() { return pickedId; }

/** Drop the mark — on a tab switch or when Settings closes. */
export function clearPicked() {
    if (!pickedId) return;
    pickedId = null;
    if (container) container.querySelectorAll('.ee-row-picked').forEach((r) => r.classList.remove('ee-row-picked'));
    if (onPickCb) onPickCb();
}

/** A tap on a DEFINED panel button: select its row and open the section holding it. */
export function focusItem(id) {
    if (!id) return;
    pickedId = id;
    const m = expressPanel.getModel();
    if (m.always.some((x) => x.id === id)) openAfterRender = 'always';
    else if (m.context.some((x) => x.id === id)) openAfterRender = 'context';
    else {
        for (const [key, list] of Object.entries(m.flex)) {
            if (list.some((x) => x.id === id)) {
                const { partnerId, placeId, topicId } = parseFlexKey(key);
                flexPartner = partnerId; flexPlace = placeId; flexTopic = topicId; openAfterRender = 'flex';
                break;
            }
        }
    }
    render();
    revealPicked();
}

// Scroll the picked row into view. After the section toggles have settled, so the
// row is no longer inside a shut one. An added row lands at the end of its band,
// often below the bottom of the panel, where the tap that made it seems to do nothing.
function revealPicked() {
    requestAnimationFrame(() => {
        const row = container && container.querySelector('.ee-row-picked');
        if (row) row.scrollIntoView({ block: 'nearest' });
    });
}

/** A tap on an UNDEFINED panel cell: add an entry to the band that owns that cell. */
/* `opts` comes from a tap on an empty cell (CR-065), which must never splice a
 * phrase into the middle of a band and move every learned button after it:
 *   pos        - Always band only: the cell's position in the band; the new phrase
 *                goes exactly there, earlier gaps held by empty slots.
 *   situation  - Flex band: the partner and place the live panel is showing, so the
 *                phrase goes into the list that panel is drawn from.
 *   fromCell   - ignore the row last selected; append instead.
 */
export function addToBand(band, opts = {}) {
    const key = band === 'context' ? 'context' : band === 'flex' ? 'flex' : 'always';
    openAfterRender = key;
    if (key === 'flex' && opts.situation) {
        flexPartner = opts.situation.partnerId || ANYONE;
        flexPlace = opts.situation.placeId || ANYPLACE;
        flexTopic = opts.situation.topicId || null;
    }
    if (key === 'context') addContext('feeling');
    else if (key === 'flex') addPhrase('flex', opts);
    else addPhrase('always', opts);
}

// ---------------------------------------------------------------- model helpers

function bandList(band) {
    const m = expressPanel.getModel();
    if (band === 'always') return m.always;
    if (band === 'context') return m.context;
    return m.flex[flexTopic ? topicFlexKey(flexTopic) : flexKey(flexPartner, flexPlace)] || [];
}

function saveBand(band, list) {
    if (band === 'flex') expressPanel.setFlexList(flexPartner, flexPlace, list, flexTopic);
    else expressPanel.setBand(band, list);
    if (onChangeCb) onChangeCb();
}

function addPhrase(band, opts = {}) {
    const list = bandList(band).slice();
    const item = { id: makeId(), type: 'phrase', text: '' };
    if (band === 'always' && Number.isInteger(opts.pos) && opts.pos >= 0) {
        // Into the tapped cell. An empty slot already there is replaced; otherwise the
        // gap up to it is held by empty slots, so nothing else moves.
        while (list.length < opts.pos) list.push(newEmptyItem());
        if (list[opts.pos] && list[opts.pos].type === 'empty') list[opts.pos] = item;
        else if (opts.pos >= list.length) list.push(item);
        else list.splice(opts.pos, 0, item);
    } else {
        const at = opts.fromCell ? -1 : list.findIndex((x) => x.id === pickedId);
        if (at >= 0) list.splice(at + 1, 0, item); else list.push(item);
    }
    pickedId = item.id;
    saveBand(band, list);
    render();
    const inp = container && container.querySelector('.ee-row-picked input');
    if (inp) {
        // Say so BEFORE focusing: focusing raises the on-screen keyboard synchronously,
        // and the rebuild above has already queued the <details> toggle that would
        // otherwise put the panel back over it one tick later (see syncExpressTabDock).
        if (onAutoFocusCb) onAutoFocusCb();
        inp.focus();
    }
}

// A sound button, Always or Flex only. Added with no file: the row asks for one.
function addAudio(band) {
    const list = bandList(band).slice();
    const item = { id: makeId(), type: 'audio', label: '', kind: AUDIO_KIND.SOUND };
    const at = list.findIndex((x) => x.id === pickedId);
    if (at >= 0) list.splice(at + 1, 0, item); else list.push(item);
    pickedId = item.id;
    saveBand(band, list);
    render();
    revealPicked();
}

function addContext(type) {
    const list = bandList('context').slice();
    // One "Just listening" button is all anybody needs: a second would only be a
    // second place for the same switch, so adding again selects the one there is.
    // The same for "Taking questions" (December 20 2026).
    if (type === 'listening' || type === 'questions') {
        const there = list.find((x) => x && x.type === type);
        if (there) { pickedId = there.id; render(); revealPicked(); return; }
        list.push({ id: makeId(), type });
        pickedId = list[list.length - 1].id;
        saveBand('context', list);
        render();
        revealPicked();
        return;
    }
    const item = type === 'partner' ? { id: makeId(), type: 'partner', name: '' }
        : type === 'place' ? { id: makeId(), type: 'place', name: '' }
            : type === 'topic' ? { id: makeId(), type: 'topic', name: '' }
                : { id: makeId(), type: 'feeling', text: '' };
    list.push(item);
    pickedId = item.id;
    saveBand('context', list);   // setBand re-sorts into partners, places, topics, feelings
    render();
    revealPicked();
}

function move(band, dir) {
    const list = bandList(band).slice();
    const i = list.findIndex((x) => x.id === pickedId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    // Within the Context band the three kinds are kept in their runs, so a move that
    // would jump a boundary is refused rather than silently re-sorted back.
    if (band === 'context' && list[i].type !== list[j].type) return;
    [list[i], list[j]] = [list[j], list[i]];
    saveBand(band, list);
    const focusWas = focusMark(container);   // keep a keyboard user's place (CR-016)
    render();
    focusReturn(container, focusWas);
}

async function removePicked(band) {
    const list = bandList(band).slice();
    const i = list.findIndex((x) => x.id === pickedId);
    if (i < 0) return;
    const label = labelOf(list[i]);
    // Deleting does not merely lose a phrase - it pulls every button after it up a
    // cell, so the positions the user has learned all move. Squarely the "significant
    // work" bar (standing rule, Ken, June 15 2026).
    if (!(await confirmDanger({
        title: 'Delete this button?',
        body: `${label ? `"${label}" will be removed` : 'This button will be removed'}, and every button after it moves up one place.`,
        confirmLabel: 'Delete it',
    }))) return;
    const [gone] = list.splice(i, 1);
    pickedId = null;
    saveBand(band, list);
    // A sound button's clip goes with it, or the folder fills with files nothing plays.
    if (gone && gone.type === 'audio' && gone.file) storage.deleteAudioFile(gone.file).catch(() => {});
    render();
}

/**
 * ⚠ PICKING A ROW MUST NOT RE-RENDER THE EDITOR, and the reason is the same one the
 * Controls editor already records: a rebuild replaces the very field the user just
 * touched, so the tap's focus lands on an element that no longer exists and the
 * on-screen keyboard never appears. It looks like the field is dead. Only the
 * highlight changes here; the panel beside the tab is told separately.
 */
function markPicked(row, id) {
    if (pickedId === id) return;
    pickedId = id;
    if (container) container.querySelectorAll('.ee-row-picked').forEach((r) => r.classList.remove('ee-row-picked'));
    row.classList.add('ee-row-picked');
    refreshToolStates();
    if (onPickCb) onPickCb();
}

/*
 * Up, down and delete act on the selected row of their own band, and did nothing at
 * all when no row there was selected - which reads as broken (CR-250). They are greyed
 * until there is something for them to do. Set in place, without re-rendering, which
 * would take focus out of the field the user just tapped.
 */
function refreshToolStates() {
    if (!container) return;
    for (const sec of container.querySelectorAll('.setting-group[data-band]')) {
        const list = bandList(sec.dataset.band);
        const i = list.findIndex((x) => x.id === pickedId);
        for (const b of sec.querySelectorAll('.ee-tool[data-tool]')) {
            const t = b.dataset.tool;
            b.disabled = i < 0 || (t === 'up' && i === 0) || (t === 'down' && i === list.length - 1);
        }
    }
}

function labelOf(item) {
    if (!item) return '';
    // A partner's face is resolved live from About Me, so the list here reads the same
    // as the panel beside it - and keeps up the moment somebody is renamed there.
    if (item.type === 'partner') return relationships.displayName(item.personId, item.name);
    // A place's name live from My Places, like a partner's (CR-248); a sound's face is
    // its label (CR-249).
    if (item.type === 'place') {
        const p = item.placeId ? places.getPlace(item.placeId) : null;
        return String((p && p.name) || item.name || '').trim();
    }
    if (item.type === 'topic') {
        const t = item.topicId ? topics.getTopic(item.topicId) : null;
        return String((t && t.name) || item.name || '').trim();
    }
    if (item.type === 'listening') return 'Just listening';
    if (item.type === 'questions') return 'Taking questions';
    return String(item.text || item.label || item.name || '').trim();
}

// ---------------------------------------------------------------- small builders

function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
}

// An icon in place of a button's text, keeping the name mkBtn gave it (CR-256: the
// speaker emoji ignored the color scheme; the app's own icon follows it).
function withIcon(b, icon) {
    setIconButton(b, icon, b.getAttribute('aria-label') || b.title || '');
    return b;
}

function mkBtn(label, cls, onClick, title) {
    const b = el('button', cls, label);
    b.type = 'button';
    if (title) { b.title = title; b.setAttribute('aria-label', title); }
    if (onClick) b.addEventListener('click', onClick);
    return b;
}

// "Show only the short label", on the Taking questions row. A checkbox that always
// shows the current state (Ken, November 26 2026). It changes every conversation, so it
// goes through the Conversation tab's own control and that control stays in step.
// What the options showed before it was checked, so unchecking puts that back.
let cardModeBefore = null;
function shortLabelOffer() {
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = storage.loadCardTextMode() === 'condensed';
    box.addEventListener('change', () => {
        let next;
        if (box.checked) {
            const cur = storage.loadCardTextMode();
            if (cur !== 'condensed') cardModeBefore = cur;
            next = 'condensed';
        } else {
            next = cardModeBefore || 'both-full';
        }
        const sel = document.getElementById('cardTextModeInput');
        if (sel) { sel.value = next; sel.dispatchEvent(new Event('change')); }
        else storage.saveCardTextMode(next);
    });
    const label = el('label', 'ee-short-label');
    label.append(box, el('span', null, ' Show only the short label'));
    return label;
}

function textInput(value, placeholder, oninput, opts = {}) {
    const i = document.createElement('input');
    i.type = 'text';
    i.value = value || '';
    i.placeholder = placeholder || '';
    if (placeholder) i.setAttribute('aria-label', placeholder);   // CR-113
    i.className = 'ee-input';
    // A respelling must not be word-completed - see predictionOff in keyboard.js.
    if (opts.noPredict) i.dataset.noPredict = '';
    // Committed on every keystroke WITHOUT a re-render, so the field keeps focus and
    // the panel beside the tab updates as the user types.
    i.addEventListener('input', () => oninput(i.value));
    return i;
}

/**
 * One list row. Deliberately thin: the words, how they should be SAID, and a speaker.
 * Everything else is on the one toolbar above the list.
 */
/* One pair of Insert buttons per list, above it (fill-ins.js, Ken, October 9 2026).
 * Their name or the greeting goes into whichever box in the list was used last; with
 * none used yet, the words box of the picked row, or of the first row. */
function insertRowFor(list) {
    let lastField = null;
    list.addEventListener('focusin', (e) => { if (e.target.tagName === 'INPUT' && e.target.type === 'text') lastField = e.target; });
    return buildInsertRow(() => {
        if (lastField && lastField.isConnected) return lastField;
        const row = list.querySelector('.ee-row-picked') || list.querySelector('.ee-row');
        return row ? row.querySelector('input[type="text"]') : null;
    });
}

function phraseRow(band, item) {
    const row = el('div', 'ee-row');
    if (item.id === pickedId) row.classList.add('ee-row-picked');
    row.addEventListener('pointerdown', () => markPicked(row, item.id));
    // Reaching a row by Tab selects it too, or the toolbar's Move and Delete act on
    // the last row that was TAPPED (CR-112).
    row.addEventListener('focusin', () => markPicked(row, item.id));

    row.appendChild(textInput(item.text, 'What the button says', (v) => {
        const list = bandList(band).slice();
        const at = list.findIndex((x) => x.id === item.id);
        if (at < 0) return;
        list[at] = { ...list[at], text: v };
        saveBand(band, list);
    }));

    // How it should be SAID. The app has been able to use this for months and there
    // has never been anywhere to type it. It needs the speaker beside it to be usable
    // at all - a respelling nobody can hear is a guess.
    row.appendChild(textInput(item.speak, 'How to say it (optional)', (v) => {
        const list = bandList(band).slice();
        const at = list.findIndex((x) => x.id === item.id);
        if (at < 0) return;
        const next = { ...list[at] };
        if (v.trim()) next.speak = v; else delete next.speak;
        list[at] = next;
        saveBand(band, list);
    }, { noPredict: true }));

    // Reads the LIVE value rather than one captured at build time, so it speaks what
    // is in the field now and not what was there when the row was drawn.
    row.appendChild(withIcon(mkBtn('', 'ee-hear', () => {
        const inputs = row.querySelectorAll('input');
        // Heard as it would be with nobody selected: "Thank you, {name}." is "Thank you."
        const shown = inputs[0] && fillIn(inputs[0].value.trim());
        const said = (inputs[1] && fillIn(inputs[1].value.trim())) || shown;
        if (said) tts.speak(said, shown && shown !== said ? { display: shown } : {});
    }, 'Hear this phrase'), 'speak'));
    return row;
}

/**
 * A sound button's row: its label, what kind of recording it is, the file, and a
 * button to hear it. The kind is asked because the conversation record says what was
 * played, and a recording of somebody else must never be filed as the user speaking.
 */
let previewAudio = null;
// Stop a preview (CR-085). Called whenever the Express tab is left or Settings closes:
// the player is not on the page, so nothing else would ever stop it, and a song left
// playing with the microphone on is written down as the other person talking.
export function stopPreview() {
    if (!previewAudio) return;
    try { previewAudio.el.pause(); } catch { /* ignore */ }
    URL.revokeObjectURL(previewAudio.url);
    previewAudio = null;
}
// The data folder's audio folder, read when the editor renders - see chooseAudioFile.
let primedAudioDir = null;

function audioRow(band, item) {
    const row = el('div', 'ee-row ee-audio-row');
    if (item.id === pickedId) row.classList.add('ee-row-picked');
    row.addEventListener('pointerdown', () => markPicked(row, item.id));
    // Reaching a row by Tab selects it too, or the toolbar's Move and Delete act on
    // the last row that was TAPPED (CR-112).
    row.addEventListener('focusin', () => markPicked(row, item.id));

    const save = (patch) => {
        const list = bandList(band).slice();
        const at = list.findIndex((x) => x.id === item.id);
        if (at < 0) return null;
        list[at] = { ...list[at], ...patch };
        saveBand(band, list);
        return list[at];
    };

    row.appendChild(textInput(item.label, 'What the button says', (v) => save({ label: v })));

    const kind = document.createElement('select');
    kind.className = 'ee-name-select';
    kind.setAttribute('aria-label', 'What kind of recording this is');
    for (const [value, text] of Object.entries(AUDIO_KIND_LABELS)) {
        const o = document.createElement('option');
        o.value = value;
        o.textContent = text;
        if ((item.kind || AUDIO_KIND.SOUND) === value) o.selected = true;
        kind.appendChild(o);
    }
    kind.addEventListener('change', () => save({ kind: kind.value }));
    row.appendChild(kind);

    const status = el('p', 'ee-audio-status', item.file
        ? `Sound file: ${item.fileName || item.file}`
        : 'No sound file yet. Choose an MP3 or M4A file, up to 10 MB.');

    const useFile = async (file) => {
        const check = checkAudioFile(file);
        if (!check.ok) { status.textContent = check.reason; return; }
        if (!storage.hasDataFolder()) {
            status.textContent = 'Choose a data folder first, on the General tab. A sound needs somewhere to be kept.';
            return;
        }
        const name = audioFileName(item.id, check.ext);
        try {
            await storage.writeAudioFile(name, file);
        } catch (e) {
            status.textContent = `That file could not be saved: ${e.message || e}`;
            return;
        }
        const list = bandList(band);
        const current = list.find((x) => x.id === item.id) || item;
        const old = current.file;
        const patch = { file: name, fileName: file.name };
        if (!String(current.label || '').trim()) patch.label = file.name.replace(/\.[^.]+$/, '');
        save(patch);
        if (old && old !== name) storage.deleteAudioFile(old).catch(() => {});
        render();
    };

    // The ordinary file chooser: the only route on an iPad, and the fallback elsewhere.
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.mp3,.m4a,audio/mpeg,audio/mp4';
    picker.hidden = true;
    picker.addEventListener('change', () => {
        const file = picker.files && picker.files[0];
        picker.value = '';
        useFile(file);
    });
    row.appendChild(picker);

    // ⚠ WHERE THE BROWSER HAS A REAL PICKER, IT OPENS IN THE AUDIO FOLDER (Ken, September
    // 14 2026), exactly as the backup import opens in the backups folder. The folder is
    // read when the editor renders, never here: the picker needs the browser to still
    // count the tap as recent, and waiting on anything first spends it.
    row.appendChild(mkBtn('Choose a file', 'ee-add', async () => {
        if (window.showOpenFilePicker && primedAudioDir) {
            try {
                const [handle] = await window.showOpenFilePicker({
                    startIn: primedAudioDir,
                    types: [{ description: 'Sound files', accept: { 'audio/mpeg': ['.mp3'], 'audio/mp4': ['.m4a'] } }],
                    multiple: false,
                });
                await useFile(await handle.getFile());
            } catch (e) {
                // Cancelling the picker is not an error worth reporting.
                if (e && e.name !== 'AbortError') status.textContent = `That file could not be opened: ${e.message || e}`;
            }
            return;
        }
        picker.click();
    }, 'Choose the sound file this button plays'));

    // Hear it here. Plays and stops without touching the microphone: this is Settings,
    // not a conversation.
    row.appendChild(withIcon(mkBtn('', 'ee-hear', async () => {
        if (previewAudio) {
            const wasThis = previewAudio.id === item.id;
            stopPreview();
            if (wasThis) return;
        }
        const current = bandList(band).find((x) => x.id === item.id) || item;
        if (!current.file) { status.textContent = 'Choose a sound file first.'; return; }
        const blob = await storage.readAudioFile(current.file);
        if (!blob) { status.textContent = 'The sound file is missing from the data folder.'; return; }
        const url = URL.createObjectURL(blob);
        const player = new Audio(url);
        previewAudio = { id: item.id, el: player, url };
        player.onended = () => {
            if (previewAudio && previewAudio.el === player) { URL.revokeObjectURL(url); previewAudio = null; }
        };
        player.play().catch((e) => {
            if (previewAudio && previewAudio.el === player) stopPreview();
            status.textContent = `It would not play: ${e.message || e}`;
        });
    }, 'Hear this sound, or stop it'), 'speak'));

    row.appendChild(status);
    return row;
}

function contextRow(item) {
    const row = el('div', 'ee-row');
    if (item.id === pickedId) row.classList.add('ee-row-picked');
    row.addEventListener('pointerdown', () => markPicked(row, item.id));
    // Reaching a row by Tab selects it too, or the toolbar's Move and Delete act on
    // the last row that was TAPPED (CR-112).
    row.addEventListener('focusin', () => markPicked(row, item.id));
    row.appendChild(el('span', 'ee-kind', item.type === 'partner' ? 'Partner'
        : item.type === 'place' ? 'Place' : item.type === 'topic' ? 'Topic'
            : (item.type === 'listening' || item.type === 'questions') ? 'Switch' : 'Feeling'));
    // "Just listening" has nothing to set: its face and what it does are fixed.
    if (item.type === 'listening') {
        row.appendChild(el('span', 'ee-fixed-label', 'Just listening'));
        return row;
    }
    // "Taking questions" neither, but its answers are long, so it carries the offer to
    // show only the short label (Ken, November 8 2026: suggested, not forced). Moved here
    // from the topic form when taking questions stopped being a topic setting.
    if (item.type === 'questions') {
        row.appendChild(el('span', 'ee-fixed-label', 'Taking questions'));
        row.appendChild(shortLabelOffer());
        return row;
    }

    const save = (patch) => {
        const list = bandList('context').slice();
        const at = list.findIndex((x) => x.id === item.id);
        if (at < 0) return;
        list[at] = { ...list[at], ...patch };
        saveBand('context', list);
    };

    if (item.type === 'partner') {
        // ONE control: WHO this button is for. What to call them is not asked here
        // (Ken, August 25 2026) - it is already answered on the About Me tab, and
        // asking a second time let the two disagree with nothing to say which was
        // right. The button's face comes from relationships.displayName.
        row.appendChild(pickerFor(relationships.listPeople().map((p) => ({ id: p.id, name: p.name })),
            item.personId, item.name, (id, name) => save({ personId: id, name }), 'Which person this button is for'));
    } else if (item.type === 'place') {
        row.appendChild(pickerFor(places.listPlaces().map((p) => ({ id: p.id, name: p.name })),
            item.placeId, item.name, (id, name) => save({ placeId: id, name }), 'Which place this button is for'));
    } else if (item.type === 'topic') {
        row.appendChild(pickerFor(topics.listTopics().map((t) => ({ id: t.id, name: t.name })),
            item.topicId, item.name, (id, name) => save({ topicId: id, name }), 'Which topic this button is for'));
    } else {
        // A plain text box: a feeling is TYPED, never chosen from a list (Ken, August
        // 25 2026). The reasoning is a design decision rather than an implementation
        // note, so it lives in the Architecture Overview, under the Express Panel.
        // A `list` of suggestions was tried and removed the same day - the browser
        // draws its own arrow on a box that carries one, so it looked exactly like a
        // dropdown and was not one.
        row.appendChild(textInput(item.text, 'How you are feeling - dog tired, stretched thin...',
            (v) => save({ text: v })));
    }
    return row;
}

/** A select over the people or places the user has entered, plus a free-text name. */
function pickerFor(options, currentId, currentName, onPick, label = '') {
    const sel = document.createElement('select');
    sel.className = 'ee-name-select';
    if (label) sel.setAttribute('aria-label', label);   // CR-113
    const none = document.createElement('option');
    none.value = '';
    none.textContent = '— choose —';
    sel.appendChild(none);
    for (const o of options) {
        const op = document.createElement('option');
        op.value = o.id;
        op.textContent = o.name;
        if (o.id === currentId || (!currentId && o.name === currentName)) op.selected = true;
        sel.appendChild(op);
    }
    sel.addEventListener('change', () => {
        const hit = options.find((o) => o.id === sel.value);
        onPick(hit ? hit.id : null, hit ? hit.name : '');
    });
    return sel;
}

// ---------------------------------------------------------------- sections

/**
 * A band's section. Emitted as a plain .setting-group with a <label> heading and then
 * handed to sections.js, exactly as the Settings tabs and the Controls editor do, so
 * the three bands get the same arrow, the same heading styling, the same session
 * memory and the same one-open-at-a-time behavior as every other section in the app.
 * Hand-rolling the <details> here made them LOOK like plain blocks rather than
 * sections, which is what Ken was seeing.
 */
function section(key, title, build) {
    const wrap = el('div', 'setting-group ee-section');
    wrap.dataset.band = key;
    // Spoken help for the heading under the "?" (CR-114): the controls inside have no
    // ids, so without this the heading said nothing.
    wrap.dataset.help = 'express' + key[0].toUpperCase() + key.slice(1);
    wrap.appendChild(el('label', null, title));
    build(wrap);
    return wrap;
}

/** The one toolbar. Fixed above the list, so it never travels with the item. */
function toolbar(band, extra) {
    const bar = el('div', 'ee-toolbar');
    const tool = (icon, act, fn, name) => {
        const b = mkBtn('', 'ee-tool', fn, name);
        setIconButton(b, icon, name);
        b.dataset.tool = act;
        return b;
    };
    bar.appendChild(tool('moveUp', 'up', () => move(band, -1), 'Move the selected button up'));
    bar.appendChild(tool('moveDown', 'down', () => move(band, 1), 'Move the selected button down'));
    bar.appendChild(tool('close', 'delete', () => removePicked(band), 'Delete the selected button'));
    (extra || []).forEach((b) => bar.appendChild(b));
    return bar;
}

/**
 * The line that says where the panel runs out. Everything below it is stored and
 * reachable later - a smaller Context band or a different layout brings it back - but
 * is not showing now. The user finds this out at the moment they add the phrase,
 * which is not the same moment as noticing it later while changing the layout.
 */
function cutLine(hidden, what, paged) {
    if (hidden <= 0) return null;
    const tail = paged
        ? 'reached with the More button.'
        : 'not showing — the band is too small for a More button.';
    return el('p', 'ee-cut', `${hidden} ${what}${hidden === 1 ? ' below this point is' : 's below this point are'} ${tail}`);
}

function alwaysSection(composed) {
    return section('always', 'Always — the words that never move', (body) => {
        body.appendChild(toolbar('always', [
            mkBtn('Add a phrase', 'ee-add', () => addPhrase('always')),
            mkBtn('Add a sound', 'ee-add', () => addAudio('always')),
            mkBtn('Reset to the app’s phrases', 'ee-reset', resetAlways),
        ]));
        const list = el('div', 'ee-list');
        const items = bandList('always');
        items.forEach((it, i) => {
            if (i === composed.firstPage.always) {
                const cut = cutLine(items.length - composed.firstPage.always, 'phrase', composed.behindMore.always > 0);
                if (cut) list.appendChild(cut);
            }
            list.appendChild(it.type === 'audio' ? audioRow('always', it) : phraseRow('always', it));
        });
        if (!items.length) list.appendChild(el('p', 'ee-empty', 'No phrases yet.'));
        body.appendChild(insertRowFor(list));
        body.appendChild(list);
    });
}

function flexSection(composed) {
    return section('flex', 'Flex — phrases that suit who you are with and where you are', (body) => {
        const pickRow = el('div', 'ee-scope');
        pickRow.appendChild(el('span', 'ee-scope-lead', 'Editing the Flex band for'));

        const people = relationships.listPeople();
        const spots = places.listPlaces();
        const subjects = topics.listTopics();
        // A topic's own list, or a who-and-where list: one or the other, since a topic's
        // list stands alone (Ken, November 9 2026).
        if (subjects.length) {
            pickRow.appendChild(scopeSelect(
                [{ id: '', name: 'No topic' }, ...subjects.map((t) => ({ id: t.id, name: `Topic: ${t.name}` }))],
                flexTopic || '', (v) => { flexTopic = v || null; render(); }, 'Which topic the Flex phrases are for'));
        }
        if (!flexTopic) {
            pickRow.appendChild(scopeSelect(
                [{ id: ANYONE, name: 'Anyone' }, ...people.map((p) => ({ id: p.id, name: p.name }))],
                flexPartner, (v) => { flexPartner = v; render(); }, 'Which partner the Flex phrases are for'));
            pickRow.appendChild(el('span', 'ee-scope-lead', 'at'));
            pickRow.appendChild(scopeSelect(
                [{ id: ANYPLACE, name: 'Anyplace' }, ...spots.map((p) => ({ id: p.id, name: p.name }))],
                flexPlace, (v) => { flexPlace = v; render(); }, 'Which place the Flex phrases are for'));
        }
        body.appendChild(pickRow);

        // What has already been made. Without it there is no screen anywhere that says
        // which situations exist, and after a month there may be fifteen.
        //
        // ⚠ A DROPDOWN, NOT A ROW OF BUTTONS (Ken, August 26 2026). It was one button
        // per situation, which is fine at three and unusable at fifteen: the buttons
        // are full-height touch targets, so the list grew DOWNWARD without limit and
        // pushed the phrases it exists to serve off the bottom of the tab. A dropdown
        // is one row whatever the count. The cost is that you can no longer see every
        // situation at a glance - accepted, because the thing you actually do with this
        // list is pick one, and a dropdown does that in the same number of taps.
        const made = expressPanel.flexSituations();
        if (made.length) {
            const box = el('div', 'ee-situations');
            box.appendChild(el('span', 'ee-scope-lead', 'Already set up:'));
            const entries = made.map((key) => ({ key, ...parseFlexKey(key) }))
                .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
            const sel = document.createElement('select');
            sel.className = 'ee-situation-pick';
            sel.setAttribute('aria-label', 'Jump to a situation you have already set up');
            // When the situation being edited has no phrases yet it is not in this list,
            // and the browser would show the first entry as though it were the one being
            // edited (CR-252). A "choose" entry stands in instead, so the dropdown never
            // names a situation other than the one on screen.
            const isEditing = (e) => (flexTopic ? e.topicId === flexTopic
                : !e.topicId && e.partnerId === flexPartner && e.placeId === flexPlace);
            const editingListed = entries.some(isEditing);
            if (!editingListed) {
                const o = document.createElement('option');
                o.value = '';
                o.textContent = '— choose —';
                o.selected = true;
                sel.appendChild(o);
            }
            entries.forEach((e) => {
                const o = document.createElement('option');
                o.value = e.key;
                o.textContent = nameOf(e);
                if (isEditing(e)) o.selected = true;
                sel.appendChild(o);
            });
            sel.addEventListener('change', () => {
                if (!sel.value) return;
                const { partnerId, placeId, topicId } = parseFlexKey(sel.value);
                flexPartner = partnerId; flexPlace = placeId; flexTopic = topicId;
                render();
            });
            box.appendChild(sel);
            // ⚠ THE DELETE MOVED HERE, BESIDE THE THING IT DELETES, and shrank to an X.
            // As a full-width "Delete this situation" button in the toolbar it sat next
            // to "Add a phrase" - two adjacent targets, one of which removes every
            // phrase for the situation. Beside the dropdown it reads as "remove the one
            // named here", which is what it does.
            const del = mkBtn('', 'ee-situation-del', deleteSituation, 'Delete every phrase for the situation shown');
            setIconButton(del, 'close', 'Delete every phrase for the situation shown');
            // Nothing to delete while the dropdown says "choose": the situation being
            // edited has no phrases (CR-252).
            del.disabled = !editingListed;
            box.appendChild(del);
            body.appendChild(box);
        }

        body.appendChild(toolbar('flex', [
            mkBtn('Add a phrase', 'ee-add', () => addPhrase('flex')),
            mkBtn('Add a sound', 'ee-add', () => addAudio('flex')),
        ]));
        const list = el('div', 'ee-list');
        const items = bandList('flex');
        items.forEach((it) => list.appendChild(it.type === 'audio' ? audioRow('flex', it) : phraseRow('flex', it)));
        if (!items.length) {
            list.appendChild(el('p', 'ee-empty',
                'No phrases for this situation yet. Whatever you do not fill is taken from the more general lists.'));
        }
        body.appendChild(insertRowFor(list));
        body.appendChild(list);
        const spare = composed.counts.flex;
        body.appendChild(el('p', 'ee-note',
            `The Flex band has ${spare} button${spare === 1 ? '' : 's'} right now. Phrases are filled in from the most specific list to the least: the topic switched on, then this partner in this place, then this partner anywhere, then anyone in this place, then Anyone at Anyplace.`));
    });
}

function nameOf({ partnerId, placeId, topicId }) {
    if (topicId) {
        const t = topics.getTopic(topicId);
        return `Topic: ${t ? t.name : 'a topic since removed'}`;
    }
    return situationName(partnerId, placeId);
}

function situationName(partnerId, placeId) {
    const person = relationships.listPeople().find((p) => p.id === partnerId);
    const spot = places.listPlaces().find((p) => p.id === placeId);
    const who = partnerId === ANYONE ? 'Anyone' : (person ? person.name : 'Someone');
    const where = placeId === ANYPLACE ? 'Anyplace' : (spot ? spot.name : 'somewhere');
    return `${who} at ${where}`;
}

function contextSection(composed) {
    return section('context', 'Context — describing the conversation context', (body) => {
        body.appendChild(el('p', 'ee-note',
            'Partners, places, topics, Just listening, Taking questions and feelings, always in that order. This is also where the choices the other person offers appear, at the far end, for one exchange.'));
        body.appendChild(toolbar('context', [
            mkBtn('Add a partner', 'ee-add', () => addContext('partner')),
            mkBtn('Add a place', 'ee-add', () => addContext('place')),
            mkBtn('Add a topic', 'ee-add', () => addContext('topic')),
            mkBtn('Add a feeling', 'ee-add', () => addContext('feeling')),
            mkBtn('Add Just listening', 'ee-add', () => addContext('listening')),
            mkBtn('Add Taking questions', 'ee-add', () => addContext('questions')),
        ]));
        const list = el('div', 'ee-list');
        const items = bandList('context');
        items.forEach((it, i) => {
            if (i === composed.firstPage.context) {
                const cut = cutLine(items.length - composed.firstPage.context, 'button', composed.behindMore.context > 0);
                if (cut) list.appendChild(cut);
            }
            list.appendChild(contextRow(it));
        });
        if (!items.length) list.appendChild(el('p', 'ee-empty', 'No context buttons yet.'));
        body.appendChild(list);
    });
}

// ---------------------------------------------------------------- destructive paths

/**
 * ⚠ THE WARNING SAYS "THE APP'S SET", NOT "WHAT YOU HAD BEFORE" (Ken, August 23 2026).
 * Reset restores what the app SHIPS, which is not the same thing as undoing this
 * session's edits — somebody who reads it as an undo would tap it expecting to get
 * back a phrase they deleted an hour ago and instead lose every phrase they have ever
 * written. Saying which set is coming back is the whole job of the message.
 */
async function resetAlways() {
    const mine = bandList('always').length;
    const sounds = expressPanel.clipsIn(bandList('always')).length;
    const soundNote = sounds ? ` Your ${sounds === 1 ? 'sound button and its sound file' : `${sounds} sound buttons and their sound files`} will be deleted too.` : '';
    if (!(await confirmDanger({
        title: 'Replace the Always phrases?',
        body: `All ${mine} button${mine === 1 ? '' : 's'} in the Always band will be replaced with the set the app comes with. This is not an undo: it does not restore what you had before you started editing, and any phrase you have written yourself will be gone.${soundNote}`,
        confirmLabel: 'Replace them',
    }))) return;
    expressPanel.resetBand('always');
    pickedId = null;
    if (onChangeCb) onChangeCb();
    render();
}

async function deleteSituation() {
    const key = flexTopic ? topicFlexKey(flexTopic) : flexKey(flexPartner, flexPlace);
    const list = bandList('flex');
    if (!list.length) return;
    if (!(await confirmDanger({
        title: 'Delete this situation?',
        body: `The ${list.length} button${list.length === 1 ? '' : 's'} you have made for ${nameOf({ partnerId: flexPartner, placeId: flexPlace, topicId: flexTopic })} will be removed${expressPanel.clipsIn(list).length ? ', and any sound files with them' : ''}.`,
        confirmLabel: 'Delete them',
    }))) return;
    expressPanel.removeFlexList(key);
    pickedId = null;
    if (onChangeCb) onChangeCb();
    render();
}

function scopeSelect(options, current, onPick, label = '') {
    const sel = document.createElement('select');
    sel.className = 'ee-scope-select';
    if (label) sel.setAttribute('aria-label', label);   // CR-113
    for (const o of options) {
        const op = document.createElement('option');
        op.value = o.id;
        op.textContent = o.name;
        if (o.id === current) op.selected = true;
        sel.appendChild(op);
    }
    sel.addEventListener('change', () => onPick(sel.value));
    return sel;
}

// ---------------------------------------------------------------- render

export function render() {
    if (!container) return;
    // Primed for the "Choose a file" picker, which must open without waiting on anything.
    storage.getAudioDirHandle().then((h) => { primedAudioDir = h; }).catch(() => { primedAudioDir = null; });
    container.innerHTML = '';
    const composed = composePanel(layoutRowsFn(), expressPanel.getModel(),
        { partnerId: null, placeId: null });

    // ⚠ THE SAME ORDER AS THE BANDS ON SCREEN: Always, Context, Flex (Ken, August 26
    // 2026). The editor listed Flex second, so the tab read in a different order from
    // the panel sitting beside it - and the panel is the thing the user is looking at
    // while they edit. Reading down the tab should walk down the panel.
    container.appendChild(alwaysSection(composed));
    container.appendChild(contextSection(composed));
    container.appendChild(flexSection(composed));
    // ⚠ A SCOPE NAME OF ITS OWN, NOT THE TAB'S. sections.js remembers which sections
    // are open by POSITION within a named scope, and the Express tab registers its own
    // sections under the tab name - so with both called "express", the tab's second
    // section (Band sizes) and the editor's second section (Flex) shared the key
    // "express#1". Changing the unit of measure re-renders the editor, which then read
    // Band sizes' open state as Flex's: Band sizes closed and Flex opened, apparently
    // at random. Two containers, two scopes.
    makeCollapsible(container, 'expressBands');
    refreshToolStates();

    if (openAfterRender) {
        const det = container.querySelector(`.setting-group[data-band="${openAfterRender}"] details`);
        openAfterRender = null;
        if (det) {
            // Close the others FIRST, synchronously. The section restore above queued a
            // toggle for whichever band was open before, and when it ran after ours it
            // closed the band just opened - so the picked row stayed hidden (CR-042).
            for (const other of container.querySelectorAll('.setting-group[data-band] details')) {
                if (other !== det && other.open) other.open = false;
            }
            if (!det.open) det.open = true;
        }
    }
}

/** Which band's section is open right now, read from the DOM rather than remembered. */
export function openBand() {
    if (!container) return null;
    const det = container.querySelector('.setting-group[data-band] details[open]');
    return det ? det.closest('.setting-group').dataset.band : null;
}

export { CONTEXT_ORDER };
