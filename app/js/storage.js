import * as tlog from './transcript-log.js';
// platform.js imports nothing, so this cannot create a cycle.
import * as platform from './platform.js';
// keyboard-layouts.js imports nothing either.
import { resolveLayoutId } from './keyboard-layouts.js';
import { normalizeCount, normalizeNumber, normalizeScan } from './switch-settings.js';
// screen-measure.js imports only tablets.js, which imports nothing.
import { isValidChoice as isValidScreenChoice } from './screen-measure.js';
// speech-catalog.js imports nothing.
import { currentElevenLabsVoice, ELEVENLABS_RETIRED } from './speech-catalog.js';

const STORAGE_KEY = 'aac_settings';
const IDB_NAME = 'aac-db';
const IDB_STORE = 'handles';
const DIR_HANDLE_KEY = 'dataFolder';

let dirHandle = null;
// Cached 'conversations' subdirectory OF the current root. Declared here rather
// than down in the conversation-logging section because setRoot() must invalidate
// it whenever the root changes — a handle from the old root must never leak into
// the new one.
let conversationDirHandle = null;

// --- IndexedDB helpers for persisting the directory handle ---

// One connection, shared (CR-302). Opening a new one for every look-up left them all
// open for the life of the page, and open connections would block any future change
// to this small database's layout - with no "blocked" handling, a look-up would then
// hang instead of failing. A request to change the layout closes this one.
let dbPromise = null;

// Every look-up in this small database has a time limit (Ken, November 24 2026). The
// installed app on his PC sat on the Start screen with Start AND the launch-screen
// report link both dead and nothing on screen: both read the remembered folder from
// here before doing anything visible, and a database that never answers (neither
// success nor error) left them waiting forever. Past the limit the caller's own catch
// runs, which already means "carry on without the folder", so the app starts on its
// cached copy instead of not at all. The slow answer, if it ever arrives, is dropped.
const IDB_LIMIT_MS = 4000;
let idbTimeoutNoted = false;
function idbWithin(promise, what) {
    let t;
    const limit = new Promise((_, reject) => {
        t = setTimeout(() => {
            try { noteFolder('idb-timeout:' + what); } catch { /* trace is best-effort */ }
            if (!idbTimeoutNoted) {
                idbTimeoutNoted = true;
                try { logError('storage', `browser database did not answer (${what}) within ${IDB_LIMIT_MS}ms`, null, { quiet: true }); } catch { /* best-effort */ }
            }
            reject(new Error(`IndexedDB ${what} did not answer`));
        }, IDB_LIMIT_MS);
    });
    return Promise.race([promise, limit]).finally(() => clearTimeout(t));
}

function idbOpen() {
    if (!dbPromise) {
        const opening = new Promise((resolve, reject) => {
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
            req.onsuccess = () => {
                const db = req.result;
                db.onversionchange = () => { try { db.close(); } catch { /* gone */ } dbPromise = null; };
                db.onclose = () => { dbPromise = null; };
                resolve(db);
            };
            req.onerror = () => { dbPromise = null; reject(req.error); };
            req.onblocked = () => { dbPromise = null; reject(new Error('IndexedDB open blocked')); };
        });
        // A timed-out open is forgotten, so the next look-up tries again rather than
        // waiting on the same stuck request.
        dbPromise = idbWithin(opening, 'open').catch((err) => { dbPromise = null; throw err; });
    }
    return dbPromise;
}

// onabort as well as onerror: an aborted transaction reports through neither the
// request's error nor its success, and would otherwise leave the caller waiting.
async function idbGet(key) {
    const db = await idbOpen();
    return idbWithin(new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        tx.onabort = () => reject(tx.error || new Error('IndexedDB read aborted'));
    }), 'read');
}

async function idbPut(key, value) {
    const db = await idbOpen();
    return idbWithin(new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('IndexedDB write aborted'));
    }), 'write');
}

async function idbDelete(key) {
    const db = await idbOpen();
    return idbWithin(new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('IndexedDB delete aborted'));
    }), 'delete');
}

// --- Storage backend (Ken, July 30 2026) ---
//
// Two backends behind ONE seam. Everything below this block — readFile, writeFile,
// getSettingsDir, getConversationsDir, appendErrorFile and every caller of them —
// is backend-agnostic and was NOT changed, because the Origin Private File System
// exposes the same FileSystemDirectoryHandle / FileSystemFileHandle interfaces as
// the File System Access API. Only acquiring the root differs.
//
//   FOLDER — File System Access. A real folder the user picked and can open,
//            copy from, and back up by hand. Windows/desktop. Unchanged.
//   DEVICE — OPFS, the browser's private per-origin filesystem. iPad/iOS, where
//            showDirectoryPicker() does not exist. Invisible to the user, which
//            is exactly why Export/Import (data-transfer.js) had to be built.
//
// SELECTION IS BY CAPABILITY, NEVER BY PLATFORM SNIFFING. That is not fastidiousness:
// iPadOS Safari reports itself as "Macintosh; Intel Mac OS X" by default, so a
// user-agent test for "iPad" MISSES the one browser the app has to work in
// (measured July 30 2026). Feature detection cannot be fooled that way.
//
// DEVICE is used ONLY when the picker is unavailable. On a desktop that has the
// picker but no folder chosen yet, we do NOT silently fall back to OPFS — that
// would quietly divert a Windows user's data into invisible storage instead of
// prompting them for a folder, which is a regression, not a fallback.
export const BACKEND = { NONE: 'none', FOLDER: 'folder', DEVICE: 'device' };
let backend = BACKEND.NONE;

function supportsFolderPicker() {
    return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

function supportsDeviceStorage() {
    return !!(navigator.storage && typeof navigator.storage.getDirectory === 'function');
}

// Point the seam at a root and invalidate anything cached from the previous one.
function setRoot(handle, kind) {
    const changed = handle !== dirHandle;
    dirHandle = handle;
    backend = handle ? kind : BACKEND.NONE;
    conversationDirHandle = null;   // cached from the OLD root — must not leak across
    // The conversation in progress follows the folder (CR-288). Its file handle pointed
    // into the old folder, so the rest of the conversation went on being written there.
    // It is written WHOLE into the new folder - starting a new file there would split
    // the conversation - and nothing more goes to the old one.
    if (changed && currentLogData && currentLogName) {
        currentLogHandle = null;
        if (handle) moveLogToNewRoot();
    }
}

async function moveLogToNewRoot() {
    try {
        const dir = await getConversationsDir();
        if (!dir || !currentLogData || !currentLogName) return;
        currentLogHandle = await dir.getFileHandle(currentLogName, { create: true });
        await flushLog();
    } catch { /* the next write tries again through the usual path */ }
}

export function getStorageBackend() {
    return backend;
}

// True where the user picks and can see their own folder. The UI uses this to
// decide whether to offer "Choose Folder" at all — on a tablet there is nothing
// to pick, so offering it would be an invitation to a dead end.
export function supportsUserChosenFolder() {
    return supportsFolderPicker();
}

/*
 * CAN THE APP ACTUALLY SAVE? (Ken, November 23 2026.)
 *
 * ⚠ ON AN iPAD RUNNING iPadOS 18.4 IT COULD NOT, AND SETTINGS SAID THE DATA WAS SAFE.
 * Safari there offers the browser's private storage but not the way of writing into a
 * file (createWritable), so every save created an EMPTY file and then failed. The next
 * launch found nine empty files, reported each as damaged, and turned the conversation
 * pane red - while Settings > Where Your Data Is Kept said "Your data is safe on this
 * device", because that line only ever asked whether the browser had promised not to
 * erase the storage, never whether anything could be written into it.
 *
 * So checkCanSave() writes a small file, reads it back and deletes it. It runs on the
 * device's storage BEFORE that storage is adopted, so a browser that cannot write never
 * gets a root and never leaves empty files behind (the app then works as it does with
 * no folder chosen), and again whenever a folder is connected or chosen. Its answer is
 * what Settings and the problem report show. A promise not to erase is worth nothing
 * if nothing was saved. It asks the real file it made whether it can be written,
 * rather than asking the browser in general, so the answer is about this storage.
 */
const SAVE_CHECK_FILE = '.conversant-save-check';
let saveCheck = null;   // { ok, reason, detail, at } - null until a check has run

/** The last save check: null if none has run, else { ok, reason, detail, at }.
 * reason is 'ok', 'browser-cannot-write', 'write-failed' or 'read-back-differed'. */
export function lastSaveCheck() { return saveCheck; }

function noteSaveCheck(ok, reason, detail = '') {
    saveCheck = { ok, reason, detail: asciiForLog(String(detail || '')).slice(0, 160), at: new Date().toISOString() };
    return saveCheck;
}

/* The save check with a time limit, for the paths that reconnect a folder at Start or
 * when one is chosen (Ken, November 24 2026). It writes, reads and deletes a file in
 * the user's folder, and a folder in OneDrive or Google Drive can take a long time to
 * answer, or not answer at all. Past the limit the caller carries on and the check
 * finishes in the background: the answer is left as "not known yet" rather than
 * "cannot save", because a slow folder is not a broken one and the start screen must
 * not raise the could-not-save card on a guess. */
const SAVE_CHECK_LIMIT_MS = 5000;
async function checkCanSaveWithin(root = dirHandle) {
    let t;
    const limit = new Promise((resolve) => { t = setTimeout(() => resolve('timed-out'), SAVE_CHECK_LIMIT_MS); });
    const result = await Promise.race([checkCanSave(root), limit]).finally(() => clearTimeout(t));
    if (result === 'timed-out') {
        noteFolder('save-check-slow');
        try { logError('storage', `save check had not finished after ${SAVE_CHECK_LIMIT_MS}ms`, null, { quiet: true }); } catch { /* best-effort */ }
        return saveCheck;
    }
    return result;
}

export async function checkCanSave(root = dirHandle) {
    if (!root) return saveCheck;   // nothing to check; keep any earlier finding
    const probe = `save check ${Date.now()}`;
    try {
        const fh = await root.getFileHandle(SAVE_CHECK_FILE, { create: true });
        if (typeof fh.createWritable !== 'function') {
            return noteSaveCheck(false, 'browser-cannot-write', 'createWritable is not available');
        }
        const w = await fh.createWritable();
        await w.write(probe);
        await w.close();
        const back = await (await fh.getFile()).text();
        if (back !== probe) return noteSaveCheck(false, 'read-back-differed', `wrote ${probe.length} characters, read ${back.length}`);
        return noteSaveCheck(true, 'ok');
    } catch (err) {
        return noteSaveCheck(false, 'write-failed', `${(err && err.name) || 'Error'}: ${(err && err.message) || ''}`);
    } finally {
        try { await root.removeEntry(SAVE_CHECK_FILE); } catch { /* already gone, or never made */ }
    }
}

// Adopt the browser's private per-origin filesystem as the data folder.
async function useDeviceStorage() {
    if (!supportsDeviceStorage()) return false;
    try {
        const root = await navigator.storage.getDirectory();
        // A browser that cannot write a file is not given a root at all: adopting one
        // only fills it with empty files that read back as damaged on the next launch.
        const check = await checkCanSave(root);
        if (check && check.reason === 'browser-cannot-write') return false;
        setRoot(root, BACKEND.DEVICE);
        await ensureDataSubfolders();
        return true;
    } catch {
        return false;
    }
}

// True while the browser's folder-permission dialog is up and we are waiting for
// the user to answer it. Callers that put a deadline on a storage call must NOT
// count this as a hang: the app is not stuck, it is asking a question, and the
// user is entitled to take as long as they like to answer it. FSA permission does
// not survive a browser restart, so this prompt appears at nearly every session
// start — without this flag a slow (i.e. normal) answer logs a false error.
let permissionPromptOpen = false;
export function isAwaitingPermission() { return permissionPromptOpen && !permissionUnanswered; }

/*
 * Chrome 158 stopped answering about Ken's remembered folder (November 24 2026). On his
 * PC queryPermission AND requestPermission on the stored handle never settled - no
 * answer, no error, no permission box - while the folder itself opened instantly in
 * Windows and the browser's own storage worked. Start waited on that answer with no
 * limit, and so did the launch-screen report link, so both looked dead.
 *
 * queryPermission is a question the browser answers at once from what it already
 * knows; it shows nothing to the user. So no answer within a few seconds means the
 * browser cannot answer, not that somebody is reading a dialog. When that happens the
 * folder is treated as not available this session: the request from the Start tap is
 * no longer waited for (it would never come), and isAwaitingPermission() stops holding
 * the start-up deadline open. Start then carries on and offers the reconnect card,
 * whose way out ("choose the folder again in Settings") gives Chrome a fresh handle.
 */
const PERMISSION_QUERY_LIMIT_MS = 3000;
let permissionUnanswered = false;
async function queryPermissionWithin(handle, why) {
    let t;
    const limit = new Promise((resolve) => { t = setTimeout(() => resolve('no-answer'), PERMISSION_QUERY_LIMIT_MS); });
    let perm;
    try { perm = await Promise.race([handle.queryPermission({ mode: 'readwrite' }), limit]); }
    finally { clearTimeout(t); }
    if (perm === 'no-answer') {
        if (!permissionUnanswered) {
            try { logError('folder', `the browser did not answer whether the data folder may be used (${why})`, null, { quiet: true }); } catch { /* best-effort */ }
        }
        permissionUnanswered = true;
        noteFolder('query-no-answer:' + why);
    } else {
        permissionUnanswered = false;
    }
    return perm;
}

// Is a folder REMEMBERED, whether or not we currently have permission to read it?
// The two are different questions and the difference is the whole point of the
// reconnect flow: hasDataFolder() answers "can I write right now", this answers
// "does the user already have a folder that just needs letting back in".
export async function hasRememberedFolder() {
    if (!supportsFolderPicker()) return false;
    try { return !!(await idbGet(DIR_HANDLE_KEY)); } catch { return false; }
}

// The remembered folder, read at page load so it is IN HAND before the user taps
// anything. Nothing is requested here — this is only the lookup, which is the step
// that used to push the permission request past its deadline (see below).
let primedHandle = null;
// What the reconnect actually did, in order, so a problem report can say why it
// failed instead of leaving it to be guessed at. Two rounds were spent theorizing
// about this because nothing anywhere recorded which step did not happen.
const folderTrace = [];
function noteFolder(step) { if (folderTrace.length < 20) folderTrace.push(step); }
export function folderReconnectTrace() { return folderTrace.join(' > '); }

const priming = (async () => {
    if (!supportsFolderPicker()) { noteFolder('no-picker'); return; }
    try {
        primedHandle = await idbGet(DIR_HANDLE_KEY);
        noteFolder(primedHandle ? 'primed' : 'primed-none');
    } catch (err) {
        primedHandle = null;
        noteFolder('primed-failed:' + (err && err.name || 'unknown'));
    }
})();

/*
 * Will pressing Start make the device ask to let Conversant back into the data folder?
 * True only when a folder is remembered and its permission is back at "ask" - Android,
 * every launch; Windows keeps the permission, so false there. Asks nothing: the lookup
 * and queryPermission need no tap. Used to warn a switch user beforehand, because the
 * device's own question is outside the page and the switch scan cannot reach it
 * (Ken, November 15 2026).
 */
export async function folderWillAsk() {
    try { await priming; } catch { /* decide on what we have */ }
    if (!primedHandle || typeof primedHandle.queryPermission !== 'function') return false;
    try { return (await queryPermissionWithin(primedHandle, 'will-ask')) === 'prompt'; }
    catch { return false; }
}

// A permission request started from a user gesture, awaited later by
// restoreDataFolder. Cleared once consumed so a stale answer is never reused.
let pendingPermission = null;

/*
 * Ask for the folder back RIGHT NOW, from a live user gesture.
 *
 * ⚠ MUST be called synchronously from the gesture handler, with NO await before it.
 * A permission request is only granted while the browser still counts a tap as
 * recent, and the first await in an async handler ends that — the same rule that
 * puts requestAppFullscreen at the top of handleStart.
 *
 * Why this exists: Android does not retain folder permission between launches
 * (measured, including as an INSTALLED app — see below), so it must be asked for at
 * every start. The request used to run several awaits into the Start sequence, was
 * refused outright for want of a recent tap, and needed a card with a button of its
 * own to supply one. Starting it here spends the Start tap the user has already
 * made, so Android costs the same number of taps as Windows. The card remains as
 * the fallback for anything this does not cover.
 *
 * Returns nothing useful — restoreDataFolder awaits the result and re-checks the
 * authoritative queryPermission afterwards.
 */
export function requestFolderPermissionNow() {
    if (!supportsFolderPicker()) { noteFolder('tap:no-picker'); return; }
    if (!primedHandle) { noteFolder('tap:not-primed'); return; }
    try {
        permissionPromptOpen = true;
        noteFolder('tap:asking' + (navigator.userActivation
            ? (navigator.userActivation.isActive ? ':activation-live' : ':activation-GONE') : ''));
        pendingPermission = primedHandle.requestPermission({ mode: 'readwrite' })
            .then((r) => { noteFolder('tap:answered:' + r); return r; })
            .finally(() => { permissionPromptOpen = false; });
        // Nothing may reject onto the microtask queue unhandled: the caller does not
        // await this, and an unhandled rejection here surfaces to the user as a
        // start-up failure.
        pendingPermission.catch(() => { /* answered by queryPermission below */ });
    } catch (err) {
        noteFolder('tap:threw:' + (err && err.name || 'unknown'));
        permissionPromptOpen = false;
        pendingPermission = null;
    }
}

// The restore currently running, if any. Exposed so the pre-start chain can wait for
// an answer instead of asking while it is still being worked out - see settleRestore.
let restoreInFlight = null;

/*
 * Wait for a restore that is already running to finish, up to `graceMs`.
 *
 * Resolves when the restore settles, or when the grace period runs out, whichever is
 * first - and NEVER rejects, because every caller is deciding what to show the user
 * and must be able to carry on regardless. Resolves immediately when nothing is
 * running, which is the Windows case and the second-Start case.
 */
export function settleRestore(graceMs) {
    if (!restoreInFlight) return Promise.resolve();
    // The losing timer is cleared: Promise.race does not cancel it, which is the same
    // shape as the old false "storage warm-up did not finish" error (CR-220).
    let t;
    return Promise.race([
        restoreInFlight.catch(() => {}),
        new Promise((res) => { t = setTimeout(res, graceMs); }),
    ]).finally(() => clearTimeout(t));
}

/* Can the data folder be reconnected with NO permission prompt? True for the device's
 * private storage, and for a remembered folder the browser still lets us into. The
 * launch-screen problem report uses this to read the user's history without risking
 * a prompt (CR-036). */
export async function folderReadableWithoutPrompt() {
    if (!supportsFolderPicker()) return true;
    try {
        const stored = await idbGet(DIR_HANDLE_KEY);
        if (!stored) return false;
        return (await queryPermissionWithin(stored, 'report')) === 'granted';
    } catch { return false; }
}

export async function restoreDataFolder() {
    // Track this attempt so settleRestore can wait for it. Wrapping the existing body
    // rather than restructuring it keeps the one code path the card and the Start tap
    // share - the path that is known to work - exactly as it is.
    const attempt = restoreDataFolderInner();
    restoreInFlight = attempt;
    try { return await attempt; }
    finally { if (restoreInFlight === attempt) restoreInFlight = null; }
}

async function restoreDataFolderInner() {
    // Desktop: re-acquire the folder the user picked previously. Unchanged.
    if (supportsFolderPicker()) {
        let stored = null;
        try { stored = await idbGet(DIR_HANDLE_KEY); } catch { /* IDB unavailable */ }
        if (!stored) return false;
        try {
            let perm = await queryPermissionWithin(stored, 'restore');
            // The browser cannot answer about this folder at all (Chrome 158 on Ken's
            // PC, November 24 2026). Waiting for the Start tap's request, or asking
            // again, would wait forever too, so stop here: the handle is kept, and the
            // reconnect card offers the way out.
            if (perm === 'no-answer') {
                permissionPromptOpen = false;
                pendingPermission = null;
                return false;
            }
            // A request already started from the Start tap: wait for the user's
            // answer, then ask queryPermission again rather than trusting what the
            // request returned. queryPermission is the authoritative check and it is
            // asked of THIS handle, so it cannot matter that the request was made
            // against the separately-read primed one.
            noteFolder('restore:query:' + perm);
            if (perm !== 'granted' && pendingPermission) {
                try { await pendingPermission; } catch { noteFolder('restore:tap-request-rejected'); }
                pendingPermission = null;
                try {
                    perm = await queryPermissionWithin(stored, 'requery');
                    noteFolder('restore:requery:' + perm);
                } catch { /* keep the earlier answer */ }
            }
            if (perm !== 'granted') {
                permissionPromptOpen = true;
                // Asking for permission is only allowed while the browser still counts
                // a user tap as recent. This runs several awaits into the Start
                // sequence, by which time it may not — and then the REQUEST throws.
                // That is not the folder being gone, so it must not be treated as
                // such: the caller offers the user a reconnect button, whose click is
                // a fresh tap, and this same function then succeeds (Ken, Android
                // tablet and phone, August 31 2026 — every launch).
                try { perm = await stored.requestPermission({ mode: 'readwrite' }); }
                catch { perm = 'prompt'; }
                finally { permissionPromptOpen = false; }
            }
            if (perm === 'granted') {
                setRoot(stored, BACKEND.FOLDER);
                await ensureDataSubfolders();
                noteFolder('connected');
                await checkCanSaveWithin();
                return true;
            }
            noteFolder('not-granted:' + perm);
        } catch { /* fall through — the handle is KEPT; see below */ }
        // The handle is deliberately NOT deleted on any failure here. It used to be,
        // and on Android that erased the user's folder on every single launch: the
        // permission request threw, the catch fired, and the app forgot a folder that
        // was sitting there intact — so the user had to browse for it again rather
        // than tap "allow". Forgetting is a one-way loss, a failure to connect is not,
        // and a folder that is genuinely gone costs only a reconnect card the user can
        // dismiss. Settings > "Forget this folder" is how a handle is deliberately
        // dropped, and it should stay the only way.
        return false;
    }
    // No picker (iPad): there is nothing for the user to choose, so adopt device
    // storage automatically and silently. Storage should simply work.
    return await useDeviceStorage();
}

export async function pickDataFolder() {
    if (supportsFolderPicker()) {
        const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
        permissionUnanswered = false;   // a freshly chosen folder is a fresh question
        await idbPut(DIR_HANDLE_KEY, handle);   // permissions attach to this handle
        primedHandle = handle;                  // so the next Start can ask about THIS folder
        setRoot(handle, BACKEND.FOLDER);
        await ensureDataSubfolders();
        await checkCanSaveWithin();
        return dirHandle;
    }
    // Called on a platform with no picker: adopt device storage rather than
    // throwing an unhandled TypeError at the click handler.
    if (await useDeviceStorage()) return dirHandle;
    throw new Error('This browser cannot store data on the device.');
}

export async function clearDataFolder() {
    // Only meaningful for a user-chosen folder: it forgets the handle, it does not
    // delete anything. There is no equivalent for device storage — "forgetting" the
    // private filesystem would strand the data with no way back to it — so this is
    // deliberately a no-op there.
    if (backend === BACKEND.DEVICE) return;
    setRoot(null, BACKEND.NONE);
    primedHandle = null;
    pendingPermission = null;
    await idbDelete(DIR_HANDLE_KEY);
}

export function hasDataFolder() {
    return dirHandle !== null;
}

export function getDataFolderName() {
    if (!dirHandle) return null;
    return backend === BACKEND.DEVICE ? 'On this device' : dirHandle.name;
}

// --- Storage durability ---
// Measured on an iPad July 30 2026: persist() is GRANTED to a Home Screen app and
// DENIED in a browser tab, in every browser, with or without a bookmark. A denied
// origin is swept after seven days without user interaction, so on a tablet this
// is the difference between data that survives a hospital stay and data that does
// not. The result must therefore be surfaced to the user, not swallowed.
export async function requestPersistentStorage() {
    if (!(navigator.storage && typeof navigator.storage.persist === 'function')) return false;
    try {
        return await navigator.storage.persist();
    } catch {
        return false;
    }
}

export async function getStorageStatus() {
    const status = {
        backend,
        supported: !!(navigator.storage && navigator.storage.persisted),
        persisted: false,
        quotaMB: null,
        usageMB: null,
    };
    if (navigator.storage && typeof navigator.storage.persisted === 'function') {
        try { status.persisted = await navigator.storage.persisted(); } catch { /* leave false */ }
    }
    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
        try {
            const est = await navigator.storage.estimate();
            if (est.quota) status.quotaMB = Math.round(est.quota / 1048576);
            if (est.usage !== undefined) status.usageMB = Math.round((est.usage / 1048576) * 100) / 100;
        } catch { /* leave null */ }
    }
    return status;
}

// --- File read/write via the data folder ---

/*
 * Read a data file for syncing, and say WHY when there is nothing (CR-097). readFile
 * answers null for every failure, and the sync functions took null to mean "no file
 * yet" and wrote the browser's copy over it - so a OneDrive file not yet downloaded, or
 * caught mid-sync, was replaced by an older or empty copy. Only a file that genuinely
 * does not exist is 'missing'; anything else is 'unreadable', and the caller leaves the
 * file alone. 'ok' carries the parsed contents.
 */
export async function readPortableFile(filename) {
    if (!dirHandle) return { state: 'missing', data: null };
    let text;
    try {
        const fileHandle = await dirHandle.getFileHandle(filename);
        const file = await fileHandle.getFile();
        text = await file.text();
    } catch (err) {
        const notFound = err && (err.name === 'NotFoundError' || /NotFound/.test(String(err.message || '')));
        if (notFound) return { state: 'missing', data: null };
        logError('data folder', `${filename} could not be read, so it was left as it is`);
        return { state: 'unreadable', data: null };
    }
    // ⚠ AN EMPTY FILE IN THE DEVICE'S OWN STORAGE IS A SAVE THAT NEVER HAPPENED (Ken's
    // iPad mini, November 23 2026). On iPadOS 18 every save created the file and then
    // failed to write it, leaving nine empty files; after the update to 27 the app could
    // save again but still read those, reported each as damaged and washed the transcript
    // red, and "left it as it is" meant the browser copy was never written back. Treated
    // as missing, the sync writes the browser copy into it, which is the real data.
    // ONLY on the device's own storage: a 0-byte file in a OneDrive folder may be one
    // still downloading (CR-097), and replacing that would lose the real file.
    if (text === '' && backend === BACKEND.DEVICE) return { state: 'missing', data: null };
    try {
        return { state: 'ok', data: JSON.parse(text) };
    } catch {
        logError('data folder', `${filename} is not complete or not valid, so it was left as it is`);
        return { state: 'unreadable', data: null };
    }
}

export async function readFile(filename) {
    if (!dirHandle) return null;
    try {
        const fileHandle = await dirHandle.getFileHandle(filename);
        const file = await fileHandle.getFile();
        return await file.text();
    } catch {
        return null;
    }
}

export async function writeFile(filename, content) {
    if (!dirHandle) return;
    const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
}

// --- API key (localStorage — per-machine, instant access) ---

function loadSettings() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
        return {};
    }
}

function saveSettings(settings) {
    // Every bundle passes through here - an ordinary change, a named profile, an
    // imported backup, a restored one - so this is the one place a removed
    // setting can be carried forward without a route being missed.
    settings = migrateBundle(settings);
    // A full browser store must not throw out of here (CR-094): this runs inside the
    // AI reply (the usage count), the paid voice, the listening audio and every Settings
    // change, and a throw there cost the user a reply that had already arrived. Not
    // logged through logError, which also writes here and could recurse.
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        return true;
    } catch (err) {
        try { console.error('[settings] could not save', err); } catch { /* ignore */ }
        return false;
    }
}

// --- Named settings profiles (data folder) ---
// Save the whole settings bundle under a name and re-apply it later — a repeatable
// baseline for on-device test runs, and the seed of cross-device transfer (Ken,
// July 2026). A profile is stored as settings/<name>.json in the data folder, so it
// is portable and survives clearing site data. Machine-local secrets/counters are
// deliberately EXCLUDED so they never travel in a possibly cloud-synced folder and
// so loading a profile can't clobber them: the API key (SEC-6 — plaintext key must
// not be written to the folder), the token-usage counters, and lastSeenVersion.
const SETTINGS_DIR = 'settings';
// 'activeSettingsProfile' is a machine-local pointer to which saved profile is
// currently in effect (for the picker to reflect after a reload) — it must NOT be
// captured into a profile file (a profile can't "own" which profile is active) and
// must be preserved across a load, so it lives in the excluded set alongside the
// secrets/counters.
// `deepgramKey` sits here with `apiKey` for the same reason (SEC-6): a key must
// never be written to a data folder that may be cloud-synced, nor carried in a
// backup file the user might send someone. Both are re-entered per device.
// `installId`, `weeklySendLastAt` and `weeklyInfoHash` join the excluded set for
// the same class of reason as `activeSettingsProfile`: they describe THIS
// installation, not the person. A profile loaded onto a second device must not
// clone the first device's identity or make it think it has already reported this
// week.
//
// (!) `testerName` IS EXCLUDED, REVERSING THE AUGUST 7 2026 DECISION that it should
// follow the tester because it identifies the person. It does not behave that way in
// practice, and the reversal is Ken's (September 4 2026) after he described the field
// sequence that breaks it: set the UI up, save a profile, THEN type the tester name,
// and later reload that profile to undo a bad setting. The reload silently blanks the
// name, because a profile replaces the whole bundle with what it happens to carry —
// and the tester never looks, because they set it once and assume it stuck.
//
// (!) THE WORSE CASE, AND IT IS THE ONE THAT DECIDED THIS: a name in a BACKUP is not
// blanked, it is INHERITED. Measured in Ken's own folder — two backups an hour apart
// carrying 'Ken - Laptop' and 'Ken - Desktop'. Restoring the older one onto the desktop
// makes that machine report under the laptop's name, and handing a starter backup to a
// new tester makes their device report as Ken. A wrong name is worse than a missing one
// because a missing one announces itself: '(not set)' is visible in the Sheet and gets
// chased, while a plausible wrong name is never questioned and quietly corrupts the very
// data the beta exists to produce.
//
// The cost is one field retyped when a person sets up a second device, and it is not
// really a cost: Ken's own devices are named 'Ken - Laptop' and 'Ken - Desktop', so the
// name is in practice a property of the DEVICE, which is exactly what this list holds.
// ⚠ ONE LIST OF SECRETS, READ BY BOTH THE EXCLUSION AND THE REDACTION BELOW.
// They used to name 'apiKey' and 'deepgramKey' separately, in two places, so adding a
// third service meant two edits and forgetting either one leaks a key — into a
// cloud-synced folder, or into a problem report that gets mailed around. Neither
// failure shows up anywhere: the app works perfectly with a key in a backup file.
// A new credential goes in here and is covered by both.
// ⚠ EVERY SERVICE KEY BELONGS HERE, and adding a service means adding its key in the
// SAME change. This list is what keeps a key out of a settings profile, out of an
// export, out of a backup and out of a problem report - four separate paths that all
// read it - so a key omitted here is a key that quietly travels to somebody's cloud
// drive. The catalog services (OpenAI, Google Cloud, ElevenLabs) were added September 8
// 2026; their model and voice choices are NOT secret and travel normally, exactly as
// Azure's region does.
export const SECRET_KEYS = ['apiKey', 'deepgramKey', 'azureKey',
                            'openaiKey', 'googleKey', 'elevenlabsKey'];

const PROFILE_EXCLUDE = [...SECRET_KEYS, 'usageInputTokens', 'usageOutputTokens', 'usageCacheWriteTokens', 'usageCacheReadTokens', 'usageSttSeconds', 'usageTtsCharacters', 'usageSince', 'lastSeenVersion', 'activeSettingsProfile', 'installId', 'testerName', 'weeklySendLastAt', 'weeklyInfoHash', 'weeklyEndpoint', 'weeklyErrorMark',
    // This device's user's consent to automatic reports (CR-075). A profile or a backup
    // must never turn it back on.
    'weeklySendEnabled',
    // That this device's user has read the "Before you use Conversant" notes. A profile or
    // backup given to somebody else must not skip the notes for them.
    'beforeYouUseUnderstood',
    // The switch keys and whether the mouse buttons act as switches describe the switch
    // interface plugged into THIS device (Switch Access Design, issue 9): how the user
    // likes scanning to behave travels, the keys stay. The touch settings remembered
    // while switches are on stay too, since they are put back on this device.
    'switchKeys', 'mouseSwitches', 'switchTouchSettings'];

// --- Settings that arrive in a FILE (security review, October 25 2026) ---
//
// A backup or a saved profile is a file, and a file can be damaged, hand-edited or made
// by somebody else. The Settings screen can only produce sensible values; a file can
// carry anything. Most settings are already put right where they are read (a layout id,
// a button size), but a few were not, and one of those is dangerous: a silence period
// that is negative or a word makes the app ask the AI after every scrap of speech the
// recognizer delivers - many paid requests per sentence, with nothing on screen to say so.
//
// So every setting in a file is checked against what the app can use. One that fails
// is NOT applied - this device's own value is kept - and its name is handed back so the
// user is told rather than left to find out. The readers of the timing settings use the
// same checks, so a bad value that reached storage by any other route is ignored too.
//
// ⚠ A SETTING WITH NO RULE PASSES, SIZE PERMITTING. The rules cover the settings a bad
// value can hurt and the ones whose values are easy to state; everything else is
// already normalized where it is read. Refusing every key without a rule would quietly
// drop a setting a newer version added - the failure the import design exists to avoid.
// The size limit still applies to every key, so a file cannot fill the browser's storage
// with one enormous value and leave the app unable to save its settings.
const numberIn = (min, max) => (v) => {
    if (typeof v === 'string' && v.trim() === '') return false;
    if (typeof v !== 'number' && typeof v !== 'string') return false;
    const n = Number(v);
    return Number.isFinite(n) && n >= min && n <= max;
};
const wholeIn = (min, max) => (v) => numberIn(min, max)(v) && Number.isInteger(Number(v));
const isBoolean = (v) => typeof v === 'boolean';
const MAX_SETTING_CHARS = 20000;   // any one setting, as stored
const MAX_SETTING_STRING = 500;    // a plain text setting: ids, names of choices
const MAX_SPOKEN_WORDS = 1000;
const MAX_SPOKEN_WORD_CHARS = 200;

const SETTING_RULES = {
    silenceThreshold:    { label: 'Silence period', check: numberIn(0, 10) },
    initialDelay:        { label: 'Initial delay (placeholders)', check: numberIn(0, 60) },
    subsequentDelay:     { label: 'Subsequent delay (placeholders)', check: numberIn(0.01, 120) },
    maxPlaceholders:     { label: 'Maximum per turn (placeholders)', check: wholeIn(-1, 50) },
    placeholderEaseOff:  { label: 'Wait longer each exchange', check: numberIn(0, 30) },
    doubleTapMs:         { label: 'Time allowed between the two taps', check: numberIn(100, 5000) },
    choiceChipMax:       { label: 'Most choice buttons in the Express Panel', check: wholeIn(0, 4) },
    justListeningHold:   { label: 'Keep options up when just listening', check: numberIn(2, 60) },
    responsesPerCategory: { label: 'Suggestions per category', check: wholeIn(1, 2) },
    buttonGapPos:        { label: 'Button spacing', check: numberIn(0, 100) },
    buttonGapMm:         { label: 'Button spacing', check: numberIn(0, 5) },
    buttonSizePos:       { label: 'Button size', check: numberIn(0, 100) },
    appMarginPos:        { label: 'Screen edge margin', check: numberIn(0, 100) },
    dockSepPos:          { label: 'Keyboard separation', check: numberIn(0, 100) },
    transcriptSepPos:    { label: 'Transcript separation', check: numberIn(0, 100) },
    responseFontScale:   { label: 'Text size: the full response', check: numberIn(0.6, 2) },
    hintFontScale:       { label: 'Text size: the short version', check: numberIn(0.6, 2) },
    transcriptFontScale: { label: 'Text size: conversation', check: numberIn(0.6, 2) },
    composerFontScale:   { label: 'Text size: "In my own words"', check: numberIn(0.6, 2) },
    expressFontScale:    { label: 'Text size: Express Panel', check: numberIn(0.6, 2) },
    settingsFontScale:   { label: 'Text size: Settings panel', check: numberIn(0.6, 2) },
    autoRelisten:        { label: 'Resume listening automatically', check: isBoolean },
    listenChime:         { label: 'Play a chime when listening starts', check: isBoolean },
    noSaveDefault:       { label: 'Do not save my conversations', check: isBoolean },
    fullscreen:          { label: 'Use the whole screen', check: isBoolean },
    layoutUnlocked:      { label: 'Layout borders unlocked', check: isBoolean },
    showNoveltyVoices:   { label: "Show this device's joke voices", check: isBoolean },
    switchCount:         { label: 'Number of switches', check: wholeIn(0, 3) },
    switchOn:            { label: 'Use switches', check: isBoolean },
    switchScan:          { label: 'Switch access settings', check: (v) => !!v && typeof v === 'object' && !Array.isArray(v) },
    convLayout:          { label: 'Screen layout', check: (v) => !!v && typeof v === 'object' && !Array.isArray(v) },
    screenScale:         { label: 'Your tablet (for millimeters)', check: isValidScreenChoice },
    spokenWords:         { label: 'Words the voice gets wrong', check: (v) => Array.isArray(v)
        && v.length <= MAX_SPOKEN_WORDS
        && v.every((w) => w && typeof w === 'object'
            && String(w.word ?? '').length <= MAX_SPOKEN_WORD_CHARS
            && String(w.say ?? '').length <= MAX_SPOKEN_WORD_CHARS) },
};

/** Can the app use this value for this setting? */
export function settingValueOk(key, value) {
    if (value === undefined) return true;
    let size;
    try { size = JSON.stringify(value)?.length ?? 0; } catch { return false; }
    // The words list has its own, larger limit (a long list of short entries).
    if (key !== 'spokenWords' && size > MAX_SETTING_CHARS) return false;
    const rule = SETTING_RULES[key];
    if (rule) return value === null || rule.check(value);
    if (typeof value === 'string') return value.length <= MAX_SETTING_STRING;
    return true;
}

function settingLabel(key) {
    return (SETTING_RULES[key] && SETTING_RULES[key].label) || 'A setting this version of the app does not use';
}

/**
 * Split settings from a file into the ones that can be applied and the ones that
 * cannot. Pure. Returns { ok, rejected: [{ key, label }] }.
 */
export function checkIncomingSettings(incoming) {
    const ok = {};
    const rejected = [];
    for (const [k, v] of Object.entries(incoming || {})) {
        if (settingValueOk(k, v)) ok[k] = v;
        else rejected.push({ key: k, label: settingLabel(k) });
    }
    return { ok, rejected };
}

// The two settings that are PRIVACY choices rather than preferences, so a file that
// would change them says so before it is applied. Automatic reporting, the third, never
// travels at all (CR-075). Each value is described as it will read on the card.
const PRIVACY_SETTINGS = {
    noSaveDefault: {
        fallback: false,
        describe: (v) => (v
            ? 'Conversations would NOT be saved unless you choose to save one'
            : 'Conversations would be SAVED unless you choose not to save one'),
    },
    listenChime: {
        fallback: true,
        describe: (v) => (v
            ? 'A chime WOULD play when listening starts, so the other person knows'
            : 'NO chime would play when listening starts, so the other person is not told'),
    },
};

/**
 * Which privacy choices applying these settings would change on this device, as
 * sentences for the confirmation card. An absent key counts as its default, because
 * applying a file REPLACES the settings rather than merging into them. A value that
 * fails its check is not counted: it will not be applied.
 */
export function privacyChanges(incoming) {
    const current = loadSettings();
    const out = [];
    for (const [k, p] of Object.entries(PRIVACY_SETTINGS)) {
        const raw = (incoming && k in incoming) ? incoming[k] : p.fallback;
        if (!settingValueOk(k, raw)) continue;
        const next = raw ?? p.fallback;
        const now = current[k] ?? p.fallback;
        if (next !== now) out.push(p.describe(next));
    }
    return out;
}

// The settings bundle with both API keys replaced by a presence marker, for a
// problem report (Ken, August 7 2026). The redaction lives HERE rather than in
// diagnostics.js deliberately: this module owns the keys, so the raw bundle is
// never handed out at all and no caller can forget. A report gets pasted into
// messages and mailed around, which is exactly the exposure SEC-6 exists for — and
// knowing whether a key is SET is the diagnostic value, never the key itself.
export function reportableSettings() {
    const out = {};
    for (const [k, v] of Object.entries(loadSettings())) {
        out[k] = SECRET_KEYS.includes(k)
            ? (v ? '(set - not included)' : '(not set)')
            : v;
    }
    return out;
}

// Which saved profile is currently in effect (machine-local; '' when none / custom
// unsaved settings). Set when a profile is saved or loaded; cleared if that profile
// is deleted. Lets the picker show the active profile after a reload instead of
// defaulting to the first name alphabetically.
export function loadActiveSettingsProfile() {
    return loadSettings().activeSettingsProfile || '';
}
export function saveActiveSettingsProfile(name) {
    const s = loadSettings();
    s.activeSettingsProfile = name || '';
    saveSettings(s);
}

// Filesystem-safe profile name — no path separators, bounded length. Used as-is for
// the <name>.json filename and shown in the picker.
//
// ⚠ PARENTHESES ARE ALLOWED (Ken, September 9 2026) because an import renames a
// clashing profile to "Ken iPad (2)". Stripping them turned that into "Ken iPad 2",
// which reads like a name the user chose rather than one the app had to invent. They
// are legal in a filename on every platform this app runs on.
function sanitizeProfileName(name) {
    return String(name || '').trim().replace(/[^A-Za-z0-9 _\-()]/g, '').replace(/\s+/g, ' ').slice(0, 60);
}

// The file an EXISTING profile lives in (CR-154). A profile copied into the folder
// can be named with characters the app would not have used ("José", "Mom's tablet"),
// and the list shows it by its real name, so Load, Update and Delete must find it by
// that name too. Only a newly typed name is cleaned up.
async function existingProfileFile(dir, name) {
    const raw = String(name || '').trim();
    if (raw && !/[\\/]/.test(raw)) {
        try { await dir.getFileHandle(`${raw}.json`); return `${raw}.json`; } catch { /* not that name */ }
    }
    return `${sanitizeProfileName(name)}.json`;
}

async function getSettingsDir(create) {
    if (!dirHandle) return null;
    try {
        return await dirHandle.getDirectoryHandle(SETTINGS_DIR, { create: !!create });
    } catch {
        return null;
    }
}

// The portable subset of the current settings (everything except the excluded
// machine-local keys).
function exportSettingsBundle() {
    const s = loadSettings();
    const out = {};
    for (const k of Object.keys(s)) {
        if (!PROFILE_EXCLUDE.includes(k)) out[k] = s[k];
    }
    return out;
}

// Write the current settings as settings/<name>.json. Returns the cleaned name.
// Throws with a user-facing message if there's no name or no data folder.
export async function saveSettingsProfile(name) {
    const clean = sanitizeProfileName(name);
    if (!clean) throw new Error('Please enter a profile name.');
    const dir = await getSettingsDir(true);
    if (!dir) throw new Error('Choose a data folder first.');
    const payload = {
        name: clean,
        savedAt: new Date().toISOString(),
        version: appVersion,
        // Which kind of device it was saved on, so loading it elsewhere can leave the
        // device-bound settings alone, as restoring a backup does (CR-067).
        device: platform.deviceSignature(),
        settings: exportSettingsBundle(),
    };
    // Updating a profile that already exists writes to ITS file, whatever it is called.
    const fh = await dir.getFileHandle(await existingProfileFile(dir, name), { create: true });
    const w = await fh.createWritable();
    await w.write(JSON.stringify(payload, null, 2));
    await w.close();
    return clean;
}

// Names of the saved profiles (sorted), or [] if no folder / none saved.
export async function listSettingsProfiles() {
    const dir = await getSettingsDir(false);
    if (!dir) return [];
    const names = [];
    try {
        for await (const [entryName, handle] of dir.entries()) {
            if (handle.kind === 'file' && entryName.toLowerCase().endsWith('.json')) {
                names.push(entryName.slice(0, -5));
            }
        }
    } catch { /* ignore */ }
    names.sort((a, b) => a.localeCompare(b));
    return names;
}

export async function settingsProfileExists(name) {
    const clean = sanitizeProfileName(name);
    const raw = String(name || '').trim();
    if (!clean && !raw) return false;
    // The listed name as it is, or the cleaned-up form of a newly typed one (CR-154).
    return (await listSettingsProfiles()).some((n) =>
        n.toLowerCase() === raw.toLowerCase() || n.toLowerCase() === clean.toLowerCase());
}

// Apply a saved profile: replace the whole settings bundle with the profile's,
// PRESERVING the excluded machine-local keys (API key, usage, lastSeenVersion).
// This is a full replace (not a merge) of the portable keys, so the profile's
// state is reproduced exactly — a key absent from the profile reverts to its
// default. The caller reloads the app so every setting re-applies as at startup.
async function readProfilePayload(name) {
    const dir = await getSettingsDir(false);
    if (!dir) throw new Error('Choose a data folder first.');
    try {
        const fh = await dir.getFileHandle(await existingProfileFile(dir, name));
        const file = await fh.getFile();
        return JSON.parse(await file.text());
    } catch {
        throw new Error('Could not read that profile.');
    }
}

/**
 * What loading a profile would do that the user should hear about BEFORE it is loaded
 * (security review, October 25 2026): settings in it the app cannot use, and privacy
 * choices it would change. A profile is a file in the data folder, so it may have been
 * edited or put there by somebody else. Changes nothing.
 * Returns { rejected: [{ key, label }], privacy: [sentence] }.
 */
export async function inspectSettingsProfile(name) {
    const payload = await readProfilePayload(name);
    const incoming = (payload && payload.settings) || {};
    const keep = {};
    for (const [k, v] of Object.entries(incoming)) if (!PROFILE_EXCLUDE.includes(k)) keep[k] = v;
    return { rejected: checkIncomingSettings(keep).rejected, privacy: privacyChanges(keep) };
}

export async function applySettingsProfile(name) {
    const clean = sanitizeProfileName(name);
    const payload = await readProfilePayload(name);
    const incoming = (payload && payload.settings) || {};
    const current = loadSettings();
    const merged = {};
    for (const k of PROFILE_EXCLUDE) {
        if (current[k] !== undefined) merged[k] = current[k];
    }
    // ⚠ A PROFILE SAVED ON ANOTHER KIND OF DEVICE leaves the device-bound settings as
    // they are here - how the app hears, the keyboard type, full screen, the screen
    // edge margin - exactly as a backup restore does. Loading one used to bring them
    // all over and could leave an iPad unable to hear (CR-067). A profile with no
    // device stamp (saved before this) is applied whole, as it always was.
    const held = [];
    let keepHere = () => false;
    if (payload && payload.device) {
        const cmp = platform.compareDevice(payload.device, platform.deviceSignature());
        keepHere = (k) => (!cmp.sameOs && platform.OS_BOUND[k]) || (!cmp.sameScreen && platform.SCREEN_BOUND[k]);
    }
    for (const k of Object.keys(incoming)) {
        if (PROFILE_EXCLUDE.includes(k)) continue;
        // A value the app cannot use keeps this device's own (October 25 2026).
        if (keepHere(k) || !settingValueOk(k, incoming[k])) { held.push(k); continue; }
        merged[k] = incoming[k];
    }
    for (const k of held) if (current[k] !== undefined) merged[k] = current[k];
    // A bound setting the PROFILE never had is kept as well, for the same reason as a
    // backup restore: otherwise loading an older profile drops this device's layout.
    if (payload && payload.device) {
        for (const k of [...Object.keys(platform.OS_BOUND), ...Object.keys(platform.SCREEN_BOUND)]) {
            if (keepHere(k) && !(k in incoming) && current[k] !== undefined) merged[k] = current[k];
        }
    }
    saveSettings(merged);
    return clean;
}

// --- Profiles in a settings backup (Ken, September 9 2026) ---
//
// *"include every profile in the settings backup including what profile is current
// so that profile can automatically be loaded when the settings file is imported."*
//
// WHY IT MATTERED: a settings backup used to carry only the settings in EFFECT, so
// saved profiles were in neither backup. On a computer that is survivable, because
// they are files in the data folder and a folder copy takes them. On an iPad the
// data folder is invisible and evictable, so the profiles somebody set up once were
// the one thing with no way out of the device at all.
//
// ⚠ THE KEY FILTER IS APPLIED AGAIN HERE, ON BOTH SIDES, even though every profile
// this app writes went through exportSettingsBundle() already and cannot contain a
// key. A profile is a FILE, and a file can be hand-edited or arrive from somewhere
// else - so the export re-filters rather than trusting what is on disk, and the
// import re-filters rather than trusting the file. Same both-ends rule as
// getPortableSettings / applyPortableSettings, and for the same reason: the
// guarantee must not depend on every writer having been careful.
export async function exportSettingsProfiles() {
    const out = [];
    for (const name of await listSettingsProfiles()) {
        const dir = await getSettingsDir(false);
        if (!dir) break;
        try {
            const fh = await dir.getFileHandle(`${name}.json`);
            const payload = JSON.parse(await (await fh.getFile()).text());
            const settings = {};
            for (const [k, v] of Object.entries((payload && payload.settings) || {})) {
                if (!PROFILE_EXCLUDE.includes(k)) settings[k] = v;
            }
            out.push({ name, savedAt: payload?.savedAt || '', version: payload?.version || '', device: payload?.device || null, settings });
        } catch { /* skip an unreadable profile rather than failing the whole export */ }
    }
    return out;
}

// Write profiles back. Returns [{ requested, written }] for each one that landed;
// [] where there is no data folder to write them into, which the caller must REPORT
// rather than swallow - the user would otherwise believe their profiles came back.
//
// ⚠ A NAME COLLISION RENAMES THE INCOMING ONE, IT DOES NOT OVERWRITE (Ken,
// September 9 2026): *"append a '(n)' to the settings name and continue."* The first
// build overwrote silently, which walked straight past the safeguard the app already
// has everywhere else - saving over a profile by hand puts up the red "Overwrite that
// profile?" card - and destroyed a named configuration the user had built. Renaming
// loses nothing and needs no question, so an import stays one decision.
//
// ⚠ THE FREE NAME IS SOUGHT AGAINST THE FOLDER AS IT GROWS, so two profiles in the
// same file sharing a name also separate rather than one silently eating the other.
export async function importSettingsProfiles(profiles) {
    if (!Array.isArray(profiles) || !profiles.length) return [];
    const dir = await getSettingsDir(true);
    if (!dir) return [];
    const taken = new Set((await listSettingsProfiles()).map((n) => n.toLowerCase()));
    const written = [];
    for (const p of profiles) {
        const wanted = sanitizeProfileName(p && p.name);
        if (!wanted) continue;
        // "Ken iPad" -> "Ken iPad (2)" -> "Ken iPad (3)" ... The existing one is
        // effectively (1), so the first copy is (2).
        let clean = wanted;
        for (let n = 2; taken.has(clean.toLowerCase()); n++) clean = `${wanted} (${n})`;
        taken.add(clean.toLowerCase());
        const settings = {};
        for (const [k, v] of Object.entries((p && p.settings) || {})) {
            if (!PROFILE_EXCLUDE.includes(k)) settings[k] = v;
        }
        try {
            const fh = await dir.getFileHandle(`${clean}.json`, { create: true });
            const w = await fh.createWritable();
            await w.write(JSON.stringify({
                name: clean,
                savedAt: p.savedAt || new Date().toISOString(),
                version: p.version || appVersion,
                ...(p.device ? { device: p.device } : {}),
                settings,
            }, null, 2));
            await w.close();
            written.push({ requested: wanted, written: clean });
        } catch { /* one bad profile must not abandon the rest */ }
    }
    return written;
}

// Has the user changed anything since they last saved the profile they are on?
// Returns { name, differs } — name is '' when no profile is current, in which case
// there is nothing to offer to update.
//
// ⚠ COMPARED KEY BY KEY ON A SORTED LIST, not by JSON.stringify of each object: two
// bundles holding identical values in a different insertion order stringify
// differently, and this would then claim unsaved changes on every single export.
export async function activeProfileUnsaved() {
    const name = loadActiveSettingsProfile();
    if (!name) return { name: '', differs: false };
    const dir = await getSettingsDir(false);
    if (!dir) return { name, differs: false };
    let saved;
    try {
        const fh = await dir.getFileHandle(await existingProfileFile(dir, name));
        saved = JSON.parse(await (await fh.getFile()).text());
    } catch {
        return { name, differs: false };     // no file to be out of step with
    }
    // Compared like with like (CR-178): the live bundle has been through the setting
    // migrations and lacks the device-only keys, so the saved side is put through the
    // same, or an older profile would read as changed forever.
    const a = migrateBundle({ ...((saved && saved.settings) || {}) });
    for (const k of PROFILE_EXCLUDE) delete a[k];
    const b = exportSettingsBundle();
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
    const differs = keys.some((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
    return { name, differs };
}

export async function deleteSettingsProfile(name) {
    const clean = sanitizeProfileName(name);
    const dir = await getSettingsDir(false);
    if (!dir) return;
    try { await dir.removeEntry(await existingProfileFile(dir, name)); } catch { /* already gone */ }
}

// --- Backup / transfer seams (July 2026) ---
// Used by data-transfer.js to build and restore a complete export package. These
// exist because on iPad the data folder is OPFS — invisible to the user — so the
// "copy worldview.json between machines" flow (v0.2.25) has no equivalent and
// backup/transfer/ownership all have to become an explicit feature. The same
// package is what cross-device transfer has always needed on Windows too.

// The portable settings, with machine-local secrets/counters excluded — the SAME
// exclusion the named-profile feature uses, so an exported backup can never carry
// the plaintext API key (SEC-6).
export function getPortableSettings() {
    return exportSettingsBundle();
}

// Replace the portable settings from an imported bundle, PRESERVING this machine's
// excluded keys (API key, usage counters, lastSeenVersion, active profile) exactly
// as applySettingsProfile does — importing someone's backup must not wipe the key
// they just typed in on this device.
// Returns the settings that could not be used ([{ key, label }]) - each one keeps this
// device's own value rather than falling back to the default - so the caller can say so.
export function applyPortableSettings(incoming) {
    const current = loadSettings();
    const { ok, rejected } = checkIncomingSettings(incoming);
    const refused = rejected.filter((r) => !PROFILE_EXCLUDE.includes(r.key));
    const merged = {};
    for (const k of PROFILE_EXCLUDE) {
        if (current[k] !== undefined) merged[k] = current[k];
    }
    for (const k of Object.keys(ok)) {
        if (!PROFILE_EXCLUDE.includes(k)) merged[k] = ok[k];
    }
    for (const r of refused) {
        if (current[r.key] !== undefined) merged[r.key] = current[r.key];
    }
    saveSettings(merged);
    return refused;
}

// --- Backups inside the data folder (Ken, July 31 2026) ---
//
// WHY: an export used to leave by the browser's download path only, so on Windows
// a backup of the data folder landed in Downloads — beside everything else the
// browser has ever fetched, and nowhere near the data it backs up. Where the user
// picked a real folder, the backup belongs IN it: that is the place they already
// know, already sync, and already copy between machines.
//
// This does NOT replace the download path. On a tablet the data folder is OPFS and
// invisible, so writing a backup there would be writing it into the very storage
// the backup exists to survive — the share sheet stays the only way out. Hence the
// branch is on hasVisibleDataFolder(), not on platform.
//
// Being in the same folder means this protects against in-app mistakes (a Restart,
// a reset, a bad import), not against losing the folder. Copying it somewhere else
// is still the user's job — but now it is a file they can see in order to copy.
const BACKUP_DIR = 'backups';
const CONVERSATIONS_DIR = 'conversations';
// The clips behind Express Panel sound buttons (Ken, September 14 2026), one file per
// button, named by express-audio.audioFileName.
const AUDIO_DIR = 'audio';

/* THE THREE SUBFOLDERS ARE CREATED WHEN THE FOLDER IS CONNECTED, not when something
 * first needs one (Ken, August 31 2026).
 *
 * They used to appear on first use, which meant a freshly chosen folder looked empty
 * and `backups` in particular might not exist for weeks. Ken's reason for changing it
 * is about MOVING A FILE BETWEEN DEVICES: copying a settings profile or a backup
 * across should mean dropping it into a folder that is already sitting there and then
 * pressing Load - not hunting for somewhere to put it, or having to guess the name.
 * An empty folder is the instruction.
 *
 * (!) IT RUNS ON EVERY CONNECTION, NOT ONLY ON THE FIRST PICK, and that is the half
 * that matters in practice: every existing device already has its folder chosen, so
 * creating these only at pick time would never reach any of them. Creating a folder
 * that is already there costs nothing and is the same call either way.
 *
 * Failure is deliberately silent. A folder granted read-only, or holding a FILE of
 * the same name, must not stop the app connecting to it - the app worked without
 * these folders before and still does. */
// The documents behind topics: one folder, each document kept once, that topics point
// to. See source-material.js. Named "documents" to match "My Documents" on screen (Ken,
// November 26 2026); it was "sources" until then, and moveOldDocumentsFolder() moves
// an older folder's files across.
const SOURCES_DIR = 'documents';
const OLD_SOURCES_DIR = 'sources';
const DATA_SUBFOLDERS = [SETTINGS_DIR, CONVERSATIONS_DIR, BACKUP_DIR, AUDIO_DIR, SOURCES_DIR];

async function ensureDataSubfolders() {
    if (!dirHandle) return;
    for (const name of DATA_SUBFOLDERS) {
        try { await dirHandle.getDirectoryHandle(name, { create: true }); }
        catch { /* read-only, or a file of that name is in the way - not fatal */ }
    }
    try { await moveOldDocumentsFolder(); }
    catch (err) { logError('storage', 'moving the documents folder: ' + ((err && err.message) || err), null, { quiet: true }); }
}

/*
 * Move the files of an older "sources" folder into "documents" (November 26 2026).
 * A browser cannot rename a folder, so each file is COPIED, the copy is read back and
 * its size checked, and only then is the old file deleted. A failure part-way leaves
 * the old file where it was, and the next connection tries again, so nothing is lost.
 *
 * A file already in "documents" under the same name is never overwritten: another
 * device on a newer version may have put it there. The list of documents (index.json)
 * is the exception, because both lists can hold real documents: the entries the new
 * list lacks are added to it. It is handled LAST, so a document is never listed before
 * its file has arrived. The old folder is removed once it is empty.
 *
 * ⚠ AN EMPTY FILE IN "documents" IS NOT ONE THAT ARRIVED (December 28 2026). Making a file
 * creates it empty before anything is written, so an app closed at that moment left an
 * empty one behind. The next connection saw the name, took it as done and moved the list
 * across, and the app read that document as blank from then on while the real text sat in
 * the old folder. So an empty file is copied again, a copy that fails is taken away, and a
 * document whose file has not arrived is left off the new list and stays on the old one.
 */
export async function moveOldDocumentsFolder() {
    if (!dirHandle) return { moved: 0, kept: 0 };
    let oldDir;
    try { oldDir = await dirHandle.getDirectoryHandle(OLD_SOURCES_DIR); } catch { return { moved: 0, kept: 0 }; }
    const newDir = await dirHandle.getDirectoryHandle(SOURCES_DIR, { create: true });
    let moved = 0, kept = 0;
    const names = [];
    for await (const [name, h] of oldDir.entries()) if (h.kind === 'file') names.push(name);
    const sizeOf = async (n) => { try { return (await (await newDir.getFileHandle(n)).getFile()).size; } catch { return -1; } };
    const notArrived = new Set();   // still only in the old folder; tried again next time

    for (const name of names.filter((n) => n !== 'index.json')) {
        let made = false;
        try {
            const file = await (await oldDir.getFileHandle(name)).getFile();
            const there = await sizeOf(name);
            if (there > 0 || (there === 0 && !file.size)) { kept++; continue; }
            made = true;
            const fh = await newDir.getFileHandle(name, { create: true });
            const w = await fh.createWritable();
            await w.write(file);
            await w.close();
            if ((await fh.getFile()).size !== file.size) throw new Error('the copy is not the same size');
        } catch (err) {
            notArrived.add(name);
            kept++;
            if (made) { try { await newDir.removeEntry(name); } catch { /* an empty one is copied again next time */ } }
            logError('storage', `moving the document file ${name}: ${(err && err.message) || err}`, null, { quiet: true });
            continue;
        }
        await oldDir.removeEntry(name);
        moved++;
    }

    if (names.includes('index.json')) {
        const oldText = await (await (await oldDir.getFileHandle('index.json')).getFile()).text();
        const read = (t) => { try { const j = JSON.parse(t); return Array.isArray(j) ? j : (j && Array.isArray(j.documents) ? j.documents : []); } catch { return null; } };
        const oldList = read(oldText);
        // No list yet, or the empty one an interrupted move left: start from nothing.
        // Otherwise both have a list, and the old one's documents the new lacks are added.
        const newList = (await sizeOf('index.json')) > 0
            ? read(await (await (await newDir.getFileHandle('index.json')).getFile()).text()) : [];
        let done = false;
        if (newList && oldList) {
            const ids = new Set(newList.map((d) => d && d.id));
            const arrived = oldList.filter((d) => d && !ids.has(d.id) && !notArrived.has(`${d.base}.txt`));
            const text = JSON.stringify({ version: 1, documents: newList.concat(arrived) }, null, 2);
            const fh = await newDir.getFileHandle('index.json', { create: true });
            const w = await fh.createWritable();
            await w.write(text);
            await w.close();
            done = !notArrived.size && (await (await fh.getFile()).text()) === text;
        }
        if (done) { await oldDir.removeEntry('index.json'); moved++; } else kept++;
    }

    let empty = true;
    for await (const _ of oldDir.entries()) { empty = false; break; }
    if (empty) { try { await dirHandle.removeEntry(OLD_SOURCES_DIR); } catch { /* leave it */ } }
    return { moved, kept };
}

// True only for a real folder the user picked and can open. DEVICE (OPFS) is a
// data folder for every other purpose but deliberately not for this one.
export function hasVisibleDataFolder() {
    return backend === BACKEND.FOLDER;
}

async function getBackupsDir(create) {
    if (!dirHandle) return null;
    try {
        return await dirHandle.getDirectoryHandle(BACKUP_DIR, { create: !!create });
    } catch {
        return null;
    }
}

// Never silently overwrite an existing backup: the suggested filename is only
// minute-resolution, so two exports a few seconds apart would collide, and the one
// thing a backup must never do is destroy an earlier backup.
async function freeName(dir, filename) {
    const dot = filename.lastIndexOf('.');
    const stem = dot > 0 ? filename.slice(0, dot) : filename;
    const ext = dot > 0 ? filename.slice(dot) : '';
    for (let n = 1; n < 100; n++) {
        const name = n === 1 ? filename : `${stem}-${n}${ext}`;
        try {
            await dir.getFileHandle(name);   // resolves => taken, try the next
        } catch {
            return name;                     // not found => free
        }
    }
    return `${stem}-${Date.now()}${ext}`;
}

// Write a backup into <data folder>/backups/. Returns the folder-relative path
// actually written, so the caller can tell the user where it went rather than
// claiming a filename it might not have used.
export async function saveBackup(filename, text) {
    const dir = await getBackupsDir(true);
    if (!dir) throw new Error('Choose a data folder first.');
    const name = await freeName(dir, filename);
    const fh = await dir.getFileHandle(name, { create: true });
    const w = await fh.createWritable();
    await w.write(text);
    await w.close();
    return `${BACKUP_DIR}/${name}`;
}

// The backups present in the folder, newest first. [{ name, savedAt, sizeKB }].
// Sorted by the file's own timestamp rather than its name so a file copied in from
// another machine still sorts sensibly.
export async function listBackups() {
    const dir = await getBackupsDir(false);
    if (!dir) return [];
    const out = [];
    try {
        for await (const [entryName, handle] of dir.entries()) {
            if (handle.kind !== 'file' || !entryName.toLowerCase().endsWith('.json')) continue;
            try {
                const file = await handle.getFile();
                out.push({
                    name: entryName,
                    savedAt: file.lastModified || 0,
                    sizeKB: Math.max(1, Math.round(file.size / 1024)),
                });
            } catch { /* skip an unreadable entry rather than failing the whole list */ }
        }
    } catch { /* no backups directory yet */ }
    // Newest first, tie-broken by name so two backups written in the same
    // millisecond still come out in a stable, repeatable order.
    out.sort((a, b) => (b.savedAt - a.savedAt) || b.name.localeCompare(a.name));
    return out;
}

/* The backups directory itself, for a file picker to open IN (Ken, September 9 2026:
 * "when I click import settings, the file open dialog should start in the backups
 * folder"). null where there is none.
 *
 * ⚠ THE CALLER MUST FETCH THIS BEFORE THE CLICK, NOT DURING IT. showOpenFilePicker
 * needs the browser to still count a tap as recent, and awaiting anything first spends
 * that - the same rule that governs the data-folder permission request and the
 * fullscreen request. So the handle is primed when the list renders and read
 * synchronously at click time.
 */
export async function getBackupsDirHandle() {
    return getBackupsDir(false);
}

export async function readBackup(name) {
    const dir = await getBackupsDir(false);
    if (!dir) return null;
    try {
        const fh = await dir.getFileHandle(name);
        return await (await fh.getFile()).text();
    } catch {
        return null;
    }
}

// --- Sound-button clips (Ken, September 14 2026) ---------------------------------
// Binary files, so they bypass readFile/writeFile, which are text. Without a data
// folder there is nowhere to keep one: a write throws with a message the editor shows,
// and a read returns null.

async function getAudioDir(create) {
    if (!dirHandle) return null;
    try {
        return await dirHandle.getDirectoryHandle(AUDIO_DIR, { create: !!create });
    } catch {
        return null;
    }
}

/* The audio folder itself, for a file picker to open IN (Ken, September 14 2026), like
 * getBackupsDirHandle. The caller must fetch it BEFORE the tap - see that function. */
export async function getAudioDirHandle() {
    return getAudioDir(true);
}

export async function writeAudioFile(name, blob) {
    const dir = await getAudioDir(true);
    if (!dir) throw new Error('Choose a data folder first. A sound needs somewhere to be kept.');
    const fh = await dir.getFileHandle(name, { create: true });
    const w = await fh.createWritable();
    await w.write(blob);
    await w.close();
    return true;
}

export async function readAudioFile(name) {
    const dir = await getAudioDir(false);
    if (!dir || !name) return null;
    try {
        return await (await dir.getFileHandle(name)).getFile();
    } catch {
        return null;
    }
}

export async function deleteAudioFile(name) {
    const dir = await getAudioDir(false);
    if (!dir || !name) return;
    try { await dir.removeEntry(name); } catch { /* already gone */ }
}

// Every clip in the folder, as [{ name, file }], for a backup.
export async function listAudioFiles() {
    const dir = await getAudioDir(false);
    if (!dir) return [];
    const out = [];
    try {
        for await (const [entryName, handle] of dir.entries()) {
            if (handle.kind !== 'file') continue;
            try {
                const fh = await dir.getFileHandle(entryName);
                out.push({ name: entryName, file: await fh.getFile() });
            } catch { /* skip an unreadable clip rather than failing the whole backup */ }
        }
    } catch { /* no audio folder yet */ }
    out.sort((a, b) => a.name.localeCompare(b.name));
    return out;
}

// --- Source material (Ken, November 9 2026) ----------------------------------------
// Plain file operations on <data folder>/documents/. What the files mean - the index, the
// text beside each original, the names - is source-material.js's business; this only
// reads and writes. Without a data folder there is nowhere to keep a document: a write
// throws with a message the screen shows, and a read returns null.

async function getSourcesDir(create) {
    if (!dirHandle) return null;
    try {
        return await dirHandle.getDirectoryHandle(SOURCES_DIR, { create: !!create });
    } catch {
        return null;
    }
}

/* The documents folder itself, for a file picker to open IN. Fetch it BEFORE the tap,
 * like getBackupsDirHandle. */
export async function getSourcesDirHandle() {
    return getSourcesDir(true);
}

// `content` is text or a Blob (an original PDF).
export async function writeSourceFile(name, content) {
    const dir = await getSourcesDir(true);
    if (!dir) throw new Error('Choose a data folder first. Documents need somewhere to be kept.');
    const fh = await dir.getFileHandle(name, { create: true });
    const w = await fh.createWritable();
    await w.write(content);
    await w.close();
    return true;
}

export async function readSourceFile(name) {
    const dir = await getSourcesDir(false);
    if (!dir || !name) return null;
    try {
        return await (await (await dir.getFileHandle(name)).getFile()).text();
    } catch {
        return null;
    }
}

/*
 * The same read, saying WHY there is no text: 'ok', 'missing' (no folder, or no such file
 * yet) or 'unreadable' (it is there and could not be read, or came back empty because a
 * cloud folder is still downloading it). The documents list is read this way, because a
 * list taken for missing gets written over - see readIndex in source-material.js. Empty
 * counts as missing on the device's own storage only, as in readPortableFile.
 */
export async function readSourceFileState(name) {
    if (!dirHandle || !name) return { state: 'missing', text: null };
    try {
        const dir = await dirHandle.getDirectoryHandle(SOURCES_DIR);
        const text = await (await (await dir.getFileHandle(name)).getFile()).text();
        if (text === '') return { state: backend === BACKEND.DEVICE ? 'missing' : 'unreadable', text: null };
        return { state: 'ok', text };
    } catch (err) {
        const notFound = err && (err.name === 'NotFoundError' || /NotFound/.test(String(err.message || '')));
        return { state: notFound ? 'missing' : 'unreadable', text: null };
    }
}

export async function sourceFileExists(name) {
    const dir = await getSourcesDir(false);
    if (!dir || !name) return false;
    try { await dir.getFileHandle(name); return true; } catch { return false; }
}

export async function deleteSourceFile(name) {
    const dir = await getSourcesDir(false);
    if (!dir || !name) return;
    try { await dir.removeEntry(name); } catch { /* already gone */ }
}

// A conversation's REVIEW file sits beside it, named for it (Conversation Review
// §13.2): `<id>.review.json`. It is never mistaken for a conversation - every reader of
// the folder goes through listConversationLogs, which sets these aside.
const REVIEW_SUFFIX = '.review.json';

// Every saved conversation, as [{ id, data, review? }]. Returns [] with no data folder.
// A conversation that has been reviewed carries its review file with it, so a backup
// moves both together and an import puts both back.
//
// `since` (a date) skips conversations started before it WITHOUT opening them: a
// conversation's file name begins with the date it started, so the list can be cut by
// name alone. That is what keeps a long history from slowing the Conversation Review
// list. The returned array then carries `older`, how many conversation files were
// skipped. A name that does not start with a date is always read.
const DATED_NAME = /^(\d{4}-\d{2}-\d{2})/;
export async function listConversationLogs({ since = null } = {}) {
    const dir = await getConversationsDir();
    if (!dir) return [];
    const out = [];
    const reviews = new Map();
    const cutoff = since ? new Date(since).toISOString().slice(0, 10) : null;
    let older = 0;
    try {
        for await (const [entryName, handle] of dir.entries()) {
            const lower = entryName.toLowerCase();
            if (handle.kind !== 'file' || !lower.endsWith('.json')) continue;
            const dated = cutoff && DATED_NAME.exec(entryName);
            if (dated && dated[1] < cutoff) {
                if (!lower.endsWith(REVIEW_SUFFIX)) older++;
                continue;
            }
            try {
                const file = await handle.getFile();
                const parsed = JSON.parse(await file.text());
                if (lower.endsWith(REVIEW_SUFFIX)) reviews.set(entryName.slice(0, -REVIEW_SUFFIX.length), parsed);
                else out.push({ id: entryName.slice(0, -5), data: parsed });
            } catch { /* skip an unreadable/corrupt log rather than failing the whole export */ }
        }
    } catch { /* ignore */ }
    for (const c of out) if (reviews.has(c.id)) c.review = reviews.get(c.id);
    out.sort((a, b) => a.id.localeCompare(b.id));
    if (cutoff) out.older = older;
    return out;
}

// Write one conversation log back during an import. Overwrites an existing file of
// the same id, which is intended: the id is a timestamp, so a collision means the
// same conversation. A review travelling with it is written beside it.
export async function writeConversationLog(id, data, review = null) {
    const dir = await getConversationsDir();
    if (!dir || !id) return false;
    try {
        const fh = await dir.getFileHandle(`${id}.json`, { create: true });
        const w = await fh.createWritable();
        await w.write(JSON.stringify(data, null, 2));
        await w.close();
        if (review && typeof review === 'object') await writeReview(id, review);
        return true;
    } catch {
        return false;
    }
}

// The review written beside a conversation, or null when it has never been reviewed.
export async function readReview(id) {
    if (!id) return null;
    const dir = await getConversationsDir();
    if (!dir) return null;
    try {
        const fh = await dir.getFileHandle(`${id}${REVIEW_SUFFIX}`);
        return JSON.parse(await (await fh.getFile()).text());
    } catch {
        return null;
    }
}

// ⚠ NEVER THE CONVERSATION FILE ITSELF. That file is the record of what happened, and a
// correction that edited it would destroy the evidence it was reporting (§6.4).
export async function writeReview(id, review) {
    if (!id) return false;
    const dir = await getConversationsDir();
    if (!dir) return false;
    try {
        const fh = await dir.getFileHandle(`${id}${REVIEW_SUFFIX}`, { create: true });
        const w = await fh.createWritable();
        await w.write(JSON.stringify(review, null, 2));
        await w.close();
        return true;
    } catch {
        return false;
    }
}

/*
 * A key as the service gave it. No service puts a space, a line break or a hidden
 * character in a key, but mail programs add them when they wrap a long one.
 *
 * ⚠ THE BOX DROPS A LINE BREAK AND NOTHING ELSE (a tester's iPad, November 28 2026).
 * So a key copied with a line break in it was SAVED correctly and then compared with
 * the uncleaned text: the app said it could not be saved and handed Test the broken
 * copy, which failed. Clean a key before it is saved, shown, compared or tested.
 */
export function cleanKey(text) {
    return String(text || '').replace(/[\s\u00AD\u200B-\u200D\u2060]+/g, '');
}

export function loadApiKey() {
    return loadSettings().apiKey || null;
}

export function saveApiKey(apiKey) {
    const settings = loadSettings();
    settings.apiKey = apiKey;
    saveSettings(settings);
}

// Which speech-recognition backend to use: 'builtin' (the browser's own, free) or
// 'deepgram' (paid, the user's own key). Default builtin — nobody should have to
// sign up for anything to try the app, and on Windows the built-in one works.
export function loadSttProvider() {
    const chosen = loadSettings().sttProvider;
    if (chosen) return normalizeProvider(chosen);
    // Android defaults to the paid transcription, because it is REQUIRED there (Ken,
    // August 31 2026): the built-in recognizer works but drops words and makes the
    // device play a tone at each of its many restarts. A default rather than a forced
    // value - the setting is still the user's, and a stored choice always wins - so
    // someone who has pasted a key gets the right behaviour without having to know
    // that a second setting also had to be changed.
    //
    // ⚠ ONLY WITH A KEY IN HAND. An earlier cut defaulted Android to deepgram
    // unconditionally, on the belief that stt.js falls back to the built-in recognizer
    // when the paid one cannot work. IT DOES NOT: that fallback covers a source that
    // cannot be CONSTRUCTED, and an empty key constructs perfectly well and then fails
    // at start with 'no-key' - which handleSourceError treats as fatal and switches
    // listening off. So the default would have left every Android user WITHOUT a key
    // unable to listen at all, which is far worse than the imperfect built-in
    // recognizer they have today.
    //
    // Azure is checked FIRST because it is the recommended service (CR-192), and it
    // needs a region as well as a key: without one it cannot start either. The
    // region is read WITHOUT the eastus fallback, which would make the check pass
    // for anyone with a key and no region.
    if (platform.isAndroid() && (loadAzureKey() || '').trim() && loadAzureRegionSetting().trim()) return 'azure';
    if (platform.isAndroid() && (loadDeepgramKey() || '').trim()) return 'deepgram';
    return 'builtin';
}

// ⚠ THE WHITELIST IS SHARED BY BOTH PROVIDER SETTINGS, and it exists because these
// two functions used to spell it out as `x === 'deepgram' ? 'deepgram' : 'builtin'`
// — which silently turns any value it does not recognize into the free one. Adding a
// third service without touching both lines would therefore have looked like the
// setting refusing to save, with nothing anywhere saying why. Adding a fourth now
// means adding it here, once.
// ⚠ A SERVICE MISSING FROM THIS LIST IS SILENTLY STORED AS 'builtin'. normalizeProvider
// below falls back rather than throwing, which is right for a corrupted setting and
// exactly wrong for a service somebody forgot to add: the radio button appears to work,
// the choice is discarded on save, and the app goes on using the free voice. Found that
// way when the catalog services were added, September 8 2026.
const SPEECH_PROVIDERS = ['builtin', 'deepgram', 'azure', 'google', 'elevenlabs'];

/*
 * OPENAI WAS REMOVED October 31 2026 (Ken). OpenAI retires every model its ordinary
 * speaking address accepts on January 6 2027, with only a live-session service as the
 * replacement, and paid hearing is needed on two setups only (Android and an installed
 * iPad), where Azure, Deepgram, Google and ElevenLabs each cover both halves with one
 * key. So it was dropped entirely rather than kept for hearing alone.
 *
 * A device that had chosen it is moved back to this device's own hearing and voice,
 * and its OpenAI key and choices are deleted, once, at start-up. `openaiKey` stays in
 * SECRET_KEYS on purpose: a settings bundle written before this release can still
 * carry it, and it must never leave the device in a profile, a backup or a report.
 * The loaders also refuse 'openai', because restoring an older profile or backup can
 * bring the choice back after the clean-up has run.
 */
const RETIRED_SERVICE_SETTINGS = ['openaiKey', 'openaiVoice', 'openaiPartnerVoice',
                                  'openaiTtsModel', 'openaiSttModel'];

/** Returns true when it changed something, so the caller can say so once. */
export function retireOpenAI() {
    const settings = loadSettings();
    let changed = false;
    for (const k of ['sttProvider', 'ttsProvider']) {
        if (settings[k] === 'openai') { settings[k] = 'builtin'; changed = true; }
    }
    for (const k of RETIRED_SERVICE_SETTINGS) {
        if (k in settings) { delete settings[k]; changed = true; }
    }
    if (changed) saveSettings(settings);
    return changed;
}

function normalizeProvider(provider) {
    return SPEECH_PROVIDERS.includes(provider) ? provider : 'builtin';
}

export function saveSttProvider(provider) {
    const settings = loadSettings();
    settings.sttProvider = normalizeProvider(provider);
    saveSettings(settings);
}

export function loadDeepgramKey() {
    return loadSettings().deepgramKey || null;
}

export function saveDeepgramKey(key) {
    const settings = loadSettings();
    settings.deepgramKey = key;
    saveSettings(settings);
}

// --- Azure Speech (Ken, September 6 2026) ------------------------------------
//
// A second paid service for both hearing and speaking. It needs TWO values, not one:
// Azure's hostnames are built from the region, so a perfectly good key aimed at the
// wrong region is refused exactly as a bad key would be. That is why the region is a
// stored setting with its own field rather than a constant — and why every error
// message quotes it back.
//
// `azureKey` is excluded from settings profiles and backups alongside `apiKey` and
// `deepgramKey` (SEC-6): a key must never be written into a folder that may be
// syncing to somebody's cloud drive. The REGION is not a secret and travels normally,
// so a restored profile keeps the right region and asks only for the key.
export function loadAzureKey() {
    return loadSettings().azureKey || null;
}

export function saveAzureKey(key) {
    const settings = loadSettings();
    settings.azureKey = key;
    saveSettings(settings);
}

/*
 * The catalog speech services (Google Cloud, ElevenLabs; OpenAI until October 31 2026).
 *
 * ONE PAIR OF ACCESSORS FOR ALL OF THEM rather than three pairs each: Ken expects more
 * services, and a hand-written pair per vendor is six more functions every time. The id
 * is the catalog id, so `googleKey` and `elevenlabsKey` are the stored names
 * and each is listed in SECRET_KEYS above.
 *
 * ⚠ THE KEY NAME IS BUILT FROM THE ID, so an id that is not in SECRET_KEYS would store a
 * key nothing excludes. loadServiceKey refuses an unknown id for exactly that reason -
 * failing loudly beats writing a key into a file that gets synced.
 */
const SERVICE_KEY_NAMES = { google: 'googleKey', elevenlabs: 'elevenlabsKey' };

function serviceKeyName(id) {
    const name = SERVICE_KEY_NAMES[id];
    if (!name) throw new Error('unknown speech service: ' + id);
    return name;
}

export function loadServiceKey(id) {
    return loadSettings()[serviceKeyName(id)] || null;
}

export function saveServiceKey(id, key) {
    const settings = loadSettings();
    settings[serviceKeyName(id)] = key;
    saveSettings(settings);
}

/** The chosen voice for a catalog service. Not secret; travels with a profile. */
export function loadServiceVoice(id) {
    return currentVoice(id, loadSettings()[id + 'Voice'] || null);
}

// ElevenLabs switched its old built-in voices off on December 31 2026, so a stored one is
// read as its named replacement. Done in the loader rather than once at start-up, because
// restoring an older profile or backup can bring a retired voice back.
function currentVoice(id, voice) {
    return id === 'elevenlabs' ? currentElevenLabsVoice(voice) : voice;
}

export function saveServiceVoice(id, voice) {
    const settings = loadSettings();
    settings[id + 'Voice'] = voice;
    saveSettings(settings);
}

/**
 * The Practice partner's voice at a catalog service. Empty means "Auto" — pick one
 * that is not the user's own — which is the state every service is put back into
 * whenever the user changes which service they speak with.
 */
export function loadServicePartnerVoice(id) {
    return currentVoice(id, loadSettings()[id + 'PartnerVoice'] || null);
}

export function saveServicePartnerVoice(id, voice) {
    const settings = loadSettings();
    settings[id + 'PartnerVoice'] = voice || null;
    saveSettings(settings);
}

// ⚠ TWO SETTINGS, ONE PER DIRECTION (CR-155). The same service names a speaking
// model and a hearing model that cannot be swapped (OpenAI's gpt-4o-mini-tts against
// gpt-4o-transcribe), and one shared key would send the one to the other.
/** The speaking model (OpenAI's tts model, ElevenLabs' model_id). */
export function loadServiceTtsModel(id) {
    return loadSettings()[id + 'TtsModel'] || null;
}
export function saveServiceTtsModel(id, model) {
    const settings = loadSettings();
    settings[id + 'TtsModel'] = model;
    saveSettings(settings);
}
/** The hearing model (OpenAI's transcribe model, Google's recognizer, ElevenLabs' scribe). */
export function loadServiceSttModel(id) {
    return loadSettings()[id + 'SttModel'] || null;
}
export function saveServiceSttModel(id, model) {
    const settings = loadSettings();
    settings[id + 'SttModel'] = model;
    saveSettings(settings);
}

export function loadAzureRegion() {
    return loadSettings().azureRegion || 'eastus';
}

/*
 * What the user actually entered, with NO fallback - for the Settings box and for
 * deciding whether Test is available (Ken, September 19 2026: Test "shouldn't be
 * possible until both boxes are populated"). loadAzureRegion() above keeps its
 * eastus fallback for the running app, so nothing that already works changes.
 *
 * ⚠ The box used to show "eastus" when nothing had been entered, which made it look
 * chosen when it was only assumed. The set-up link lets a user pick any region, and a
 * good key with the wrong region is refused exactly like a bad key.
 */
export function loadAzureRegionSetting() {
    return loadSettings().azureRegion || '';
}

/*
 * Accepts the forms a user is likely to paste: "eastus" (what the set-up link's
 * Outputs give), "East US", or Azure's display form "(US) East US". Azure's own
 * region names are lower case with no spaces.
 */
export function normalizeAzureRegion(region) {
    return (region || '').trim().replace(/^\([^)]*\)\s*/, '').replace(/\s+/g, '').toLowerCase();
}

export function saveAzureRegion(region) {
    const settings = loadSettings();
    settings.azureRegion = normalizeAzureRegion(region);
    saveSettings(settings);
}

/*
 * The Azure voice catalog, once fetched with the user's key.
 *
 * ⚠ ITS OWN localStorage KEY, DELIBERATELY NOT PART OF THE SETTINGS BUNDLE. Everything
 * in `aac_settings` travels into settings profiles and backups, and a few hundred
 * voice names is noise in a file whose job is to carry the user's choices — worse, a
 * profile made on one account would then hand another account a catalog that is not
 * theirs. This is a cache of what a service said, not a preference, so it stays on the
 * device that asked.
 *
 * Kept only so the picker is populated instantly on the next launch and still works
 * offline; a stale entry costs nothing, because the id the user chose keeps working
 * whether or not the list is current.
 */
const AZURE_CATALOG_KEY = 'aac_azure_voices';

export function loadAzureVoiceCatalog() {
    try {
        const raw = localStorage.getItem(AZURE_CATALOG_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed && parsed.voices) && parsed.voices.length ? parsed : null;
    } catch {
        return null;   // corrupt cache is the same as no cache: fetch again
    }
}

export function saveAzureVoiceCatalog(voices) {
    try {
        localStorage.setItem(AZURE_CATALOG_KEY, JSON.stringify({
            fetched: new Date().toISOString(),
            voices,
        }));
    } catch {
        /* out of room: the picker still works from what was fetched this session */
    }
}

export function clearAzureVoiceCatalog() {
    try { localStorage.removeItem(AZURE_CATALOG_KEY); } catch { /* nothing to clear */ }
}

/*
 * The same cache for a catalog service, keyed by its id.
 *
 * ⚠ IT IS NOT ONLY FOR THE PICKER, which is what the Azure one is for. "Auto" for the
 * Practice partner means "a voice from this service that is not the one you speak
 * with", and that has to be answerable OUTSIDE Settings, at the moment the partner
 * speaks. Without the cache the only list available there is the built-in starter one —
 * a single voice for ElevenLabs — so Auto would hand back the user's own voice and the
 * partner would sound exactly like them.
 */
export function loadServiceVoiceCatalog(id) {
    try {
        const raw = localStorage.getItem(`aac_${id}_voices`);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed && parsed.voices) || !parsed.voices.length) return null;
        // A list saved before December 18 2026 holds ElevenLabs' retired voices and none
        // of the replacements; ignore it so the picker uses the starter list until the
        // next fetch.
        if (id === 'elevenlabs' && parsed.voices.some((v) => v && ELEVENLABS_RETIRED[v.id])) return null;
        return parsed.voices;
    } catch {
        return null;
    }
}

/** Forget a service's cached voice list - its key changed to another account (CR-211). */
export function clearServiceVoiceCatalog(id) {
    try { localStorage.removeItem(`aac_${id}_voices`); } catch { /* nothing to clear */ }
}

export function saveServiceVoiceCatalog(id, voices) {
    try {
        localStorage.setItem(`aac_${id}_voices`,
            JSON.stringify({ fetched: new Date().toISOString(), voices }));
    } catch {
        /* out of room: the picker still works from what was fetched this session */
    }
}

// The Azure voice id (e.g. 'en-US-AvaMultilingualNeural'). Null means "use the
// default". Kept separate from the Aura voice rather than sharing one "paid voice"
// setting, so switching services back and forth does not lose the choice made in
// each — the ids have nothing in common and one cannot stand in for the other.
export function loadAzureVoice() {
    return loadSettings().azureVoice || null;
}

export function saveAzureVoice(voice) {
    const settings = loadSettings();
    settings.azureVoice = voice || null;
    saveSettings(settings);
}

// The Azure voice for the Practice Mode partner; null means "pick one that isn't the
// user's own".
export function loadAzurePartnerVoice() {
    return loadSettings().azurePartnerVoice || null;
}

export function saveAzurePartnerVoice(voice) {
    const settings = loadSettings();
    settings.azurePartnerVoice = voice || null;
    saveSettings(settings);
}

// Which voice to speak WITH: 'builtin' (the browser's own, free) or 'deepgram'
// (paid Aura, the user's own key — the same key as transcription). Default builtin
// for the same reason: nothing should require a signup to try, and on Windows the
// built-in voices are fine. It exists because on iPadOS they are not — the only
// ordinary en-US voice on offer there is Samantha, the rest being novelty voices or
// one-per-language minimum-quality voices, with no upgrade reachable from the web.
export function loadTtsProvider() {
    return normalizeProvider(loadSettings().ttsProvider || 'builtin');
}

export function saveTtsProvider(provider) {
    const settings = loadSettings();
    settings.ttsProvider = normalizeProvider(provider);
    saveSettings(settings);
}

// The Aura voice model id (e.g. 'aura-2-thalia-en'). Null means "use the default".
export function loadAuraVoice() {
    return loadSettings().auraVoice || null;
}

export function saveAuraVoice(model) {
    const settings = loadSettings();
    settings.auraVoice = model || null;
    saveSettings(settings);
}

// The Aura voice for the Practice Mode partner; null means "pick one that isn't
// the user's own".
export function loadAuraPartnerVoice() {
    return loadSettings().auraPartnerVoice || null;
}

export function saveAuraPartnerVoice(model) {
    const settings = loadSettings();
    settings.auraPartnerVoice = model || null;
    saveSettings(settings);
}

// Whether to list this device's novelty voices (Bahh, Boing, Zarvox…). Hidden by
// default: on an iPad they are 19 of 68 entries, and for someone choosing the voice
// they will speak as, they are a longer scroll rather than a wider choice. The
// setting exists so the hiding is reversible — someone may genuinely want Whisper.
export function loadShowNoveltyVoices() {
    return loadSettings().showNoveltyVoices === true;
}

export function saveShowNoveltyVoices(show) {
    const settings = loadSettings();
    settings.showNoveltyVoices = !!show;
    saveSettings(settings);
}

export function loadVoiceURI() {
    return loadSettings().voiceURI || null;
}

export function saveVoiceURI(voiceURI) {
    const settings = loadSettings();
    settings.voiceURI = voiceURI;
    saveSettings(settings);
}

// Default 0.5s (Ken, August 7 2026, was 2s): "err (at first) on the side of
// multiple roundtrips than on a delayed first trip." Every pause of this length
// fires a generation checkpoint, and since the July 10 2026 decision each one
// refines the SAME partner turn in place (latest-wins discards the superseded
// call), so a short period costs tokens rather than correctness.
// A stored value the app cannot use reads as the default (October 25 2026): a negative
// or non-numeric silence period would otherwise ask the AI after every scrap of speech.
function checkedNumber(key, v, dflt) {
    return v == null || !settingValueOk(key, v) ? dflt : Number(v);
}

export function loadSilenceThreshold() {
    return checkedNumber('silenceThreshold', loadSettings().silenceThreshold, 0.5);
}

export function saveSilenceThreshold(seconds) {
    const settings = loadSettings();
    settings.silenceThreshold = seconds;
    saveSettings(settings);
}

export function loadAutoRelisten() {
    return loadSettings().autoRelisten ?? false;
}

export function saveAutoRelisten(enabled) {
    const settings = loadSettings();
    settings.autoRelisten = enabled;
    saveSettings(settings);
}

// Start-of-listening chime — an audible cue for the communication partner that
// capture has begun (see chime.js). Default on. Machine-independent preference.
export function loadListenChime() {
    return loadSettings().listenChime ?? true;
}

export function saveListenChime(enabled) {
    const settings = loadSettings();
    settings.listenChime = enabled;
    saveSettings(settings);
}

// Practice Mode partner voice — the voice the AI communication partner speaks in,
// distinct from the user's own voice. Empty/null → auto-pick a different voice.
export function loadPartnerVoice() {
    return loadSettings().partnerVoiceURI || '';
}

export function savePartnerVoice(voiceURI) {
    const settings = loadSettings();
    settings.partnerVoiceURI = voiceURI || '';
    saveSettings(settings);
}

// 'physical' (use the attached keyboard) | 'onscreen' (the app's own keyboard).
// Default 'physical' — the primary Surface setup is the type cover in laptop
// position, where Windows shows no keyboard and the physical one is in use.
export function loadKeyboardMode() {
    return loadSettings().keyboardMode === 'onscreen' ? 'onscreen' : 'physical';
}

export function saveKeyboardMode(mode) {
    const settings = loadSettings();
    settings.keyboardMode = mode === 'onscreen' ? 'onscreen' : 'physical';
    saveSettings(settings);
}

// Which on-screen keyboard layout to use in each dock (ids from
// keyboard-layouts.js — side: S1..S10, bottom: B1..B11) and which side the
// side dock sits on ('left' | 'right'). Defaults: S1 / B11 / right.
//
// ⚠ THE BOTTOM DOCK DEFAULTS TO QWERTY (B11), NOT THE ALPHABET (Ken, September 7
// 2026), on a speech therapist's argument during the beta review: the people this
// app is for are overwhelmingly adults who typed on QWERTY for decades before an
// injury or an illness took their speech, so an alphabetical grid makes the fastest
// typists in the population slower. An alphabetical layout only wins for someone
// who has scanned or eye-pointed for years, and every alphabetical layout is still
// there to be chosen. The SIDE dock stays alphabetical (S1) because QWERTY does not
// fit it: the dock's width is derived from the layout's column count, so twelve
// columns would claim over half the screen to keep the keys usable -- see the note
// in keyboard-layouts.js.
// A layout removed on October 8 2026 resolves to the kept layout of the same shape,
// so somebody using one keeps the same Express Panel and keyguard (LAYOUT_ALIASES).
export function loadSideLayout() {
    return resolveLayoutId(loadSettings().sideLayout, 'S1');
}

export function saveSideLayout(id) {
    const settings = loadSettings();
    settings.sideLayout = id;
    saveSettings(settings);
}

export function loadBottomLayout() {
    return resolveLayoutId(loadSettings().bottomLayout, 'B11');
}

// How the response options are arranged (Ken, October 8 2026): 'row' (four across,
// New 4 to the right), 'grid' (two by two, New 4 to the right) or 'grid-below' (two
// by two, New 4 underneath). It used to follow the keyboard: two by two beside a side
// keyboard, one row above a bottom one. A tall phone needs two by two with the
// keyboard at the bottom, so it became its own setting. Unset means the old rule, so
// nobody's screen changes.
// Kept PER KEYBOARD POSITION, like the layout and the screen proportions, so changing
// where the keyboard sits brings that position's arrangement with it (Ken, October 8
// 2026). An older single value applies to both positions.
export const OPTIONS_ARRANGEMENTS = ['row', 'grid', 'grid-below'];
export function loadOptionsArrangement(dock = loadKeyboardDock()) {
    const v = loadSettings().optionsArrangement;
    const mine = v && typeof v === 'object' ? v[dock === 'side' ? 'side' : 'bottom'] : v;
    if (OPTIONS_ARRANGEMENTS.includes(mine)) return mine;
    return dock === 'side' ? 'grid' : 'row';
}
// Hold the screen upright or sideways, or let it turn (Ken, October 8 2026). See
// orientation-lock.js for which devices allow it.
export function loadScreenOrientation() {
    const v = loadSettings().screenOrientation;
    return v === 'portrait' || v === 'landscape' ? v : 'any';
}
export function saveScreenOrientation(v) {
    const settings = loadSettings();
    settings.screenOrientation = v === 'portrait' || v === 'landscape' ? v : 'any';
    saveSettings(settings);
}
export function saveOptionsArrangement(v, dock = loadKeyboardDock()) {
    const settings = loadSettings();
    const was = settings.optionsArrangement;
    const both = was && typeof was === 'object' ? { ...was }
        : OPTIONS_ARRANGEMENTS.includes(was) ? { bottom: was, side: was } : {};
    both[dock === 'side' ? 'side' : 'bottom'] = OPTIONS_ARRANGEMENTS.includes(v) ? v : 'row';
    settings.optionsArrangement = both;
    saveSettings(settings);
}

export function saveBottomLayout(id) {
    const settings = loadSettings();
    settings.bottomLayout = id;
    saveSettings(settings);
}

// Where the single on-screen keyboard docks, for EVERY typing context (Ken,
// June 21 2026 — replaces the old context-based side/bottom rule). 'side' pairs
// with sideDockPosition (left/right); 'bottom' is the full-width strip.
export function loadKeyboardDock() {
    return loadSettings().keyboardDock === 'side' ? 'side' : 'bottom';
}

export function saveKeyboardDock(dock) {
    const settings = loadSettings();
    settings.keyboardDock = dock === 'side' ? 'side' : 'bottom';
    saveSettings(settings);
}

export function loadSideDockPosition() {
    return loadSettings().sideDockPosition === 'left' ? 'left' : 'right';
}

export function saveSideDockPosition(pos) {
    const settings = loadSettings();
    settings.sideDockPosition = pos === 'left' ? 'left' : 'right';
    saveSettings(settings);
}

// How many response options to generate/show per category cell: 1 or 2 (max 2
// for now). 2 → each of the four slots offers two stacked alternatives.
export function loadResponsesPerCategory() {
    return Number(loadSettings().responsesPerCategory) === 2 ? 2 : 1;
}

export function saveResponsesPerCategory(n) {
    const settings = loadSettings();
    settings.responsesPerCategory = Number(n) === 2 ? 2 : 1;
    saveSettings(settings);
}

// --- What a response card shows ---
// The AI returns two forms of every suggestion: the FULL wording it will speak,
// and a short CONDENSED label. Which of them the card shows is the user's call,
// because the trade is theirs to make: the full wording is what actually gets
// said (no surprises), the condensed label is far faster to read, and reading
// speed is the whole reason this product exists.
//
//   'full'            full wording only
//   'condensed'       short label only
//   'both-full'       both, full wording the prominent one (default)
//   'both-condensed'  both, short label the prominent one
//
// SAFETY RULE, enforced in ui.js and not here: a card must never come up blank.
// Where a suggestion has no distinct short label -- the openers, wind-downs and
// goodbyes are their own labels -- the full wording is shown whatever this says.
const CARD_TEXT_MODES = ['full', 'condensed', 'both-full', 'both-condensed'];

export function loadCardTextMode() {
    const v = loadSettings().cardTextMode;
    return CARD_TEXT_MODES.includes(v) ? v : 'both-full';
}

export function saveCardTextMode(mode) {
    const settings = loadSettings();
    settings.cardTextMode = CARD_TEXT_MODES.includes(mode) ? mode : 'both-full';
    saveSettings(settings);
}

// --- Color scheme (Ken, September 3 2026) ---
// 'light'     Default -- the app as it has always looked
// 'bold'      Bold outlines: the same colors, boundaries drawn heavily
// 'hc-light'  High contrast, light: black on white, no tints
// 'dark'      Dark: light text on a near-black ground
// 'hc-dark'   High contrast, dark: white on black
// 'yellow'    Yellow on black
// 'cb'        Color-blind safe
//
// DEFAULT IS 'light', deliberately: a setting that changes how the app looks should
// not change it for somebody who has never touched it. Same call as full screen.
//
// THERE IS NO "MATCH MY DEVICE", and that is a decision rather than an omission.
// It is what most apps offer, and it would mean the app changing appearance on its
// own -- at sunset, on a schedule somebody else set, or when a supporter changes an
// OS setting for unrelated reasons. For a user who navigates by shape and position
// and cannot easily ask what happened, an interface that redecorates itself without
// being asked is worse than one that needs a trip to Settings. Reopen it only if a
// tester actually asks for it.
//
// The stored value is the same string used as the `data-theme` attribute and as the
// scheme's key in styles.css, so there is one name for a scheme and no mapping table
// to fall out of step. 'light' sets no attribute at all.
const COLOR_SCHEMES = ['light', 'bold', 'hc-light', 'dark', 'hc-dark', 'yellow', 'cb'];

export function loadColorScheme() {
    const v = loadSettings().colorScheme;
    return COLOR_SCHEMES.includes(v) ? v : 'light';
}

export function saveColorScheme(scheme) {
    const settings = loadSettings();
    settings.colorScheme = COLOR_SCHEMES.includes(scheme) ? scheme : 'light';
    saveSettings(settings);
}

// --- What the Command Bar buttons show (Ken, August 30 2026) ---
// 'icon'  each button shows only its glyph (the default, and what Rule 12 asks for)
// 'words' each button shows a one- or two-word label instead
//
// The accessible name stays the long, explanatory one in BOTH modes -- the short
// label is what fits on the face, not what the button is called. Geometry is
// identical either way: the Command Bar cells are equal-width flex children, so
// nothing moves and no keyguard hole shifts.
const COMMAND_LABEL_MODES = ['icon', 'words'];

export function loadCommandLabels() {
    const v = loadSettings().commandLabels;
    return COMMAND_LABEL_MODES.includes(v) ? v : 'icon';
}

export function saveCommandLabels(mode) {
    const settings = loadSettings();
    settings.commandLabels = COMMAND_LABEL_MODES.includes(mode) ? mode : 'icon';
    saveSettings(settings);
}

// --- Choice chips (Express Panel) ---
// The MOST chips to show at once when the partner offers a set of choices. They
// take cells only while a set is on offer and only as many as there are choices
// (Ken, July 2026), so this is a ceiling, not a reservation — it stops an unusually
// long list from pushing half the phrase panel off the end. 0 turns them off.

export function loadChoiceChipMax() {
    const n = Number(loadSettings().choiceChipMax);
    return Number.isFinite(n) && n >= 0 && n <= 4 ? Math.floor(n) : 4;
}

export function saveChoiceChipMax(n) {
    const settings = loadSettings();
    const v = Number(n);
    settings.choiceChipMax = Number.isFinite(v) && v >= 0 && v <= 4 ? Math.floor(v) : 4;
    saveSettings(settings);
}

// --- Just listening (Ken, December 7 2026) ---
// While the user is only overhearing other people, the shortest time, in seconds, a
// set of options stays on screen before a newer one replaces it. 8 is a tester's
// measured time to read and choose (7.8 seconds).
export const JUST_LISTENING_HOLDS = [4, 6, 8, 10, 15];
export function loadJustListeningHold() {
    const n = Number(loadSettings().justListeningHold);
    return JUST_LISTENING_HOLDS.includes(n) ? n : 8;
}
export function saveJustListeningHold(n) {
    const settings = loadSettings();
    const v = Number(n);
    settings.justListeningHold = JUST_LISTENING_HOLDS.includes(v) ? v : 8;
    saveSettings(settings);
}

// --- Express Panel tap behavior ---
// (The item list itself lives in the express-panel.js model — data folder +
// cache — not here.)

// Tap mode for speaking an Express Panel phrase: 'single' (speak on one tap) or
// 'double' (require a confirming second tap to guard against false hits — Rule 10).
export function loadExpressTapMode() {
    return loadSettings().expressTapMode === 'double' ? 'double' : 'single';
}

export function saveExpressTapMode(mode) {
    const settings = loadSettings();
    settings.expressTapMode = mode === 'double' ? 'double' : 'single';
    saveSettings(settings);
}

// What an Express Panel More button replaces (Ken, September 14 2026): 'band' shows
// the band's next entries in that band's own positions; 'panel' uses every position on
// the panel except the compose key. Default 'band', the smaller change.
// "Words the voice gets wrong" (Speech tab, Ken, October 9 2026): [{ word, say }]. Read
// by pronunciation.js on every utterance, so an edit applies to the next thing said.
export function loadSpokenWords() {
    const list = loadSettings().spokenWords;
    if (!Array.isArray(list)) return [];
    return list.filter((w) => w && typeof w === 'object')
        .map((w) => ({ word: String(w.word || ''), say: String(w.say || '') }));
}

export function saveSpokenWords(list) {
    const settings = loadSettings();
    settings.spokenWords = (Array.isArray(list) ? list : [])
        .map((w) => ({ word: String((w && w.word) || ''), say: String((w && w.say) || '') }));
    saveSettings(settings);
}

export function loadExpressMoreScope() {
    return loadSettings().expressMoreScope === 'panel' ? 'panel' : 'band';
}

export function saveExpressMoreScope(scope) {
    const settings = loadSettings();
    settings.expressMoreScope = scope === 'panel' ? 'panel' : 'band';
    saveSettings(settings);
}

// How the three kinds of Context button are told apart inside the band's shared
// background: 'color' (the left bar's hue alone), 'thick' (its width), 'side'
// (which edge it sits on) or 'shape' (a small mark before the label).
//
// A SETTING RATHER THAN A DECISION (Ken, August 23 2026). There is no best answer -
// only the person looking at the panel every day can settle it - and the same reason
// applies to the band shape below. What the therapists are choosing is the DEFAULT.
// 'shape' is that default: the bar's hue alone proved too weak (brown and olive are
// near neighbors at five pixels), thickness is a comparative cue so a button on its
// own says nothing, and a mark is what the app already uses to show a selected state.
export function loadContextMark() {
    const v = loadSettings().contextMark;
    return ['color', 'thick', 'side', 'shape'].includes(v) ? v : 'shape';
}

export function saveContextMark(mark) {
    const settings = loadSettings();
    settings.contextMark = ['color', 'thick', 'side', 'shape'].includes(mark) ? mark : 'shape';
    saveSettings(settings);
}

// The double-tap interval (ms) — how long the first tap stays "armed" waiting
// for the confirming second tap. Tunable to the user's motor control.
export function loadDoubleTapMs() {
    const v = Number(loadSettings().doubleTapMs);
    return Number.isFinite(v) && v > 0 ? v : 400;
}

export function saveDoubleTapMs(ms) {
    const settings = loadSettings();
    settings.doubleTapMs = Number(ms) || 400;
    saveSettings(settings);
}

// --- Switch access (Switch Access Design, Ken, November 12 2026) ---
// Switch access ON/OFF and the NUMBER of switches are two settings (Ken, November 22
// 2026: "separate the turning of switch support on and the number of switches"), so
// turning switches off and on again keeps the number and the scan settings.
// ⚠ STORED VALUES FROM BEFORE THE SPLIT: there was only `switchCount`, where 0 meant
// off. With no `switchOn` stored, switches are on exactly when that count is 1-3, and a
// stored 0 leaves the number at its default (1) for when switches are turned on.
export function loadSwitchesOn() {
    const s = loadSettings();
    if (typeof s.switchOn === 'boolean') return s.switchOn;
    return normalizeCount(s.switchCount) > 0;
}
export function saveSwitchesOn(on) {
    const settings = loadSettings();
    settings.switchOn = !!on;
    settings.switchCount = normalizeNumber(settings.switchCount);
    saveSettings(settings);
}
// The number of switches, 1-3, whether or not switch access is on.
export function loadSwitchNumber() {
    return normalizeNumber(loadSettings().switchCount);
}
export function saveSwitchNumber(n) {
    const settings = loadSettings();
    if (typeof settings.switchOn !== 'boolean') settings.switchOn = normalizeCount(settings.switchCount) > 0;
    settings.switchCount = normalizeNumber(n);
    saveSettings(settings);
}
// The number of switches IN USE: 0 when switch access is off, 1-3 when on. What every
// "is switch access on?" question in the app reads.
export function loadSwitchCount() {
    return loadSwitchesOn() ? loadSwitchNumber() : 0;
}
// 0 turns switch access off and keeps the number; 1-3 turns it on with that number.
export function saveSwitchCount(n) {
    const c = normalizeCount(n);
    const settings = loadSettings();
    settings.switchOn = c > 0;
    settings.switchCount = c > 0 ? c : normalizeNumber(settings.switchCount);
    saveSettings(settings);
}
// The rest of the scan settings, completed from the starting values for this number.
export function loadSwitchScan(count = loadSwitchNumber()) {
    return normalizeScan(loadSettings().switchScan, count);
}
export function saveSwitchScan(scan) {
    const settings = loadSettings();
    settings.switchScan = normalizeScan(scan, normalizeNumber(settings.switchCount));
    saveSettings(settings);
}
// The keys set for each switch: { 1: 'KeyF', ... }. Stays on this device.
export function loadSwitchKeys() {
    const v = loadSettings().switchKeys;
    const out = {};
    if (v && typeof v === 'object') for (const n of [1, 2, 3]) if (typeof v[n] === 'string' && v[n]) out[n] = v[n];
    return out;
}
export function saveSwitchKeys(keys) {
    const settings = loadSettings();
    settings.switchKeys = keys && typeof keys === 'object' ? keys : {};
    saveSettings(settings);
}
// Mouse buttons act as switches unless turned off (Ken, November 12 2026: a supporter
// helps with a mouse used as switches). Stays on this device.
export function loadMouseSwitches() {
    return loadSettings().mouseSwitches !== false;
}
export function saveMouseSwitches(on) {
    const settings = loadSettings();
    settings.mouseSwitches = !!on;
    saveSettings(settings);
}
// Choosing switches changes a few app settings that suit them (Design section 2.7);
// what the user had before is kept here and put back when they choose "None".
export function applySwitchAppSettings(on, appSettings) {
    const settings = loadSettings();
    if (on) {
        if (!settings.switchTouchSettings) {
            const keep = {};
            for (const k of Object.keys(appSettings)) keep[k] = settings[k] === undefined ? null : settings[k];
            settings.switchTouchSettings = keep;
        }
        Object.assign(settings, appSettings);
    } else if (settings.switchTouchSettings && typeof settings.switchTouchSettings === 'object') {
        for (const [k, v] of Object.entries(settings.switchTouchSettings)) {
            if (v === null) delete settings[k]; else settings[k] = v;
        }
        delete settings.switchTouchSettings;
    }
    saveSettings(settings);
}

// Minimum button size + button spacing — unitless slider positions (0–100). The
// app maps each to a CSS dimension (see app.js applyButtonSizing); the user picks
// by visual "feel". Both feed the keyguard (target size + bar width), so they're
// Setup-tier, supporter-assisted. Defaults reproduce the historical look.
const DEFAULT_BTN_SIZE_POS = 50;   // MIDDLE = the % default layout (Ken June 30 2026); R grows, L shrinks
// The slider value an ABSENT key meant before December 2026 (flush). Still what the
// legacy carry-forward arithmetic in migrateBundle compares against, because an old
// bundle with no gap was a bundle with no gap.
const DEFAULT_BTN_GAP_POS = 0;
// THE DEFAULT GAP IS A DISTANCE, NOT A SLIDER POSITION (Ken, December 1 2026): "Change
// the default button spacing to 2 mm so that a reset makes this the default." A
// keyguard's bars must be at least this wide, and the slider's scale depends on the
// screen, so no fixed position means 2 mm everywhere. An absent buttonGapPos now means
// "2 mm on this screen", worked out in app.js (buttonGapCssPx).
//
// ⚠ GAP_DEFAULT_KEY MARKS A BUNDLE WRITTEN UNDER THAT RULE. Without it an absent key is
// ambiguous: it meant a gap of 0 for every install, profile and backup made before the
// change, and reading those as 2 mm would widen every gap and MOVE EVERY KEYGUARD HOLE
// on upgrade with nothing on screen to say why. So migrateBundle pins an unmarked
// bundle's absent gap to 0 and marks it; a new install is marked before anything is
// saved (markNewInstall), so its absent gap means 2 mm.
export const GAP_DEFAULT_MM = 2;
const GAP_DEFAULT_KEY = 'gapDefaultMm';
const DEFAULT_DOCK_SEP_POS = 0;    // → no gap between the dock (keyboard / Express Panel) and the rest of the UI
const DEFAULT_TRANSCRIPT_SEP_POS = 0; // → no extra gap between the transcript and the command bar
const DEFAULT_APP_MARGIN_POS = 0;  // → app fills the screen to its edges, as it always has

function clampPos(v, dflt) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : dflt;
}

export function loadButtonSizePos() {
    const s = loadSettings();
    return s.buttonSizePos == null ? DEFAULT_BTN_SIZE_POS : clampPos(s.buttonSizePos, DEFAULT_BTN_SIZE_POS);
}
export function saveButtonSizePos(pos) {
    const settings = loadSettings();
    settings.buttonSizePos = clampPos(pos, DEFAULT_BTN_SIZE_POS);
    saveSettings(settings);
}
export function loadButtonGapPos() {
    const s = loadSettings();
    return s.buttonGapPos == null ? DEFAULT_BTN_GAP_POS : clampPos(s.buttonGapPos, DEFAULT_BTN_GAP_POS);
}
// True when no spacing has been chosen and the 2 mm default applies (see GAP_DEFAULT_MM).
// An unmarked bundle is never default: its absent key meant 0.
export function isButtonGapDefault() {
    const s = loadSettings();
    return s.buttonGapMm == null && s.buttonGapPos == null && s[GAP_DEFAULT_KEY] != null;
}
// BUTTON SPACING IN MILLIMETERS, 0 TO 5 (Ken, December 1 2026: "Change the range of
// button spacing so that it can be set from 0 to 5 mm"). It replaces buttonGapPos, a
// position on a 0-100 slider that ran to 1.4rem - a distance that differed on every
// screen and window size. A keyguard is specified in millimeters, so the setting now is
// too.
//
// ⚠ buttonGapPos IS NOT CONVERTED, AND THAT IS DELIBERATE. Turning it into millimeters
// needs the screen's size and the text size, which storage does not know, and a
// conversion that came out even slightly different would move every keyguard hole. So
// an existing value keeps drawing exactly the gap it drew (app.js buttonGapCssPx) until
// the user moves the slider, which writes millimeters and drops the old key.
export const GAP_MAX_MM = 5;
export function loadButtonGapMm() {
    const v = Number(loadSettings().buttonGapMm);
    return Number.isFinite(v) && loadSettings().buttonGapMm != null
        ? Math.max(0, Math.min(GAP_MAX_MM, v)) : null;
}
export function saveButtonGapMm(mm) {
    const v = Number(mm);
    if (!Number.isFinite(v)) return;
    const settings = loadSettings();
    settings.buttonGapMm = Math.round(Math.max(0, Math.min(GAP_MAX_MM, v)) * 10) / 10;
    delete settings.buttonGapPos;
    saveSettings(settings);
}
// A brand-new install: mark the settings before anything is saved, so an absent gap
// means the 2 mm default rather than the old flush one. Called only on first launch.
export function markNewInstall() {
    const settings = loadSettings();
    settings[GAP_DEFAULT_KEY] = GAP_DEFAULT_MM;
    saveSettings(settings);
}
// --- CARRYING A REMOVED SETTING FORWARD --------------------------------------
// Two controls were removed in September 2026, and each held a value that still has
// to mean something or somebody's screen quietly changes shape:
//
//   "Minimum spacing"  was a floor under the gap. Anyone whose minimum was set higher
//                      than their spacing was getting the minimum as their real gap.
//   "Button size"      moved the keyboard's border and the transcript's. Dragging the
//                      borders does that now, but a value set with the slider has to
//                      become a dragged layout or the keyboard springs back to 30%.
//
// ⚠ THIS RUNS INSIDE saveSettings, WHICH IS THE ONLY WAY A BUNDLE EVER BECOMES THE
// LIVE SETTINGS - an ordinary change, loading a named profile, importing a backup,
// restoring one. A first version ran once at start-up, which quietly missed all three
// of the other routes: loading a profile saved last month would have reset the
// keyboard and tightened every gap, with nothing on screen to say why. A migration
// belongs where the data ARRIVES, not where the app happens to begin.
//
// ⚠ THE CONSTANTS BELOW ARE FROZEN COPIES AND MUST NOT BE MADE TO TRACK app.js. They
// describe how the REMOVED slider behaved; if the live gap range is ever changed, this
// arithmetic still has to describe the old one, or an old value is read against a
// scale it was never written on.
const LEGACY_GAP_MAX_REM = 1.4;      // the gap slider's range, then and now
const LEGACY_SHRINK_GAP_REM = 1.4;   // how much gap a full left-shrink used to add
// How far the keyboard could grow, as a share of the screen, at the largest button
// size. Reconstructed from the old solver using nominal proportions rather than the
// actual screen: it depended on the transcript's floor over the viewport height (and,
// sideways, on the room nine command buttons need over its width), which vary by only
// a percentage point or so across every screen the app supports. A percentage point of
// keyboard is a far smaller error than resetting it.
const LEGACY_GROWTH_H = 0.245;   // bottom keyboard: 0.30 -> ~0.545
const LEGACY_GROWTH_W = 0.5175;  // side keyboard:   0.30 -> ~0.8175

// Transform a settings bundle from any era into the current one. Pure, and idempotent
// - a bundle with neither legacy key passes straight through, which is every bundle
// after the first save.
function migrateBundle(s) {
    if (s.minGapPos == null && s.buttonSizePos == null && s[GAP_DEFAULT_KEY] != null) return s;
    const out = { ...s };

    // --- Written before the 2 mm default: an absent gap meant flush ---------
    // Runs first, so the two carry-forwards below see the 0 they were written for.
    if (out[GAP_DEFAULT_KEY] == null) {
        if (out.buttonGapPos == null) out.buttonGapPos = DEFAULT_BTN_GAP_POS;
        out[GAP_DEFAULT_KEY] = GAP_DEFAULT_MM;
    }

    // --- Minimum spacing -> Button spacing ---------------------------------
    if (out.minGapPos != null) {
        const legacy = clampPos(out.minGapPos, 0);
        const current = out.buttonGapPos == null
            ? DEFAULT_BTN_GAP_POS : clampPos(out.buttonGapPos, DEFAULT_BTN_GAP_POS);
        if (legacy > current) out.buttonGapPos = legacy;
        delete out.minGapPos;
    }

    // --- Button size -> a dragged layout, or a wider gap --------------------
    if (out.buttonSizePos != null) {
        const growth = (clampPos(out.buttonSizePos, 50) - 50) / 50;
        if (growth > 0) {
            // It grew the keyboard, and on a side keyboard shrank the transcript with
            // it. Written into BOTH layouts, because one slider produced a different
            // shape in each and the user may switch between them.
            const layout = out.convLayout && typeof out.convLayout === 'object'
                ? { ...out.convLayout } : {};
            // Never over a layout the user has already dragged - that is a deliberate
            // choice and outranks a reconstruction of a slider they no longer have.
            if (!layout.bottom) {
                layout.bottom = { command: 0.10, response: 0.30,
                                  dock: 0.30 + growth * LEGACY_GROWTH_H };
            }
            if (!layout.side) {
                // The transcript used to be fixed and the two below it shared what was
                // left, one to six. Now the transcript is the remainder, so the same
                // shape is expressed by giving those two their share of it.
                const transcript = 0.30 - growth * LEGACY_GROWTH_H;
                const rest = 1 - transcript;
                layout.side = { command: rest / 7, response: rest * 6 / 7,
                                dock: 0.30 + growth * LEGACY_GROWTH_W };
            }
            out.convLayout = layout;
        } else if (growth < 0) {
            // It moved no border at all - it only widened the gaps. That converts
            // EXACTLY, because the amount it added and the gap slider's range are the
            // same 1.4rem, so a point of one is a point of the other.
            const added = (-growth) * 100 * (LEGACY_SHRINK_GAP_REM / LEGACY_GAP_MAX_REM);
            const current = out.buttonGapPos == null
                ? DEFAULT_BTN_GAP_POS : clampPos(out.buttonGapPos, DEFAULT_BTN_GAP_POS);
            out.buttonGapPos = clampPos(Math.round(current + added), current);
        }
        delete out.buttonSizePos;
    }
    return out;
}

// Migrate whatever is already in storage, at start-up. Everything arriving later is
// caught by saveSettings itself.
// Nothing has ever been saved on this device. Read BEFORE anything writes settings -
// the migration below can save a bundle - so the first launch can start with the
// layout suggested for the screen (Ken, October 8 2026).
export function isFirstLaunch() {
    try { return localStorage.getItem(STORAGE_KEY) === null; } catch { return false; }
}

// Apply a suggested starting layout (layout-suggestions.js) to the stored settings.
export function applyLayoutSuggestion(suggestion, applyToSettings) {
    saveSettings(applyToSettings(loadSettings(), suggestion));
}

export function migrateStoredSettings() {
    const before = loadSettings();
    const after = migrateBundle(before);
    if (after !== before) saveSettings(after);
}
// --- The conversation screen's own layout (Ken, September 2026) ---------------
// Where the borders between the four regions sit, as FRACTIONS of the screen, kept
// separately for each keyboard position because the two are genuinely different
// shapes. Fractions rather than pixels so a layout survives a change of screen and
// travels with a settings profile onto another device.
//
// The rules that move these live in conv-layout.js; this only stores them. An absent
// value means "never dragged", and conv-layout supplies the shipped default - so a
// user who never touches a border gets exactly the layout the app has always drawn.
export function loadConvLayout(dock) {
    const s = loadSettings();
    const all = s.convLayout && typeof s.convLayout === 'object' ? s.convLayout : {};
    const one = all[dock === 'side' ? 'side' : 'bottom'];
    return one && typeof one === 'object' ? { ...one } : {};
}

export function saveConvLayout(dock, layout) {
    const settings = loadSettings();
    const all = settings.convLayout && typeof settings.convLayout === 'object'
        ? { ...settings.convLayout } : {};
    all[dock === 'side' ? 'side' : 'bottom'] = { ...layout };
    settings.convLayout = all;
    saveSettings(settings);
}

// Put every border back where it shipped. BOTH keyboard positions at once, because
// "reset the layout" means the layout, and leaving the other one altered would be a
// surprise the next time the user switched.
export function resetConvLayout() {
    const settings = loadSettings();
    delete settings.convLayout;
    saveSettings(settings);
}

// Whether the borders can be dragged at all. Default OFF, and it is a safeguard
// rather than a preference: a stray tap on a locked screen does nothing, while a
// stray DRAG on an unlocked one moves a boundary the user then has to find their way
// back from. Same reasoning as the conversation gate on tap-to-define.
export function loadLayoutUnlocked() {
    return loadSettings().layoutUnlocked === true;
}

export function saveLayoutUnlocked(on) {
    const settings = loadSettings();
    settings.layoutUnlocked = !!on;
    saveSettings(settings);
}

// Which tablet this is, or a card measurement of its screen (Ken, November 27 2026), so
// the spacing settings can be shown in millimetres. See screen-measure.js. Bound to the
// screen (platform.SCREEN_BOUND): a backup from another device must not bring its
// tablet along. null means not chosen.
export function loadScreenScale() {
    const v = loadSettings().screenScale;
    return isValidScreenChoice(v) ? (v || null) : null;
}
export function saveScreenScale(choice) {
    const settings = loadSettings();
    if (choice && isValidScreenChoice(choice)) settings.screenScale = choice;
    else delete settings.screenScale;
    saveSettings(settings);
}

// Keyboard separation — the gap between the dock (keyboard / Express Panel) and
// the rest of the UI (transcript / command bar / response palette, and the main
// content of About Me & Settings). Independent of the inter-button gap: it shifts
// where the MAIN content sits, NOT the dock's own footprint, so changing it does
// NOT move the keyguard holes.
export function loadDockSepPos() {
    const s = loadSettings();
    return s.dockSepPos == null ? DEFAULT_DOCK_SEP_POS : clampPos(s.dockSepPos, DEFAULT_DOCK_SEP_POS);
}
export function saveDockSepPos(pos) {
    const settings = loadSettings();
    settings.dockSepPos = clampPos(pos, DEFAULT_DOCK_SEP_POS);
    saveSettings(settings);
}

// Screen edge margin — how far the WHOLE app is held off the physical edges of the
// screen, dock included (Ken, August 2 2026).
//
// WHY it exists and why it is not "keyboard separation": some tablet cases have an
// opening that fits tightly to the active area of the screen, so a keyguard for one
// of those has no material to sit on at the perimeter — the case lip and the
// outermost buttons collide. This backs every control inward to make room.
//
// The distinction that matters: keyboard separation is an INTERNAL gap (dock ↔ main
// content) and deliberately does NOT move the dock. This one deliberately DOES move
// the dock — the Express Panel and keyboard sit hardest against the screen edge, so
// a margin that spared them would not solve the problem it exists for. It therefore
// moves every keyguard hole and is a Setup-tier change: altering it re-cuts the
// keyguard, exactly like button size.
export function loadAppMarginPos() {
    const s = loadSettings();
    return s.appMarginPos == null ? DEFAULT_APP_MARGIN_POS : clampPos(s.appMarginPos, DEFAULT_APP_MARGIN_POS);
}
export function saveAppMarginPos(pos) {
    const settings = loadSettings();
    settings.appMarginPos = clampPos(pos, DEFAULT_APP_MARGIN_POS);
    saveSettings(settings);
}

// Transcript separation — extra gap between the transcript and the command
// (control) bar below it, opened by making the transcript shorter vertically.
// Like keyboard separation it's a keyguard-design concern (a physical bar sits
// between the two openings) and doesn't move the command-bar / dock holes.
export function loadTranscriptSepPos() {
    const s = loadSettings();
    return s.transcriptSepPos == null ? DEFAULT_TRANSCRIPT_SEP_POS : clampPos(s.transcriptSepPos, DEFAULT_TRANSCRIPT_SEP_POS);
}
export function saveTranscriptSepPos(pos) {
    const settings = loadSettings();
    settings.transcriptSepPos = clampPos(pos, DEFAULT_TRANSCRIPT_SEP_POS);
    saveSettings(settings);
}

// Restore button size / spacing / minimum-gap to their defaults (the "Reset
// buttons and gaps to default" control). Removing the keys makes the loaders
// return the defaults again.
export function resetButtonSizing() {
    const settings = loadSettings();
    delete settings.buttonSizePos;
    delete settings.buttonGapPos;
    delete settings.buttonGapMm;
    delete settings.minGapPos;   // legacy - see migrateBundle
    // NOTE: dockSepPos (keyboard separation) is deliberately NOT reset here — it's
    // an independent layout preference, not part of button sizing (Ken).
    saveSettings(settings);
}

// --- The keyguard layout file was retired (Ken, November 27 2026) -----------------
// "Save keyguard design" (keyguard-design.js) replaced it. Its two leftover keys - the
// device model typed on the Keyguard Design tab, and where the last loaded layout came
// from - are read by nothing now; remove them once so they do not linger.
export function retireKeyguardLayoutFile() {
    try {
        localStorage.removeItem('aac_device_model');
        localStorage.removeItem('aac_keyguard_layout_source');
    } catch { /* storage blocked: nothing to remove */ }
}

// --- Text-size scales (Transcript / Composer / Express Panel) ---
// Unitless multipliers (1 = the design default) applied to each surface's base
// font-size via a CSS variable. Independent of the button-size sliders (which
// size touch targets, not text). Clamped to a sane range.
function clampScale(v) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0.6, Math.min(2, n)) : 1;
}
export function loadTranscriptFontScale() {
    const s = loadSettings();
    return s.transcriptFontScale == null ? 1 : clampScale(s.transcriptFontScale);
}
export function saveTranscriptFontScale(v) {
    const settings = loadSettings();
    settings.transcriptFontScale = clampScale(v);
    saveSettings(settings);
}
export function loadComposerFontScale() {
    const s = loadSettings();
    return s.composerFontScale == null ? 1 : clampScale(s.composerFontScale);
}
export function saveComposerFontScale(v) {
    const settings = loadSettings();
    settings.composerFontScale = clampScale(v);
    saveSettings(settings);
}
export function loadExpressFontScale() {
    const s = loadSettings();
    return s.expressFontScale == null ? 1 : clampScale(s.expressFontScale);
}
export function saveExpressFontScale(v) {
    const settings = loadSettings();
    settings.expressFontScale = clampScale(v);
    saveSettings(settings);
}
export function loadSettingsFontScale() {
    const s = loadSettings();
    return s.settingsFontScale == null ? 1 : clampScale(s.settingsFontScale);
}
export function saveSettingsFontScale(v) {
    const settings = loadSettings();
    settings.settingsFontScale = clampScale(v);
    saveSettings(settings);
}
export function loadResponseFontScale() {
    const s = loadSettings();
    return s.responseFontScale == null ? 1 : clampScale(s.responseFontScale);
}
export function saveResponseFontScale(v) {
    const settings = loadSettings();
    settings.responseFontScale = clampScale(v);
    saveSettings(settings);
}
// The AI's short label for a response, sized on its own (Ken, August 25 2026).
// A card can carry both forms at once, and which one the eye should land on is the
// user's call -- "What a response card shows" already lets them swap which is
// prominent, so the two sizes have to be settable apart or that choice is only half
// available. The scale follows the CONTENT, not the position: the short label uses
// this wherever it appears, including the modes where it takes the large treatment.
export function loadHintFontScale() {
    const s = loadSettings();
    return s.hintFontScale == null ? 1 : clampScale(s.hintFontScale);
}
export function saveHintFontScale(v) {
    const settings = loadSettings();
    settings.hintFontScale = clampScale(v);
    saveSettings(settings);
}

// --- Conversation privacy (Ken, July 2026) ---
// The user can hold a conversation that is NOT written to the data folder, for
// privacy. `conversationSaving` is the live per-conversation state (gated below);
// `noSaveDefault` is the Settings default that seeds it at the start of each
// conversation. When saving is off, the log functions below no-op entirely — no
// file is created and no turn is written.
let conversationSaving = true;
export function setConversationSaving(on) {
    conversationSaving = !!on;
    // The partner's words reach here as the WHOLE turn so far, so a turn that was in
    // progress while the conversation was private would, once saving resumed, be
    // written out complete - including what was said in the private stretch
    // (CR-214). That turn is therefore never written past what was already on disk.
    if (!conversationSaving) {
        partnerTurnTainted = true;
        if (pendingPartnerTurn) taintedTurns.add(pendingPartnerTurn);
    }
    // Turned private part-way through (CR-074): what was already written stays on
    // disk, so mark it - in the file and in a short list here - so a problem report
    // withholds its transcript and the speech in its errors even after the
    // conversation has ended. The app then DELETES the earlier turns too
    // (expungeCurrentConversation, Ken, October 8 2026); the mark stays, so anything
    // written about this conversation later is still withheld from a report.
    if (conversationSaving) return;
    pendingOffer = null;   // can no longer be recorded (CR-076)
    if (!currentConversationId) return;
    markConversationPrivate(currentConversationId);
    if (currentLogData && !currentLogData.private) { currentLogData.private = true; flushLog(); }
}
/* "Don't save" pressed mid-conversation DELETES THE WHOLE CONVERSATION (Ken, October 8
 * 2026): "the user will realize that this conversation shouldn't be written to disk.
 * They're not thinking 'from this point on it shouldn't be written to disk'." Before
 * this, only what came after the press went unsaved and the earlier turns stayed on
 * disk, marked private.
 *
 * Removes the conversation's file and any review of it, and takes the other person's
 * words out of the errors already recorded for it - in the app's own list and in
 * errors.log. The errors themselves stay (that something failed carries no words).
 * Recording stops here; if saving is turned back on, a new file starts from then.
 * Call AFTER setConversationSaving(false). */
export async function expungeCurrentConversation() {
    return deleteConversation(currentConversationId);
}

/* Delete one conversation: its file, any review of it, and the other person's words in
 * the errors recorded for it. Used by "Don't save" mid-conversation (the conversation
 * in progress) and by Delete in Conversation Review (Ken, October 8 2026), which may
 * be any saved conversation. If it is the one being recorded, the copy held in memory
 * goes too, or the next write would put the whole file back. */
export async function deleteConversation(id) {
    if (!id) return false;
    markConversationPrivate(id);
    if (id === currentConversationId) {
        // A NEW NAME for whatever is saved next (October 9 2026). Turning saving back
        // on starts a new file, and it used to reuse this name - which is on the
        // private list, so every later problem report withheld the new conversation's
        // transcript as though it were the deleted one.
        currentConversationId = null;
        currentLogData = null;
        currentLogHandle = null;
        currentLogName = null;
        pendingPartnerTurn = null;
        pendingOffer = null;
        logStarting = null;
    }
    // A write already under way must land before the file is removed, or it would
    // put the file straight back.
    try { await logWriteChain; } catch { /* nothing to wait for */ }
    try {
        const dir = await getConversationsDir();
        if (dir) {
            for (const name of [`${id}.json`, `${id}${REVIEW_SUFFIX}`]) {
                try { await dir.removeEntry(name); } catch { /* not there */ }
            }
        }
    } catch { /* no folder */ }
    try {
        const log = loadErrorLog();
        let changed = false;
        for (const e of log) {
            if (e && e.conversation === id && e.extra) { delete e.extra; changed = true; }
        }
        if (changed) localStorage.setItem(ERROR_LOG_KEY, JSON.stringify(log));
    } catch { /* ignore */ }
    errorFileChain = errorFileChain.then(() => scrubErrorFile(id)).catch(() => {});
    await errorFileChain;
    return true;
}

// errors.log keeps one line per error; a line from this conversation loses its
// " | {...}" detail, which is where the other person's words were.
async function scrubErrorFile(id) {
    if (!dirHandle) return;
    let fh;
    try { fh = await dirHandle.getFileHandle('errors.log'); } catch { return; }
    const text = await (await fh.getFile()).text();
    const marker = ` conv=${id} `;
    let changed = false;
    const out = text.split('\n').map((line) => {
        if (!line.includes(marker)) return line;
        const cut = line.indexOf(' | ');
        if (cut < 0) return line;
        changed = true;
        return line.slice(0, cut);
    }).join('\n');
    if (!changed) return;
    const writable = await fh.createWritable();
    await writable.write(out);
    await writable.close();
}

const PRIVATE_IDS_KEY = 'aac_private_conversations';
function markConversationPrivate(id) {
    try {
        const ids = JSON.parse(localStorage.getItem(PRIVATE_IDS_KEY) || '[]');
        if (!ids.includes(id)) ids.push(id);
        localStorage.setItem(PRIVATE_IDS_KEY, JSON.stringify(ids.slice(-200)));
    } catch { /* ignore */ }
}
// True for a conversation marked "Don't save" at any point, now or earlier.
export function isConversationPrivate(id, log) {
    if (!id) return false;
    if (log && log.private) return true;
    if (id === currentConversationId && !conversationSaving) return true;
    try { return JSON.parse(localStorage.getItem(PRIVATE_IDS_KEY) || '[]').includes(id); }
    catch { return false; }
}
export function isConversationSaving() { return conversationSaving; }
export function loadNoSaveDefault() { return !!loadSettings().noSaveDefault; }
export function saveNoSaveDefault(v) {
    const settings = loadSettings();
    settings.noSaveDefault = !!v;
    saveSettings(settings);
}

// Use the whole screen. Default OFF (Ken, August 3 2026 — reversed from the ON it
// shipped as in 0.6.3, once he had lived with it). Off is the better starting point
// because the window title bar is the easiest way to close the app and costs almost
// no height, and because a user who wants the space can simply MAXIMISE the window
// and keep the title bar — which is a better deal than fullscreen for most people.
// Starting off also teaches the control as an expand/contract toggle rather than a
// state you arrive in and have to find your way out of.
//
// Plain `!!`, so an absent key is OFF. An explicit choice made in 0.6.3 is stored and
// is respected either way; only "never touched it" changes meaning.
export function loadFullscreen() { return !!loadSettings().fullscreen; }
export function saveFullscreen(v) {
    const settings = loadSettings();
    settings.fullscreen = !!v;
    saveSettings(settings);
}

// --- "What's new" notice: the highest APP_VERSION whose post-update summary the
// user has already seen. null until first recorded (a brand-new install, or an
// app old enough to predate this feature) — that first run just sets a baseline
// silently. See whats-new.js.
// Which version of the "Before you use Conversant" notes this device answered "I
// understand" to (before-you-use.js). null until then. Kept out of profiles and backups:
// a backup handed to somebody else must not tell their device they have read the notes.
export function loadBeforeYouUseUnderstood() {
    return loadSettings().beforeYouUseUnderstood ?? null;
}
export function saveBeforeYouUseUnderstood(version) {
    const settings = loadSettings();
    settings.beforeYouUseUnderstood = version;
    saveSettings(settings);
}

export function loadLastSeenVersion() {
    return loadSettings().lastSeenVersion ?? null;
}
export function saveLastSeenVersion(version) {
    const settings = loadSettings();
    settings.lastSeenVersion = version;
    saveSettings(settings);
}

// --- Conversation logging ---
// (conversationDirHandle is declared up with dirHandle — it is a cache OF the root
// and setRoot() must be able to invalidate it.)

let currentLogHandle = null;
let currentLogName = null;

/** metrics-YYYY-MM.log for the current month (CR-290). */
export function metricsFileName(now = new Date()) {
    return `metrics-${now.toISOString().slice(0, 7)}.log`;
}
let currentLogData = null;
// The partner's in-progress ("pending") turn in currentLogData.exchanges, so each
// pause OVERWRITES it (rather than appending) and the user's response FINALIZES it
// (fills the cleaned line). Null between partner turns. (Ken, July 2026 — the
// transcript mirrors the conversation pane.)
let pendingPartnerTurn = null;
// CR-214: the partner turn in progress when "Don't save" was used, which is not
// written to (see setConversationSaving). `taintedTurns` holds an entry already on
// disk that must not be updated; `skipNullFinalize` covers a tainted turn that never
// reached the file and would otherwise be appended whole at the next boundary.
let partnerTurnTainted = false;
const taintedTurns = new WeakSet();
let skipNullFinalize = false;

// One ID per conversation, shared by the conversation log file AND any error-log
// entries in that conversation, so the two can be correlated (Ken, July 2026).
// It is the timestamp base of the log filename (`<id>.json`). Created lazily the
// first time it's needed (first turn, or first error) and reused until the
// conversation is terminated (resetConversationId, called from
// terminateConversation) — so every turn and error in one conversation shares it,
// even before the log file is written and even when the conversation isn't saved.
let currentConversationId = null;

// ⚠ TWO CONVERSATIONS STARTED IN THE SAME SECOND GOT THE SAME NAME (CR-173), and the
// second then opened and overwrote the first's file. The name still starts with the
// date and time to the second (the review list reads the date from it); a second one
// in the same second gets "-2", "-3" after it.
let lastIdStem = '';
let idsThisSecond = 0;
function ensureConversationId() {
    if (!currentConversationId) {
        const stem = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        if (stem === lastIdStem) { idsThisSecond++; currentConversationId = `${stem}-${idsThisSecond}`; }
        else { lastIdStem = stem; idsThisSecond = 1; currentConversationId = stem; }
    }
    return currentConversationId;
}
export function getConversationId() { return currentConversationId; }

/* The conversation being recorded right now, as it stands in memory - a copy, so a
 * reader can never change it. The file on disk can lag a write behind; a problem
 * report sent mid-conversation must carry what has happened up to the moment Send was
 * pressed (Ken, October 8 2026). Null when nothing is being recorded, which includes
 * a conversation marked "Don't save". */
export function currentConversationLog() {
    if (!conversationSaving || !currentLogData || !currentConversationId) return null;
    try { return JSON.parse(JSON.stringify(currentLogData)); } catch { return null; }
}
export function resetConversationId() {
    currentConversationId = null;
    // Also drop the per-conversation log target, so the NEXT conversation writes a
    // FRESH <id>.json instead of appending to the previous conversation's file.
    // (Without this, consecutive conversations in one session all merged into the
    // first conversation's log — and its id — breaking error correlation.)
    // NOTE: a deferred transcript-cleanup write for the very last exchange
    // (commitExchange's background round-trip) that lands AFTER this reset will
    // start its own new file — a rare split, but no turn is lost.
    currentLogData = null;
    currentLogHandle = null;
    currentLogName = null;
    pendingPartnerTurn = null;
    pendingOffer = null;
    partnerTurnTainted = false;
    skipNullFinalize = false;
    logStarting = null;
}

async function getConversationsDir() {
    if (!dirHandle) return null;
    if (!conversationDirHandle) {
        conversationDirHandle = await dirHandle.getDirectoryHandle(CONVERSATIONS_DIR, { create: true });
    }
    return conversationDirHandle;
}

// Read a saved conversation log back by its id (the `<id>.json` file). Used to
// bundle a conversation's transcript with its errors in a bug report (Ken, July
// 2026). Returns the parsed log object, or null if there's no folder / no such
// file (e.g. the conversation wasn't saved).
export async function readConversationLog(id) {
    if (!id) return null;
    const dir = await getConversationsDir();
    if (!dir) return null;
    try {
        const fh = await dir.getFileHandle(`${id}.json`);
        const file = await fh.getFile();
        return JSON.parse(await file.text());
    } catch {
        return null;
    }
}

// Create the conversation's <id>.json. Idempotent: once a log exists for the
// current conversation it's a no-op, so it can be called eagerly when the user
// enters Listen mode / starts a conversation (Ken — the file should exist as soon
// as capture begins) as well as lazily on the first turn. A fresh conversation
// (after resetConversationId) starts a new file.
// One start at a time (CR-296). Two callers in the same moment - listening starting
// while the first turn starts the log lazily - both passed the "already started" check
// before either had finished, and the file began with the situation two or three times.
let logStarting = null;
export function startConversationLog() {
    if (!conversationSaving) return Promise.resolve(null); // this conversation is private — don't record
    if (currentLogData) return Promise.resolve(currentLogName); // already started for this conversation
    if (!logStarting) logStarting = doStartConversationLog().finally(() => { logStarting = null; });
    return logStarting;
}

async function doStartConversationLog() {
    const dir = await getConversationsDir();
    if (!dir) return null;

    const now = new Date();
    const id = ensureConversationId();     // shared with the error log
    currentLogName = `${id}.json`;
    currentLogData = {
        id,
        started: now.toISOString(),
        exchanges: []
    };
    pendingPartnerTurn = null;
    // Dropped with the partner pointer, or a finalize arriving after a new
    // conversation began would patch an entry belonging to the old file.
    pendingOffer = null;

    currentLogHandle = await dir.getFileHandle(currentLogName, { create: true });
    // TIME ZERO. Whatever was selected before the user pressed Listen or Start
    // conversation is recorded here, as if it had been selected at the same moment -
    // which is Ken's rule and is why a pre-conversation tap needs no timestamp of
    // its own. Pushed before the flush so the file never exists without it.
    await pushContext('start');
    await flushLog();
    return currentLogName;
}

// `partner`/`feeling` are the situation stamp — the active Partner / Feeling
// toggles at the moment of the turn (Ken, June 2026). Each is null when no toggle
// is active. `partner` = { id: personId|null, label }; `feeling` = { id, text }.
// Stamped on every turn so a Phase-3 review can see who the user was talking to
// and how they felt for each exchange, even as those change mid-conversation.
// Write/overwrite the partner's in-progress turn at a silence checkpoint, so the
// transcript mirrors the conversation pane's live line (Ken). The FIRST pause
// appends a pending partner entry (raw text, empty cleaned line); each later pause
// OVERWRITES the raw line and CLEARS the cleaned line (the partner kept talking).
// Creates the log lazily if needed. The cleaned line is filled later, by
// WHICH RECOGNISER HEARD THE PARTNER, stamped onto every partner turn. Held here
// rather than passed at each of the seven call sites, because it is fixed when
// stt.init() runs and changing it needs a reload — so one place to set it is also
// one place that cannot be forgotten.
let sttBackend = null;
export function setSttBackend(name) { sttBackend = name || null; }

// finalizePartnerTurn, when the user responds.
export async function logPartnerInterim({ rawTranscript, partner = null }) {
    if (!conversationSaving) return; // private conversation — nothing is written
    if (partnerTurnTainted) return;  // this turn was heard partly in private (CR-214)
    if (!currentLogData) await startConversationLog();
    if (!currentLogData) return;
    // The timestamp is passed explicitly so each revision is stamped with the pause
    // it belongs to, rather than whenever the write happens to land.
    pendingPartnerTurn = tlog.upsertPartnerInterim(currentLogData.exchanges, pendingPartnerTurn,
        { rawTranscript, partner, stt: sttBackend, timestamp: new Date().toISOString() });
    await flushLog();
}

// Detach the current pending partner turn (if any) and stop tracking it, so a new
// partner turn appends a fresh entry rather than overwriting this one. Returns the
// detached turn object (an opaque handle for finalizePartnerTurn), or null.
/* ANYTHING ELSE THAT HAPPENED, at the moment it happened.
 *
 * ⚠ ONE ENTRY TYPE RATHER THAN A ROLE PER GESTURE, and that is a deliberate stop on
 * a slide that had already started: context, offer and placeholder each earned a role of
 * their own because each has real structure, and the microphone going on does not. A
 * role per gesture means the file sprouts a shape for every button ever added, and every
 * reader has to learn them.
 *
 * ⚠ THE STANDING PRINCIPLE THIS SERVES (Ken, September 10 2026): *"I'd rather have it
 * available than assume that it isn't and will never be important."* Said of the replay
 * feature, and it settles the DEFAULT for every future question of this kind - record it
 * unless there is a reason not to, rather than leaving it out until somebody proves a
 * need. The reasons not to are the ones already written down: a third party's speech
 * never leaves the device automatically, and nothing at all is written for a conversation
 * the user asked not to save.
 */
export async function logEvent(kind, extra = {}) {
    if (!conversationSaving) return;
    if (!currentLogData) return;
    // The fixed fields come LAST, so a detail that happens to be called role,
    // timestamp or kind can never relabel the entry or move it in time (CR-289).
    currentLogData.exchanges.push({
        ...extra,
        timestamp: new Date().toISOString(),
        role: 'event',
        kind,
    });
    await flushLog();
}

/* WHAT WAS SELECTED, AT TIME ZERO AND WHENEVER IT CHANGES (Ken, September 10 2026).
 *
 * His rule, and it is what makes the timing unambiguous: **time zero is when Listen or
 * Start conversation is pressed, and anything selected BEFORE that is recorded as if it
 * had been selected simultaneously with the conversation starting.** So a partner tapped
 * while the app sat idle needs no timestamp of its own - it is simply part of the state
 * the conversation began in.
 *
 * ⚠ THE SNAPSHOT IS PUSHED BY startConversationLog ITSELF, through a provider the app
 * registers, and that is not indirection for its own sake: a conversation can be created
 * by any of three things - the Listen press, the openers being offered, or the first user
 * turn - so wiring it at those call sites means the one added next has no context entry
 * and nothing says so. Doing it where the log is BORN makes it entry number one of every
 * conversation by construction.
 *
 * Each entry carries the FULL state rather than the delta, so a reader never has to
 * accumulate - the same reason the offer record carries its own options.
 */
let contextProvider = null;
export function setContextProvider(fn) { contextProvider = fn; }

export async function logContext(trigger) {
    if (!conversationSaving) return;
    if (!currentLogData) return;   // no conversation yet: the snapshot at time zero will carry it
    await pushContext(trigger);
}

async function pushContext(trigger) {
    if (!contextProvider) return;
    let snap = null;
    try { snap = contextProvider(); } catch { return; }
    if (!snap) return;
    currentLogData.exchanges.push({
        timestamp: new Date().toISOString(),
        role: 'context',
        trigger,                 // start | partner | place | topic | feeling | goal
        partner: snap.partner || null,
        feeling: snap.feeling || null,
        place: snap.place || null,
        topic: snap.topic || null,
        goals: snap.goals || null,
    });
    await flushLog();
}

/* A sentence the APP said aloud that is not a turn - today the floor-holding
 * placeholders ("I'm thinking about that.").
 *
 * ⚠ IT WAS MISSING ENTIRELY, and it is the most serious hole in the record: the app
 * speaks these in the USER'S OWN VOICE and the other person hears them, so a replay
 * built from this file was silent exactly where the app had been talking. Everything
 * else the app says is already a user turn; these were the one kind that never was.
 *
 * NOT `role: 'user'`, deliberately: a user turn is the user saying something on
 * purpose, and a placeholder is the app holding the floor for them. Collapsing the two
 * would put words in their mouth in the very record meant to show what they said.
 */
export async function logPlaceholder({ text, n = null, ttsUsed = null }) {
    if (!conversationSaving) return;
    if (!currentLogData) return;
    currentLogData.exchanges.push({
        timestamp: new Date().toISOString(),
        role: 'placeholder',
        text: text || '',
        n,                       // which one of the turn's ladder this was
        tts: ttsUsed ? { provider: ttsUsed.provider || null, voice: ttsUsed.voice || null } : null,
    });
    await flushLog();
}

/* EVERY SET OF CARDS THE APP OFFERED, whether or not the user took one of them
 * (Ken, September 10 2026: *"If I ask for 4 more, it's important to know what I was
 * offered that made me request more. If I turn to 'in my own words', what had I
 * received that made me demure."*).
 *
 * ⚠ WITHOUT THIS THE RECORD IS BIASED IN THE ONE DIRECTION THAT MATTERS. A set the
 * user picked from was saved with all its options, in `allOptions` on their turn; a
 * set that FAILED was thrown away. So the corpus being accumulated to judge
 * suggestion quality held only the successes, and the failures - the only ones that
 * say what to fix - were gone. On one real tester's twenty minutes **47% of sets were
 * replaced before she touched anything**, so nearly half of everything the app had
 * ever suggested was never written down at all.
 *
 * ⚠ AND AN OFFER WITHOUT ITS OUTCOME IS MUCH WEAKER EVIDENCE, which is why the
 * outcome is part of the record rather than inferred later. "Four cards nobody chose"
 * could be the partner talking again, the user pressing New N, or the user giving up
 * and typing - and those call for opposite fixes.
 *
 * Interleaved into `exchanges` in time order, like an error entry, under
 * `role: 'offer'`. Every reader filters positively by role, so this is additive.
 *
 * `allOptions` on the user's turn is DELIBERATELY left in place rather than replaced.
 * It would be tidier to have one home for this, and it would break the summary and
 * the report tooling that read it today for the sake of tidiness - and a shape that
 * differs depending on whether the user chose is exactly what makes a later analysis
 * quietly wrong. So the offer entry is the uniform record and the duplication stays.
 */
let pendingOffer = null;

export async function logOffer({ kind = 'ai', options = [], partnerAction = null }) {
    if (!conversationSaving) return null;   // private conversation - nothing is written
    // A set of cards can be the FIRST thing in a conversation: the openers behind
    // Start conversation are offered before anybody has said a word. Lazily starting
    // matches logUserResponse, and without it the one set most likely to be rejected
    // - the openers - is the one set never recorded.
    if (!currentLogData) await startConversationLog();
    if (!currentLogData) return null;
    const entry = {
        timestamp: new Date().toISOString(),
        role: 'offer',
        kind,                    // ai | opener | windDown | closing | repair | ...
        // Slot as well as text: the slot IS the category, and "which kind of card got
        // rejected" is a different question from "which words did".
        options: (options || []).map((c) => ({
            slot: (c && c.slot) || null,
            text: (c && c.text) || '',
        })),
        // What the other person was doing as the AI read it (asking, inviting, ...).
        // Saved since October 6 2026 (Ken: "add it"), so a review rewrite can be tagged
        // with the moment and so it can be measured.
        partnerAction: partnerAction || null,
        outcome: null,           // filled in by finalizeOffer when the set goes away
        selectedIndex: null,
        shownMs: null,
    };
    currentLogData.exchanges.push(entry);
    pendingOffer = entry;
    await flushLog();
    return entry;
}

/* How the set on screen went away. Patched IN PLACE so the offer keeps its position
 * before whatever followed it - the same arrangement as finalizePartnerTurn, and for
 * the same reason: the file has to read in the order things happened. */
export async function finalizeOffer({ outcome, selectedIndex = null, shownMs = null }) {
    // A set that ends while the conversation is private records nothing (CR-076):
    // which card was picked IS what was said.
    if (!conversationSaving) { pendingOffer = null; return; }
    if (!pendingOffer) return;
    const entry = pendingOffer;
    pendingOffer = null;
    entry.outcome = outcome || 'superseded';
    if (selectedIndex !== null && selectedIndex !== undefined) entry.selectedIndex = selectedIndex;
    if (shownMs !== null && shownMs !== undefined) entry.shownMs = shownMs;
    await flushLog();
}

export function hasPendingOffer() { return !!pendingOffer; }

/* The words on the cards on screen changed in place - the repair wording arrived a
 * moment after the cards did. Rewritten in the open offer so the file shows what was
 * actually offered (CR-022), not the blank it started as. */
export async function reviseOffer(options = []) {
    if (!conversationSaving) { pendingOffer = null; return; }
    if (!pendingOffer) return;
    pendingOffer.options = (options || []).map((c) => ({
        slot: (c && c.slot) || null,
        text: (c && c.text) || '',
    }));
    await flushLog();
}

export function detachPendingPartnerTurn() {
    const t = pendingPartnerTurn;
    pendingPartnerTurn = null;
    // A turn boundary: the tainted turn ends here, and the finalize that follows this
    // detach belongs to it, so it is skipped whichever form it takes (CR-214).
    skipNullFinalize = partnerTurnTainted && !t;
    if (partnerTurnTainted && t) taintedTurns.add(t);
    // A turn that begins while the conversation is still private is tainted too.
    partnerTurnTainted = !conversationSaving;
    return t;
}

// Finalize a partner turn with its cleaned text. `handle` is what
// detachPendingPartnerTurn returned: if set, the pending entry is updated IN PLACE
// (keeping its position, before the user's turn); if null, a fresh finalized
// partner entry is appended (an interruption captured before any pause was
// written). Creates the log lazily if needed.
export async function finalizePartnerTurn(handle, { rawTranscript, cleanedTranscript, partner = null, place = null, uncertain = null }) {
    if (!conversationSaving) return; // private conversation — nothing is written
    if (handle && taintedTurns.has(handle)) return;            // CR-214
    if (!handle && skipNullFinalize) { skipNullFinalize = false; return; }
    if (!handle) {
        if (!currentLogData) await startConversationLog();
        if (!currentLogData) return;
    }
    // With a handle we mutate that entry in place (finalizePartner ignores the
    // exchanges array); the array is only needed for the append (handle-null) path.
    // currentLogData may be null here if the conversation was reset before a
    // background cleanup landed — the raw partner line is already on disk, so this
    // just no-ops the cleaned-line update (the rare deferred-cleanup split).
    const exchanges = currentLogData ? currentLogData.exchanges : null;
    tlog.finalizePartner(exchanges, handle, { rawTranscript, cleanedTranscript, partner, place, stt: sttBackend, uncertain });
    await flushLog();
}

export async function logUserResponse({ selectedText, spokenText = null, ttsUsed = null, selectedIndex, allOptions, selectedSlot = null, askedOnly = false, source = null, decideMs = null, partner = null, feeling = null, place = null, topic = null, goals = null, audio = null, paused = null }) {
    if (!conversationSaving) return; // private conversation — nothing is written
    // Start the log lazily if this user turn is the FIRST turn of the conversation
    // — an opener (Start conversation) or an Express-panel phrase takes the floor
    // before any partner speech, so the log wouldn't exist yet. Without this, the
    // opening utterance is dropped and a conversation that never reaches a partner
    // turn is never written at all (mirrors logPartnerSpeech). (Ken, July 2026.)
    if (!currentLogData) await startConversationLog();
    if (!currentLogData) return;

    currentLogData.exchanges.push({
        timestamp: new Date().toISOString(),
        role: 'user',
        selectedText,
        // WHAT THE SYNTHESISER WAS ACTUALLY GIVEN, when that differs from the words
        // on screen (Ken, August 8 2026) — an Express phrase with its own spoken form,
        // or a name carrying a respelling ("Shiv-awn" for Siobhan).
        //
        // ⚠ IT IS A SEPARATE FIELD, NEVER A REPLACEMENT, and both halves are the
        // point. `selectedText` stays the words the user chose, so the transcript,
        // the display and the voice harvest are unaffected. `spokenText` exists so
        // the Phase-3 relive-and-critique feature can reproduce the conversation as
        // it actually SOUNDED: replaying `selectedText` through today's lexicon would
        // say it however the user has since decided names should be said, not how it
        // came out at the time. A replay must use THIS field, not re-derive it.
        //
        // null when the two are the same, which is nearly every turn — storing a
        // duplicate of every utterance would grow the file for no information.
        spokenText,
        // WHICH VOICE SAID IT — { provider: 'browser'|'deepgram', voice, fellBack? }.
        // Recorded per turn rather than once per conversation because it genuinely
        // varies within one: the paid voice drops to the device voice on any single
        // failure and recovers on the next utterance, so a conversation-level note
        // would record a voice the user did not hear. `fellBack` marks exactly those
        // turns, which is also the only place that event is visible after the fact.
        tts: ttsUsed,
        selectedIndex,
        allOptions,
        selectedSlot,      // the CA category chosen (PREFERRED/CHOICE/...), or null
        // Present and true when the reply only asked the partner something, leaving
        // their question unanswered (December 2 2026). Absent on every other turn.
        ...(askedOnly ? { askedOnly: true } : {}),
        // WHERE THE WORDS CAME FROM (August 7 2026). Everything non-card used to be
        // logged identically as selectedIndex:-1 with no options, so a composed
        // sentence, an Express button label and one of OUR control phrases were
        // indistinguishable on disk. The voice harvest must tell them apart: the
        // first is the user's own prose and the most valuable thing in the log; the
        // second is idiom but never evidence of length; and the third is not the
        // user's voice at all -- harvesting "Let me think about that." as how this
        // person talks would be teaching the model our words back to itself.
        // 'card' | 'composed' | 'express' | 'control' | null (pre-Aug-2026 logs)
        source,
        // HOW LONG THE CARDS WERE ON SCREEN BEFORE THE USER ACTED (August 16 2026).
        // null on every turn that did not come from a card.
        //
        // ⚠ THIS IS THE READING-LOAD MEASURE, and it exists because the wait figure
        // alone could never be one. That figure runs from the partner stopping to the
        // user speaking and contains four things at once — the recognizer, the AI, the
        // reading, and the choosing — so a slow model and a heavy reading task are
        // indistinguishable in it, and they call for opposite fixes. Everything before
        // the cards appear is the machine; everything after it is the person. Paired
        // with allOptions, which gives the card count and how much text was on them,
        // it answers the question that matters: not whether four seconds was exceeded
        // but what makes it be exceeded.
        //
        // ⚠ IT IS READ **PLUS SELECT**, NOT READING ALONE (Ken, August 16 2026), and
        // the clock stops at the user's FIRST action of any kind — tapping a card,
        // tapping an Express button, opening "In my own words", pressing a Command Bar
        // button, or asking for different options. Naming it as reading would be a
        // quiet overstatement: it also holds deciding and the physical act of
        // reaching, and for this population the last of those is not small. It is
        // still the right measure, because those together are what the partner waits
        // through — and stopping it at any action is what keeps it honest, since a
        // clock that only stopped on a card tap would never see the turns where the
        // reading was so heavy that the user gave up and typed instead.
        decideMs,
        partner,           // who the user was talking with, or null
        feeling,           // how the user felt at this turn, or null
        place,             // where the user was at this turn, or null
        // WHICH GOALS WERE SWITCHED ON, in the order they reached the AI, or null.
        //
        // ⚠ THIS SIGNATURE IS A WHITELIST, WHICH IS EXACTLY THE TRAP CLAUDE.md
        // WARNS ABOUT: a field the caller passes and this list does not name is
        // dropped here, silently, with the app still working perfectly. The goal
        // stamp was written in app.js and would have gone straight in the bin. When
        // adding anything to a turn, add it in BOTH places in the same edit.
        topic,             // the topic switched on (question sessions), or null
        goals,
        // A SOUND BUTTON PLAYED instead of words spoken (September 14 2026):
        // { file, label, kind: 'mine'|'other'|'sound', stopped }, or null. `stopped` is
        // true when the user cut it short with a second tap. selectedText carries what
        // the AI was told ("played a sound: ..."), so a replay can find the clip here.
        audio,
        // A TALK ANSWER SPOKEN IN PARTS (November 9 2026): true when the user paused it
        // partway, so its LAST sentence was cut off. The rest, when continued, is its
        // own turn starting again from that sentence. null otherwise.
        paused: paused ? true : null,
    });
    await flushLog();
}

// Every write to the conversation file goes through this chain, one at a time, in
// the order they were asked for. Two properties matter (code review CR-001):
// (1) the handle and the text are captured SYNCHRONOUSLY, before any await, so a
// resetConversationId() or a new conversation starting while a write is suspended
// cannot redirect it - before this, a suspended write re-read currentLogData after
// its await and wrote "null", or the NEXT conversation's object, over the file just
// ended; (2) writes are serialized, so the newest snapshot is always the last one
// to close. Never re-read currentLogData after an await in here.
let logWriteChain = Promise.resolve();

function flushLog() {
    const handle = currentLogHandle;
    const data = currentLogData;
    if (!handle || !data) return logWriteChain;
    const text = JSON.stringify(data, null, 2);
    logWriteChain = logWriteChain.then(async () => {
        try {
            const writable = await handle.createWritable();
            await writable.write(text);
            await writable.close();
        } catch { /* silent — don't interrupt conversation flow */ }
    });
    return logWriteChain;
}

// Resolves once every conversation-file write asked for so far has landed. Ending
// a conversation awaits this before dropping the log, so its last writes finish.
export function whenLogWritten() { return logWriteChain; }

// --- Error log (diagnostics, Ken July 2026) ---
// A persistent record of errors (API failures, JSON parse failures, etc.) so an
// intermittent problem from a live demo leaves a trace we can refer to later —
// previously errors went only to the (now hidden) status bar and the console.
// Two sinks: a capped localStorage ring buffer (always available, shown in
// Settings → About) and an append-only `errors.log` in the data folder (permanent,
// inspectable offline) when a folder is granted. Every entry carries the current
// conversation ID so an error can be matched to its conversation log file.
const ERROR_LOG_KEY = 'aac_error_log';
const ERROR_LOG_MAX = 200;
let appVersion = '';
export function setAppVersion(v) { appVersion = v || ''; }

export function loadErrorLog() {
    try { return JSON.parse(localStorage.getItem(ERROR_LOG_KEY)) || []; }
    catch { return []; }
}

// --- Weekly report (Ken, August 7 2026) -------------------------------------
// Bookkeeping for the automatic weekly send. The queue and the sent-log get their
// OWN localStorage keys rather than living in the settings bundle: both grow, and
// the settings bundle is copied wholesale into every named profile and backup.
const WEEKLY_QUEUE_KEY = 'aac_weekly_queue';
const WEEKLY_LOG_KEY = 'aac_weekly_log';
const WEEKLY_LOG_MAX = 30;      // ~7 months of weekly sends

// The name Ken assigns at setup, so a report can be traced to a person he can
// contact. NOT excluded from settings profiles: it identifies the TESTER, so it
// should follow them to a second device.
export function loadTesterName() { return loadSettings().testerName || ''; }
export function saveTesterName(name) {
    const s = loadSettings();
    s.testerName = (name || '').trim();
    saveSettings(s);
}

// A random id for THIS installation, minted on first read. Distinguishes two
// devices belonging to one person, and keeps weekly reports correlatable even when
// the tester name was never filled in. Excluded from profiles — a profile loaded
// onto a second device must not clone the first device's identity.
export function loadInstallId() {
    const s = loadSettings();
    if (!s.installId) {
        s.installId = (crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`).slice(0, 18);
        saveSettings(s);
    }
    return s.installId;
}

export function loadWeeklySendEnabled() { return loadSettings().weeklySendEnabled ?? true; }
export function saveWeeklySendEnabled(on) {
    const s = loadSettings();
    s.weeklySendEnabled = !!on;
    saveSettings(s);
}

export function loadWeeklySendLastAt() { return loadSettings().weeklySendLastAt || 0; }
export function saveWeeklySendLastAt(t) {
    const s = loadSettings();
    s.weeklySendLastAt = t;
    saveSettings(s);
}

// The address the last report was built for. A changed address means the week we
// marked as "done" was marked against somewhere else — including the case that put
// this here: 0.7.0 shipped with no address at all, and still marked every launch
// done, so without this every existing tester would go up to a week after updating
// before their first report appeared, with nothing visible to either side in the
// meantime. Empty string is a real value here, not "unset": it is what an unarmed
// build records, and it is what makes arming register as a change.
export function loadWeeklyEndpoint() {
    const s = loadSettings();
    return typeof s.weeklyEndpoint === 'string' ? s.weeklyEndpoint : null;   // null = never recorded
}
export function saveWeeklyEndpoint(url) {
    const s = loadSettings();
    s.weeklyEndpoint = url || '';
    saveSettings(s);
}

// Hash of the last system-info block sent. System info is near-static, so weekly
// copies are noise; sending only on change also makes a change conspicuous.
/* The timestamp of the newest error already sent in a weekly report.
 *
 * ⚠ WITHOUT THIS THE WEEKLY REPORT RE-SENDS THE WHOLE RING BUFFER EVERY TIME, which
 * is what it did until August 21 2026. Measured: a week that produced ONE new error
 * reported THREE, because the previous week's two were still in the log and nothing
 * cleared them. The Sheet's error count then climbs on its own, a tester whose
 * problems have stopped still looks like they are accumulating, and an alert
 * threshold fires once and then every week afterwards.
 *
 * ⚠ IT IS A MARK, NOT A PURGE. The full log stays on the device, because that is what
 * a problem report reads and what the tester sees in Settings. Only what LEAVES is
 * narrowed. */
/* ⚠ ONLY A REAL DATE MAY BE THE MARK (Ken's Android tablet, October 16 2026). An error
 * read off disk with no time was shown as "?", which then became the mark - and as text
 * "?" sorts after every date, so from then on every error looked already sent and no
 * report carried any. A mark that is not a date is ignored, which also un-sticks a
 * device that already saved one. */
const MARK_DATE = /^\d{4}-\d{2}-\d{2}T/;
export function loadWeeklyErrorMark() {
    const m = loadSettings().weeklyErrorMark;
    return typeof m === 'string' && MARK_DATE.test(m) ? m : '';
}
export function saveWeeklyErrorMark(ts) {
    const s = loadSettings();
    s.weeklyErrorMark = typeof ts === 'string' && MARK_DATE.test(ts) ? ts : '';
    saveSettings(s);
}

export function loadWeeklyInfoHash() { return loadSettings().weeklyInfoHash || ''; }
export function saveWeeklyInfoHash(h) {
    const s = loadSettings();
    s.weeklyInfoHash = h;
    saveSettings(s);
}

export function loadWeeklyQueue() {
    try { return JSON.parse(localStorage.getItem(WEEKLY_QUEUE_KEY)) || []; }
    catch { return []; }
}
// Returns whether the queue was written, so a report that could not be queued is not
// marked as sent (CR-285).
export function saveWeeklyQueue(q) {
    try { localStorage.setItem(WEEKLY_QUEUE_KEY, JSON.stringify(q)); return true; }
    catch { return false; /* quota — the queue is best-effort by design */ }
}

// What has been sent, for the tester to read back. Dates, sizes and outcomes only
// — never the payload, which is the point of the "you don't need to see your own
// data" decision (Ken).
export function loadWeeklySendLog() {
    try { return JSON.parse(localStorage.getItem(WEEKLY_LOG_KEY)) || []; }
    catch { return []; }
}
export function appendWeeklySendLog(entry) {
    try {
        const log = loadWeeklySendLog();
        log.push(entry);
        while (log.length > WEEKLY_LOG_MAX) log.shift();
        localStorage.setItem(WEEKLY_LOG_KEY, JSON.stringify(log));
    } catch { /* ignore */ }
}

// When the user last pressed Clear (CR-142). The errors stay inside the saved
// conversations, so a report must not treat the cleared list as a LOST one and pull
// every old error back in; only errors newer than this are read from disk.
const ERROR_LOG_CLEARED_KEY = 'aac_error_log_cleared_at';
export function clearErrorLog() {
    localStorage.removeItem(ERROR_LOG_KEY);
    try { localStorage.setItem(ERROR_LOG_CLEARED_KEY, new Date().toISOString()); } catch { /* full */ }
}
export function loadErrorLogClearedAt() {
    try { return localStorage.getItem(ERROR_LOG_CLEARED_KEY) || ''; } catch { return ''; }
}

// Typographic punctuation -> its plain-ASCII equivalent, for text bound for a log
// (Ken, August 2 2026: "any log should be limited to ASCII"). Log lines are read in
// text editors, pasted into bug reports and mailed around, and every one of those
// hops is a chance to mis-decode a fancy character into mojibake; a hyphen survives
// all of them. Applied at the choke point so no future caller has to remember.
//
// The map is deliberately punctuation-ONLY. Stripping non-ASCII wholesale would
// also mangle letters, and an error message can legitimately carry a partner's
// speech or a person's name — corrupting "José" to make a log tidier would be a
// worse bug than the one being logged.
const LOG_ASCII = new Map([
    ['—', '-'], ['–', '-'], ['−', '-'],           // em/en dash, minus
    ['‘', "'"], ['’', "'"], ['‚', "'"],           // single quotes
    ['“', '"'], ['”', '"'], ['„', '"'],           // double quotes
    ['…', '...'], [' ', ' '], [' ', ' '],         // ellipsis, nbsp
    ['•', '*'], ['·', '*'], ['→', '->'],          // bullets, arrow
    ['×', 'x'], ['✓', 'ok'], ['✗', 'x'],          // times, check, cross
]);

function asciiForLog(text) {
    let out = '';
    for (const ch of String(text ?? '')) out += LOG_ASCII.get(ch) ?? ch;
    return out;
}

// Record an error. `context` is where it happened (e.g. 'generateOptions'),
// `message` the error text, `extra` any small JSON-able detail (e.g. the partner
// text). Best-effort and never throws — it must not itself break the flow.
// `{ quiet: true }` records the error everywhere as usual but asks the UI not to show
// the pink wash - for a problem the user cannot see or act on (Ken, October 16 2026).
export function logError(context, message, extra = null, { quiet = false } = {}) {
    // Backstop for the per-conversation privacy toggle (SEC-2): the conversation
    // log is gated on `conversationSaving`, but the error sinks (the localStorage
    // ring buffer AND errors.log on disk) are not. Partner speech reaches here via
    // extra.partner (generateOptions), so if the current conversation is private,
    // strip it before it can be persisted — even if a caller forgets to. Keep the
    // error itself (context/message/timestamp); only the captured speech is dropped.
    // The AI's unreadable reply (extra.reply) is words about the same conversation,
    // so it goes too.
    if (extra && !conversationSaving && ['partner', 'reply'].some((k) => Object.prototype.hasOwnProperty.call(extra, k))) {
        extra = { ...extra };
        delete extra.partner;
        delete extra.reply;
    }
    const entry = {
        ts: new Date().toISOString(),
        version: appVersion,
        // The conversation in progress, or null between conversations. Minting an id
        // here started the NEXT conversation's file at the error's time, so a later real
        // conversation was filed under it, mis-dated and too long (CR-048). Accepted
        // cost: an error before a conversation's first write carries no id.
        conversation: currentConversationId || null,   // matches the <id>.json log file
        context: asciiForLog(context),
        message: asciiForLog(message),
    };
    // Plain text in every sink, extra included (CR-193): the AI's reply and the
    // recognizer's text often carry dashes and curly quotes. Punctuation only, so
    // accented letters in a name survive.
    if (extra && typeof extra === 'object' && !Array.isArray(extra)) {
        extra = Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, typeof v === 'string' ? asciiForLog(v) : v]));
    }
    if (extra != null) entry.extra = extra;
    try {
        const log = loadErrorLog();
        log.push(entry);
        while (log.length > ERROR_LOG_MAX) log.shift();
        localStorage.setItem(ERROR_LOG_KEY, JSON.stringify(log));
    } catch { /* ignore quota/serialize issues */ }
    appendErrorFile(entry);          // fire-and-forget to the data folder (errors.log)
    logErrorToConversation(entry);   // and interleave it into the conversation JSON (Ken)
    try { console.error(`[${entry.context}] ${entry.message}`, extra ?? ''); } catch { /* ignore */ }
    // Let the UI put up a non-verbal heads-up (faint-red transcript) without
    // storage depending on the UI layer. Any logged error trips it.
    try { window.dispatchEvent(new CustomEvent('aac-error-logged', { detail: { ...entry, quiet } })); } catch { /* non-DOM context */ }
    return entry;
}

// Also record the error INSIDE the current conversation's JSON log, interleaved in
// time order with the turns (Ken, July 2026) — so the conversation file itself
// shows what went wrong and when, not only the separate errors.log. Written as it
// occurs (flushed immediately), so a lock-up/crash can't lose it. Skipped for a
// private (unsaved) conversation, or when no data folder is granted. The error's
// own timestamp (entry.ts) is used, so sorting exchanges by time is exact.
async function logErrorToConversation(entry) {
    if (!conversationSaving || !dirHandle) return;
    try {
        // Only into a conversation that already has a file - never start one (CR-048).
        if (!currentLogData) return;
        currentLogData.exchanges.push({
            timestamp: entry.ts,
            role: 'error',
            context: entry.context,
            message: entry.message,
            version: entry.version,
            ...(entry.extra != null ? { extra: entry.extra } : {}),
        });
        await flushLog();
    } catch { /* best effort — never break the flow */ }
}

// Appends are lined up one after another (CR-216): each one copies the file, adds
// its line and closes, and the last close wins - so two errors at the same moment
// both started from the same copy and the first line was lost.
let errorFileChain = Promise.resolve();
function appendErrorFile(entry) {
    errorFileChain = errorFileChain.then(() => writeErrorLine(entry)).catch(() => {});
    return errorFileChain;
}

async function writeErrorLine(entry) {
    if (!dirHandle) return;
    try {
        const line = `${entry.ts} v${entry.version} conv=${entry.conversation} [${entry.context}] ${entry.message}`
            + (entry.extra ? ` | ${JSON.stringify(entry.extra)}` : '') + '\n';
        const fh = await dirHandle.getFileHandle('errors.log', { create: true });
        const writable = await fh.createWritable({ keepExistingData: true });
        const file = await fh.getFile();
        await writable.seek(file.size);   // append
        await writable.write(line);
        await writable.close();
    } catch { /* best effort — don't interrupt the app */ }
}

// --- Metrics log (August 16 2026) -------------------------------------------
// One JSON line per event in `metrics.log`, the permanent detailed record for
// offline analysis. The weekly report carries only the rolled-up tally; this file is
// what you read when a tally raises a question the tally cannot answer.
//
// ⚠ BUFFERED, unlike errors.log, and the reason is frequency. An error is rare, so a
// file open per error costs nothing. Events fire many times a minute during a live
// conversation, and opening a writable handle inside the speech path would be a real
// cost on a tablet. Lines accumulate and go out together.
//
// It carries no words: metrics.js drops anything that is not a count, a duration or a
// small category before it reaches here. That is enforced there rather than here so
// that the ring buffer and the weekly report get the same guarantee from one place.
const METRICS_FLUSH_LINES = 40;
const METRICS_FLUSH_MS = 10000;
let metricsBuffer = [];
let metricsTimer = null;
let metricsWriting = false;
let metricsFlushAgain = false;

export function appendMetricsFile(entry) {
    if (!dirHandle) return;
    try {
        metricsBuffer.push(JSON.stringify(entry));
    } catch { return; /* unserializable — drop it rather than break the caller */ }
    if (metricsBuffer.length >= METRICS_FLUSH_LINES) { flushMetricsFile(); return; }
    if (metricsTimer) return;
    try { metricsTimer = setTimeout(flushMetricsFile, METRICS_FLUSH_MS); }
    catch { flushMetricsFile(); }
}

export async function flushMetricsFile() {
    // A flush asked for while one is writing runs again when that write ends, rather
    // than cancelling the timer and leaving the lines with nothing to write them
    // (CR-156) - the page-hide flush could land in exactly that gap.
    if (metricsWriting) { metricsFlushAgain = true; return; }
    if (metricsTimer) { try { clearTimeout(metricsTimer); } catch { /* ignore */ } metricsTimer = null; }
    if (!dirHandle || !metricsBuffer.length) return;
    // A second flush arriving mid-write would seek to a stale length and overwrite
    // what the first one is still putting down, so the lines are taken and the write
    // is serialized. On failure they go BACK on the front of the buffer: a flush that
    // failed because the folder handle went stale should not lose the events.
    metricsWriting = true;
    const lines = metricsBuffer;
    metricsBuffer = [];
    try {
        // One file per month (CR-290). Appending copies the whole file, so a single
        // file that grows for the life of the install made every save heavier, and
        // OneDrive uploaded all of it each time. Older months are kept as they are.
        const fh = await dirHandle.getFileHandle(metricsFileName(), { create: true });
        const writable = await fh.createWritable({ keepExistingData: true });
        const file = await fh.getFile();
        await writable.seek(file.size);   // append
        await writable.write(lines.join('\n') + '\n');
        await writable.close();
    } catch {
        metricsBuffer = lines.concat(metricsBuffer);
    } finally {
        metricsWriting = false;
        if (metricsFlushAgain || metricsBuffer.length >= METRICS_FLUSH_LINES) {
            metricsFlushAgain = false;
            if (metricsBuffer.length) flushMetricsFile();
        } else if (metricsBuffer.length && !metricsTimer) {
            metricsTimer = setTimeout(flushMetricsFile, METRICS_FLUSH_MS);
        }
    }
}

// --- Usage tracking ---

/*
 * Input tokens are counted in THREE buckets because prompt caching bills them at
 * three different rates: fresh input at full price, a cache write at 1.25x, and a
 * cache read at 0.1x. Summing them into one number would misprice the bill by
 * whatever the hit rate happens to be. cacheWrite/cacheRead are 0 for every call
 * that isn't cached (only generateResponses is), and stay 0 for a profile saved
 * before caching shipped — so an old settings blob reads back as it always did.
 */
export function loadUsage() {
    const settings = loadSettings();
    return {
        inputTokens: settings.usageInputTokens ?? 0,
        outputTokens: settings.usageOutputTokens ?? 0,
        cacheWriteTokens: settings.usageCacheWriteTokens ?? 0,
        cacheReadTokens: settings.usageCacheReadTokens ?? 0,
        since: settings.usageSince ?? new Date().toISOString()
    };
}

// Takes an object rather than positional args: the number of token buckets has now
// changed twice, and a caller that passes three of four positionally is a silent
// mispricing rather than an error.
export function addUsageTokens({ input = 0, output = 0, cacheWrite = 0, cacheRead = 0 } = {}) {
    const settings = loadSettings();
    if (!settings.usageSince) settings.usageSince = new Date().toISOString();
    settings.usageInputTokens = (settings.usageInputTokens ?? 0) + input;
    settings.usageOutputTokens = (settings.usageOutputTokens ?? 0) + output;
    settings.usageCacheWriteTokens = (settings.usageCacheWriteTokens ?? 0) + cacheWrite;
    settings.usageCacheReadTokens = (settings.usageCacheReadTokens ?? 0) + cacheRead;
    saveSettings(settings);
}

export function resetUsage() {
    const settings = loadSettings();
    settings.usageInputTokens = 0;
    settings.usageOutputTokens = 0;
    settings.usageCacheWriteTokens = 0;
    settings.usageCacheReadTokens = 0;
    settings.usageSince = new Date().toISOString();
    settings.usageSttSeconds = 0;
    settings.usageTtsCharacters = 0;
    saveSettings(settings);
}

// Seconds of audio actually uploaded to a paid transcription service. Counted
// because transcription is billed per second of audio and, unlike the AI calls,
// runs while nobody is doing anything deliberate — so it is the cost most likely
// to surprise someone. Kept in the same counter set as the tokens, and cleared by
// the same reset. Excluded from profiles/backups only in the sense that the whole
// usage set is (see PROFILE_EXCLUDE).
export function loadSttSeconds() {
    return loadSettings().usageSttSeconds ?? 0;
}

export function addSttSeconds(seconds) {
    if (!(seconds > 0)) return;
    const settings = loadSettings();
    if (!settings.usageSince) settings.usageSince = new Date().toISOString();
    settings.usageSttSeconds = (settings.usageSttSeconds ?? 0) + seconds;
    saveSettings(settings);
}

// Characters sent to a paid voice service. Counted for the same reason as the
// transcription seconds: it is billed per character, and repeated phrases served
// from the cache cost nothing — so a raw "words spoken" figure would overstate it
// and the only honest number is what was actually submitted.
export function loadTtsCharacters() {
    return loadSettings().usageTtsCharacters ?? 0;
}

export function addTtsCharacters(characters) {
    if (!(characters > 0)) return;
    const settings = loadSettings();
    if (!settings.usageSince) settings.usageSince = new Date().toISOString();
    settings.usageTtsCharacters = (settings.usageTtsCharacters ?? 0) + characters;
    saveSettings(settings);
}

export function loadPlaceholderSettings() {
    const settings = loadSettings();
    return {
        // 2s default (Ken, August 7 2026, was 4s): a set of suggestions takes about
        // 4 seconds to arrive, so a placeholder timed to land at 4s arrives with the
        // options rather than covering the wait for them.
        initialDelay: checkedNumber('initialDelay', settings.initialDelay, 2),
        subsequentDelay: checkedNumber('subsequentDelay', settings.subsequentDelay, 10),
        // Cap on placeholders spoken per turn of the other person, however many pauses
        // it has (Ken, November 13 2026; it was per pause before). Default 2 so the user
        // hears at most one "I heard you" placeholder plus one "still thinking" placeholder
        // — two different roles, never two same-category placeholders back to back.
        // 0 = none (the user finds placeholders artificial/robotic); -1 = no limit.
        maxPlaceholders: checkedNumber('maxPlaceholders', settings.maxPlaceholders, 2),
        // Seconds added to the initial delay for each exchange already had in this
        // conversation, so the app eases off rather than piping up every single time
        // (Ken, September 8 2026: "it begins to sound overbearing after about the
        // third time"). 0 = never change, which is how it behaved before this existed.
        //
        // Default 2 because the growth has to outrun the round-trip to do anything at
        // all: a set of suggestions takes roughly 4-8 seconds, so at 2s a placeholder
        // is certain on every turn, and only from the third exchange (2 -> 4 -> 6) does
        // the wait pass the point where the cards usually arrive on their own.
        placeholderEaseOff: checkedNumber('placeholderEaseOff', settings.placeholderEaseOff, 2)
    };
}

export function savePlaceholderSettings(initialDelay, subsequentDelay, maxPlaceholders, placeholderEaseOff) {
    const settings = loadSettings();
    settings.initialDelay = initialDelay;
    settings.subsequentDelay = subsequentDelay;
    if (maxPlaceholders !== undefined) settings.maxPlaceholders = maxPlaceholders;
    // Omitted keeps the stored value rather than resetting it, matching maxPlaceholders
    // above: the three-argument form is used widely in the tests and must stay safe.
    if (placeholderEaseOff !== undefined) settings.placeholderEaseOff = placeholderEaseOff;
    saveSettings(settings);
}

/* Everything the app keeps is about to be deleted (uninstall.js, Ken, November 22
 * 2026). Lets go of the data folder so that nothing more is written to it - every
 * writer here checks for a folder first - and hands back the folder that was in use,
 * which the deleting needs. Writes already under way finish first, so none of them
 * lands after the delete; each wait is capped, so one that never ends cannot hold it
 * up. The conversation in progress is dropped without being written. */
export async function releaseForUninstall() {
    conversationSaving = false;
    metricsBuffer = [];
    if (metricsTimer) { try { clearTimeout(metricsTimer); } catch { /* ignore */ } metricsTimer = null; }
    const handle = dirHandle;
    const kind = backend;
    dirHandle = null;
    backend = BACKEND.NONE;
    conversationDirHandle = null;
    primedHandle = null;
    pendingPermission = null;
    const capped = (p) => Promise.race([p, new Promise((r) => setTimeout(r, 2000))]);
    await capped(Promise.allSettled([errorFileChain, logWriteChain]));
    for (let waited = 0; metricsWriting && waited < 2000; waited += 50) {
        await new Promise((r) => setTimeout(r, 50));
    }
    resetConversationId();
    return { handle, kind };
}
