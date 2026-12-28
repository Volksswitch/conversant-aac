import * as stt from './stt.js';
import * as tts from './tts.js';
import * as llm from './llm.js';
import * as ui from './ui.js';
import * as storage from './storage.js';
import * as micCheck from './mic-check.js';
import * as audioClock from './audio-clock.js';
import * as placeholders from './placeholders.js';
import * as engine from './engine.js';
import * as convLogic from './conversation-logic.js';
import * as worldview from './worldview.js';
import * as relationships from './relationships.js';
import { goalItems } from './partner-profile.js';
import * as places from './places.js';
import * as topics from './topics.js';
import * as sourceMaterial from './source-material.js';
import * as qs from './question-session.js';
import * as worldviewUI from './worldview-ui.js';
import * as keyboard from './keyboard.js';
import * as prediction from './prediction.js';
import { LAYOUT_LIST, LAYOUTS } from './keyboard-layouts.js';
import * as layoutSuggestions from './layout-suggestions.js';
import * as orientationLock from './orientation-lock.js';
import * as viewport from './viewport.js';
import * as convLayout from './conv-layout.js';
import * as expressItems from './express-items.js';
import * as pronunciation from './pronunciation.js';
import * as expressPanel from './express-panel.js';
import * as expressBands from './express-bands.js';
import * as expressAudio from './express-audio.js';
// Named voiceProfile, not voice: app.js already uses `voice` as the loop variable
// for a SpeechSynthesisVoice in the two TTS pickers, and a module shadowed inside
// those callbacks would fail silently rather than loudly.
import * as voiceProfile from './voice.js';
import * as expressEditor from './express-editor.js';
import * as controlPhrases from './control-phrases.js';
import * as controlEditor from './control-phrases-editor.js';
import * as spokenWordsEditor from './spoken-words-editor.js';
import * as learnedWordsEditor from './learned-words-editor.js';
import * as placeholderPhrases from './placeholder-phrases.js';
import * as placeholderEditor from './placeholder-editor.js';
import * as phraseAudio from './phrase-audio.js';
import * as fillIns from './fill-ins.js';
import * as whatsNew from './whats-new.js';
import * as chime from './chime.js';
import * as practiceScenarios from './practice-scenarios.js';
import * as practiceTour from './practice-tour.js';
import * as practiceLibrary from './practice-library.js';
import * as practiceEditor from './practice-editor.js';
import * as dataTransfer from './data-transfer.js';
import * as platform from './platform.js';
import * as keyguardDesign from './keyguard-design.js';
import * as sttDeepgram from './stt-deepgram.js';
import * as ttsDeepgram from './tts-deepgram.js';
import * as ttsAzure from './tts-azure.js';
import * as ttsRest from './tts-rest.js';
import { TTS_PROVIDERS, STT_PROVIDERS, pickOtherVoice } from './speech-catalog.js';

/*
 * The company name shown beside a speech charge on the About tab — the one the user
 * holds an account with and gets a bill from. Deepgram and Azure predate the catalog
 * and are named here; the rest take the label the catalog already carries, so adding a
 * service does not mean remembering to add its name in a second place.
 */
const SPEECH_COMPANY = {
    deepgram: 'Deepgram',
    azure: 'Microsoft Azure',
    ...Object.fromEntries(Object.entries(TTS_PROVIDERS).map(([id, p]) => [id, p.label])),
};
import * as sttAzure from './stt-azure.js';
import { confirmDanger, chooseDanger, confirmNeutral, confirmFolderChoice, showBusy, showNotice, askForText } from './confirm-dialog.js';
import * as uninstall from './uninstall.js';
import * as singleInstance from './single-instance.js';
import * as helpMode from './help-mode.js';
import * as usageSummary from './usage-summary.js';
import * as diagnostics from './diagnostics.js';
import * as weeklySend from './weekly-send.js';
import * as metrics from './metrics.js';
import { makeCollapsible } from './sections.js';
import { whenIdle as voiceHarvestIdle } from './voice-refresh.js';
import * as reviewUI from './review-ui.js';
import * as tapGuard from './tap-guard.js';
import * as switchAccess from './switch-access.js';
import * as mouseExtras from './mouse-extras.js';
import { makeTag } from './press-again.js';
import { SWITCH_APP_SETTINGS, changedFromStart, methodsFor } from './switch-settings.js';
import * as audioSession from './audio-session.js';
import * as screenMeasure from './screen-measure.js';
import * as beforeYouUse from './before-you-use.js';

// The platform verdict on partner capture (see platform.js), or null when capture
// is expected to work. Non-null drives the pre-start warning; it does NOT by
// itself disable anything — see applyListenAvailability.
let listeningUnavailable = null;

// Disable the Listen control ONLY where there is no recognizer to call at all —
// never merely because this platform measured unreliable (Ken, July 30 2026:
// "for now, don't disable the listening function… give Safari every opportunity to
// surprise us"). The user is warned before they start and then allowed to try; a
// measurement taken on one build of one iPadOS should not permanently refuse to
// attempt something Apple may have since fixed. Where the API is genuinely absent
// there is nothing to attempt, so the button would silently do nothing — that case
// stays disabled.
//
// Practice Mode is exempt even then: that same button never opens the microphone,
// it cues the AI partner to speak. Rehearsing without a mic matters most precisely
// on a device that cannot listen, so the disable must not reach it. Re-applied
// whenever practice starts or ends.
function applyListenAvailability() {
    const btn = document.getElementById('listenBtn');
    if (!btn) return;
    const noRecognizer = !!listeningUnavailable && listeningUnavailable.apiPresent === false;
    const blocked = noRecognizer && !practiceMode;
    btn.disabled = blocked;
    if (blocked) btn.title = listeningUnavailable.reason + ' ' + listeningUnavailable.remedy;
    // Not blocked: let the normal renderer put the icon and its tooltip back.
    // isListening is false on every path that reaches here, so this cannot fire
    // the start-of-listening chime (which needs a false→true edge).
    else ui.setListenButtonState(isListening);
}

// Point-release version shown in Settings → About. Bump alongside the
// sw.js CACHE_VERSION on every release so beta testers can report exactly
// which build they're on.
const APP_VERSION = '0.15.53';

// The exact commit this build came from. Rewritten by the deploy workflow (it
// substitutes the placeholder below); a copy served from the working tree keeps
// the placeholder and reports "dev".
//
// Why this exists: the version alone can't answer "am I looking at the delivery I
// just pushed?" — several pushes share one version during a dev cycle, and the
// version lives in Settings → About, which is unreachable until Start has run. So
// when start-up is what's broken, there was no way to tell a new build from a
// cached old one (Ken, July 30 2026). This shows on the pre-start screen, before
// anything can go wrong.
const BUILD_STAMP = '@@BUILD@@';
const BUILD_ID = BUILD_STAMP.startsWith('@@') ? 'dev' : BUILD_STAMP;
// The cache name this page's code belongs to, in sw.js's CACHE_VERSION format.
// sw-register.js compares it with the worker that takes control, so a page that
// already runs the new release is not reloaded back to the Start screen.
window.__aacPageBuild = `aac-v${APP_VERSION}-${BUILD_STAMP}`;

// The known-issues list lives on the web, not in the app (Ken, August 9 2026), so
// it stays current between releases and can be corrected without one. Named here
// and in the Beta Test Plan; if it ever moves, both change.
const KNOWN_ISSUES_URL = 'https://volksswitch.org/index.php/conversant-aac-known-issues/';

const conversationHistory = [];
let isListening = false;
let lastPalette = [];
// Practice Mode (§8): the AI plays the partner; the mic is bypassed. When active,
// the listen/response/teardown paths fork to the practice equivalents below.
let practiceMode = false;
let practiceScenario = null;
// Opening lines the AI wrote for a practice scenario the user opens. Put ahead of the
// ordinary openers by applyControlPhrases; emptied when the practice ends.
let practiceOpeners = [];
// The controls tour's position, when the chosen "scenario" is the tour (it carries
// `steps` instead of a partnerPersona). Null in every other practice session and in
// every real conversation.
let tour = null;
// Raw, combined speech-to-text for the partner's current (uncommitted) turn.
// Grows across silence periods until the user picks a response.
let currentPartnerText = '';
// The partner text whose classification the engine last took in (CR-079). A refresh
// or a regenerate that would replace a reprompt still on its way checks this: if the
// newest words were never classified, a goodbye, a "What?" or an offered menu would be
// lost, so it runs the full generation instead.
let lastIngestedPartnerText = '';
/* Words in the partner's turn the model suspects the recognizer got wrong, from the
 * most recent generation for THIS turn (llm `heard_uncertain`). Recorded onto the
 * saved turn when it is committed, so the weekly report can say how often the
 * microphone is struggling -- and, because turns carry who and where, whether it
 * struggles more with a particular person or in a particular room.
 *
 * Overwritten rather than accumulated: each pause re-sends the FULLER utterance, so
 * the latest answer is about the whole turn and the earlier ones are about fragments
 * of it. null = the AI has not checked this turn, which is not the same as an empty
 * list: it checked and doubted nothing.
 *
 * (!) TAKEN AND CLEARED BY commitExchange, NEVER BY ITS CALLERS. Every caller used to
 * empty it beside currentPartnerText, before the commit read it, so from 0.8.3 to
 * 0.15.48 no real conversation recorded a doubted word (found December 24 2026). */
let currentPartnerUncertain = null;
// The alternatives the partner has on the table right now ("mild","moderate",
// "severe") — from the classification's offered_options. They fill the Express
// Panel's reserved choice cells so the user can ask for the full four-response
// treatment of one of them; [] whenever no closed set is open.
let offeredChoices = [];
// A number the partner asked for ("on a scale of one to ten", "how many?"), rather
// than a choice between named things. Never set at the same time as offeredChoices —
// a scale of ten is not ten buttons, it is the number pad (Ken, August 22 2026).
let offeredRange = null;
// True while the composer is open to answer a number question, which is the only
// state in which Enter speaks instead of inserting a line break.
let composerForNumber = false;
// How the user has steered THIS partner turn: a tapped choice chip and/or the
// text they typed into Reframe. "New N" must re-apply it (Ken, July 27 2026 —
// pressing it after choosing "milk" was throwing the choice away and coming back
// with all three options): "give me different options" means different options
// UNDER THE SAME STEERING, not a reset. The two are independent — a chip replaces
// the chip, Reframe text replaces the text — and both last only as long as the
// partner turn they steer, which is what keeps Reframe one-shot ACROSS turns
// (the standing v0.3.20 decision) while making it stick WITHIN one.
let activeSteer = { focusChoice: null, steer: null, lead: null };
// Bumped whenever a speaking button that does NOT consume the partner turn (Say
// again / Hold on / Wind down) fires, so an already-in-flight generateOptions won't
// re-schedule a placeholder after the user has acted — WITHOUT discarding the
// response options it's still producing (that's why this is separate from
// generationToken, which a response selection uses to cancel generation outright).
let placeholderEpoch = 0;
// Set while Listen has been turned off but the microphone waits for a holding phrase
// to finish (see toggleListening). Holds a token so a later tap can cancel it.
let micClosePending = null;
// Cumulative audio (seconds) the paid transcription backend has uploaded since it
// was last started — the source reports a running total, so this holds the last
// value seen in order to store only the increment.
let sttBilledThisSession = 0;
// Abort placeholders now AND stop an in-flight generation from restarting one.
function abortPlaceholders() {
    placeholders.stop();
    placeholderEpoch++;
}
// Index in conversationHistory of the partner's current turn ONCE it has been
// promoted from the bottom "live" line into the ordered history — which happens
// when a user turn (a Say-again / Hold on / Ask-them-to-repeat command) is logged
// mid-turn, so that user turn renders AFTER the partner turn (mirroring the
// transcript, where the partner turn is written at its pause). -1 = not promoted
// (still the live line). Reset per partner turn; commitExchange finalizes it.
let pendingPartnerHistoryIdx = -1;
let promotedPartnerPrefix = '';
// What the other person had said when the user PROMISED an answer ("Give me a second").
// Their question is still owed, so the turn stays open and its whole text is still what
// the AI answers; but that much is already filed above the promise, so what they say
// next is shown and saved as a new line below it (Ken, December 24 2026).
let filedPartnerText = '';
// Increments on every silence period / reset so that a slower, earlier
// option-generation round-trip can't overwrite a newer one — latest wins.
let generationToken = 0;
// Auto-resume gate (CLAUDE.md Further Design Thoughts #4): listening is never
// started automatically at app startup. The user must manually invoke Start
// Listening at least once per session before auto-resume can fire; a manual
// Stop re-arms the requirement. Set true by a manual start, false by a manual
// stop. The automatic stop when a response is selected does NOT clear it — that
// is exactly the boundary auto-resume is meant to continue past.
let manualListenArmed = false;

// Active influencer TOGGLES from the Express Panel (Ken, June 26 2026). One
// active Partner (who the user is talking with), one active Feeling (current
// mood) and one active Place (where the user is) at a time. The Partner
// personalizes openers + tells the AI who the partner is; the Feeling steers the
// tone of suggestions; the Place is Phase-2 situational awareness without GPS —
// it tells the AI the setting, which shapes what a plausible response even is
// (Ken, August 3 2026). Persist across an exchange; cleared only by tapping the
// same toggle again or picking another.
let activePartner = null;
let activeFeeling = null;
let activePlace = null;
// "JUST LISTENING" (Ken, December 7 2026). The user is overhearing other people, not
// being spoken to, and may want to join in. While it is on: no holding phrases
// (placeholders.setQuiet), the options are ways to join in (buildSituationBlock), and
// a new set replaces the one on screen no faster than the "keep options up" setting
// (requestOptions). Saying anything turns it off (speakUserStatement), and so does End
// conversation. Without telling speakers apart the app cannot know who is being
// addressed, so the user says so.
let justListening = false;
// "Taking questions" (Ken, December 20 2026): the other ROLE. The user is the center of
// attention, so a question gets four answers drawn from the topic that is on, up to a
// paragraph long. A role is its own Context dimension, separate from the topic, which
// only picks the documents. The two roles exclude each other; the default role
// ("Chatting") needs no button.
let takingQuestions = false;
let jlTimer = null;      // a request waiting for the set on screen to have been up long enough
let jlBusy = false;      // a request is on its way
let jlAgain = false;     // the other people said more while it was on its way
let jlShownAt = 0;       // when the set on screen arrived
// The TOPIC switched on (November 9 2026): while one is, each question gets four
// answers drawn from its documents. Cleared at End conversation, like a partner.
let activeTopic = null;

// QUESTION SESSIONS (November 9 2026). While the active place is a talk that is switched
// on, each audience question gets four ANSWERS from the talk's documents instead of the
// usual four kinds of reply. See generateTalkAnswers.
//   talkQuestion  the question the answers on screen answer, kept after an answer is
//                 spoken so "New 4" and Reframe still work on it
//   talkSaid      answers spoken so far this conversation, so the AI refers back
//                 instead of repeating a point (rule 8)
let talkQuestion = '';
let talkSaid = [];
//   talkUnclear   words in the question too vague to answer without asking, offered as
//                 "What do you mean by...?" buttons at the end of the Flex band
//   talkClarify   set once one is asked: { question, word }, so the explanation that
//                 follows is answered together with the question it explains
let talkUnclear = [];
let talkClarify = null;

// The GOALS switched on for this conversation - goal key -> which list it came from.
//
// SEVERAL AT ONCE, NOT ONE VALUE, and that is Ken's decision rather than a
// convenience (Ken, September 10 2026): every goal is the same kind of thing, they
// are ordered rather than typed, and more than one can be in force at once - "talk
// about last night's argument" and "keep the relationship" is a normal pair, and one
// value could not say it.
//
// ⚠ THE SOURCE IS STORED WITH THE KEY BECAUSE THE THREE SOURCES EXPIRE AT DIFFERENT
// MOMENTS, and a plain set could not express that. A goal taken from a PERSON's list
// belongs to that person, so switching partner drops it - otherwise it goes on
// steering the AI while somebody else's buttons are on screen with nothing lit to say
// so. A goal taken from a PLACE's list dies the same way when the place changes. A
// GENERAL goal belongs to the conversation and survives both, because it was never
// about who or where: it is what the user came to this conversation to do.
let activeGoals = new Map();

// Conversation privacy (Ken, July 2026): when true, the current conversation is
// NOT written to the data folder — the user may want a conversation that can't be
// retrieved later. Seeded from the Settings default at the start of each
// conversation; the Command Bar "Don't save" button toggles it live.
let conversationPrivate = false;

// True while the app is speaking one of the USER's OWN statements (a selected
// response, composed text, an Express phrase, an opener/closer, a repaired
// utterance, or "Ask them to repeat" / "Repeat what I said"). The user's statements
// are shown directly in the transcript, so they must NOT also appear as the
// tentative "now-playing" pre-text line (Ken) — that line is reserved for
// system-generated placeholder speech the user can't otherwise see.
//
// "Hold on" is deliberately NOT in that list any more: it is a placeholder the user
// fires themselves, so it goes to the now-playing line like every other placeholder
// and into no transcript at all. It still sets this flag, because nothing may speak
// over it either — hence the second flag below.
let speakingUserStatement = false;
// ...unless this particular statement is one the user cannot account for. See
// speakUserStatement's `announce` option.
let announcingUserStatement = false;

/* Speak text that IS the user's own statement: suppress the now-playing pre-text
 * line for its duration (the statement is already in the transcript).
 *
 * `announce: true` keeps the now-playing line, for a statement that goes into NO
 * transcript - today that is "Hold on" alone, and the reason is that it draws a
 * phrase at RANDOM from the placeholder pool (Ken, comment 76). The user pressed
 * the button, so they know something was said; they do not know WHICH of their
 * phrases their own voice just used, and that is exactly the speech the line
 * exists for. It still holds the gate, so an automatic placeholder cannot barge
 * over it.
 */
// Only the LATEST statement may clear the flag (CR-077): when a second tap cuts the
// first statement off, the first call's ending must not declare the user silent
// while the second is still playing - that let a placeholder start over it.
let statementSeq = 0;
// Module-level so it guards across Settings opens, not only within one (CR-084).
let azureFetchInFlight = false;
// Asked for again while one was in flight: run once more with the key and region as
// they are then, or a value typed during the fetch was never looked up (CR-291).
let azureRefetchPending = false;
let azureRefetchTimer = null;
// Bumped by terminateConversation (CR-078). speakUserStatement RETURNS whether the
// conversation it spoke into is still the current one: ending a conversation cuts the
// speech short and clears everything, so a caller that carried on would put the
// cut-off reply back on the empty screen, record the partner's line twice, bring the
// goodbye cards back, or turn the microphone on after End. Every caller stops on false.
let conversationEpoch = 0;
async function speakUserStatement(text, { announce = false, display = null } = {}) {
    // Saying anything means the user has joined the conversation (Just listening).
    if (justListening) setJustListening(false);
    const epoch = conversationEpoch;
    const mine = ++statementSeq;
    speakingUserStatement = true;
    announcingUserStatement = announce;
    // The user's words WAIT for a holding phrase already playing (Ken, October 9 2026):
    // two phrases on top of each other make both hard to understand. A holding phrase
    // is a second or so; whenDone is capped in case one never reports its end. If the
    // conversation ended or a later statement took over meanwhile, nothing is said.
    // Then a half-second gap (Ken, October 9 2026), or the user's words sound like the
    // end of the holding phrase. Only when there was a phrase to wait for.
    if (placeholders.isPlaying()) {
        try { await placeholders.whenDone(); } catch { /* never block the user's words */ }
        await new Promise((r) => setTimeout(r, 500));
    }
    if (epoch !== conversationEpoch || mine !== statementSeq) {
        if (mine === statementSeq) { speakingUserStatement = false; announcingUserStatement = false; }
        return false;
    }
    try { await tts.speak(text, display && display !== text ? { display } : {}); }
    finally {
        if (mine === statementSeq) { speakingUserStatement = false; announcingUserStatement = false; }
    }
    return epoch === conversationEpoch;
}

// Spoken help in Settings: arm the "?", then tap a control, its label, or a tab to
// hear what it does. See help-mode.js for the interaction model and why every tap is
// intercepted before the control sees it.
let speakingHelp = false;

// Kept so help can be disarmed EXPLICITLY wherever Settings closes (CR-287): the
// dialog's own close event is not reliable here (see the v0.2.17 finding), and a
// missed reset left the "?" armed on the next visit.
let spokenHelp = null;
function resetSpokenHelp() { try { if (spokenHelp) spokenHelp.reset(); } catch { /* best effort */ } }

function initSpokenHelp() {
    spokenHelp = helpMode.init({
        dialog: document.getElementById('settingsDialog'),
        helpBtn: document.getElementById('settingsHelpBtn'),
        speak: async (text) => {
            // Suppressed from the now-playing line for the same reason a user
            // statement is: that line is for speech the user cannot otherwise
            // account for, and help is something they just asked for.
            speakingHelp = true;
            // The SAME selection Practice Mode uses, and BOTH backends, so the rule
            // holds whichever voice the user is on — see the note above pickPartnerVoice.
            try { await tts.speak(text, partnerVoiceOptions()); }
            finally { speakingHelp = false; }
        },
        cancel: () => tts.cancel(),
        // No entry: say the control's own label rather than nothing. Silence would
        // read as a broken feature, and the label is usually informative on its own.
        labelFor: (key, groupEl) => {
            const id = key && key.startsWith('control:') ? key.slice('control:'.length) : null;
            const own = id && document.querySelector(`#settingsContent label[for="${CSS.escape(id)}"]`);
            const label = own || (groupEl && groupEl.querySelector('label'));
            return label ? label.textContent.trim() : '';
        },
    });
}

// WHICH VOICE READS THE HELP — the practice partner's, on every platform and both
// backends (Ken, Aug 2 2026: "This sounds like the right thing to do regardless of
// platform").
//
// The reason it generalizes is that help and the practice partner have the SAME two
// requirements, and they pull against each other: the voice must be audibly NOT the
// user's — otherwise the app explaining itself sounds like the user saying it — and
// it must be intelligible. `pickPartnerVoice` already resolves exactly that tension:
// it excludes novelty voices, prefers a different voice in the SAME language, and
// falls back to the user's own when no usable alternative exists. One selection,
// both features, no third voice for the user to discover and no way to configure.
//
// The iPad is what made the tension visible rather than what caused it. Ken: "there's
// only one non-silly voice available on an iPad. If they choose the one non-silly
// voice as their own, then a tool tip would be read in what might be an unintelligible
// voice." That is the sharpest case, not a special one — picking "any voice that is
// not theirs" is wrong on Windows too, just less catastrophically.
//
// BOTH backends, which the first cut got wrong: it passed only `voiceURI`, so on a
// paid Deepgram voice the override was ignored and help spoke in the user's OWN Aura
// voice — intelligible, but indistinguishable from them, which is half the point lost.
// Passing `auraModel` as well mirrors what advancePracticePartner does.
//
// CONSEQUENCE, so it is not a surprise: help and the practice partner sound alike, and
// Settings → Speech → "Practice partner voice" changes both. That is the lever the
// user has over the help voice; without the coupling there would be none at all.

function applyPrivacyState() {
    storage.setConversationSaving(!conversationPrivate);
    prediction.setLearning(!conversationPrivate);   // typed words are not learned either (CR-012)
    ui.setPrivacyState(conversationPrivate);
}

// What the partner has said so far this turn, at the moment the user acts. The
// live STT transcript is more complete than currentPartnerText (which is only
// refreshed at each silence checkpoint), so interrupting the partner mid-utterance
// — e.g. an instant "Bye" before they've paused — still records what they'd said
// up to that point instead of dropping it (Ken). Falls back to currentPartnerText.
function heardPartnerText() {
    return (stt.getCurrentTranscript() || currentPartnerText || '').trim();
}

// The part of the open turn not yet filed above a promise; all of it when there was none.
function newPartnerWords(text) {
    return convLogic.wordsAfter(text, filedPartnerText);
}

// The conversation as the AI is sent it. With nothing new said since a promise, their
// question itself is still what is being answered.
function requestHistory(partnerText) {
    return convLogic.historyForRequest(conversationHistory, newPartnerWords(partnerText) || partnerText,
        pendingPartnerHistoryIdx, promotedPartnerPrefix);   // CR-127
}

// The user promised an answer. File what the other person had said when the promise was
// chosen, then the promise, and leave their turn open so whatever they say next goes on
// a new line below it.
function fileTurnAtPromise(promise, heardAtTap) {
    const before = newPartnerWords(heardAtTap);
    if (pendingPartnerHistoryIdx >= 0 && conversationHistory[pendingPartnerHistoryIdx] && before) {
        conversationHistory[pendingPartnerHistoryIdx].text = before;
    }
    logSpokenUserTurn(promise, before);
    finalizePendingPartnerTurn();
    pendingPartnerHistoryIdx = -1;
    promotedPartnerPrefix = '';
    filedPartnerText = heardAtTap;
    // Anything they said while the promise was being spoken already belongs below it.
    const since = newPartnerWords(heardPartnerText());
    if (since) {
        ui.setLiveTranscript(since);
        storage.logPartnerInterim({ rawTranscript: since, partner: partnerStamp() });
    }
}

// Show the partner's in-progress text. Normally the bottom "live" line; but once
// the turn has been promoted into the history (a user turn was logged mid-turn),
// keep updating THAT entry in place so the partner turn stays correctly positioned
// above the later user turn (no duplicate live line).
function updatePartnerLive(fullText) {
    const text = newPartnerWords(fullText);
    if (pendingPartnerHistoryIdx >= 0 && conversationHistory[pendingPartnerHistoryIdx]) {
        conversationHistory[pendingPartnerHistoryIdx].text = text;
        ui.renderConversation(conversationHistory);
        ui.setLiveTranscript('');
    } else {
        ui.setLiveTranscript(text);
    }
}

// Promote the live partner turn into the conversation history so a user turn logged
// now renders AFTER it (mirroring the transcript). Idempotent per turn (guarded by
// pendingPartnerHistoryIdx); commitExchange finalizes this entry. No-op when there's
// no live partner text.
function flushLivePartnerToHistory(raw = newPartnerWords(heardPartnerText())) {
    if (pendingPartnerHistoryIdx >= 0) return; // already promoted this turn
    if (!raw) return;
    conversationHistory.push({ role: 'partner', text: raw });
    pendingPartnerHistoryIdx = conversationHistory.length - 1;
    promotedPartnerPrefix = raw;   // what they had said when the user spoke (CR-127)
    ui.renderConversation(conversationHistory);
    ui.setLiveTranscript('');
}

// Place the partner turn in the history for a commit: if it was already promoted
// (a mid-turn user command), update that entry in place (preserving its position
// before the intervening user turn); otherwise append it. Returns its index; clears
// the promoted-turn tracker.
/* ⚠ NO "uncleaned" FLAG ON A COMMITTED TURN ANY MORE. It used to mark a turn the AI
 * had not tidied, in blue italics -- a real distinction while some turns were tidied
 * and some were not. Nothing is tidied now, so it would have been true of every turn
 * and would have read as "every line of this conversation is degraded". The live
 * turn keeps its own 'uncleaned' state, which means something different and still
 * holds: the AI is unreachable RIGHT NOW. */
function placePartnerTurn(raw) {
    if (pendingPartnerHistoryIdx >= 0 && conversationHistory[pendingPartnerHistoryIdx]) {
        const idx = pendingPartnerHistoryIdx;
        conversationHistory[idx].text = raw;
        pendingPartnerHistoryIdx = -1;
        return idx;
    }
    pendingPartnerHistoryIdx = -1;
    conversationHistory.push({ role: 'partner', text: raw });
    return conversationHistory.length - 1;
}

// Finalize the storage-side pending partner turn as-is (raw = cleaned, no AI
// round-trip), so a later interim can't re-open and append to it. Used by Pardon,
// where the partner's re-speak must start a fresh turn.
function finalizePendingPartnerTurn() {
    const uncertain = currentPartnerUncertain;
    currentPartnerUncertain = null;
    const h = storage.detachPendingPartnerTurn();
    if (h) storage.finalizePartnerTurn(h, { rawTranscript: h.rawTranscript, cleanedTranscript: h.rawTranscript, partner: partnerStamp(), place: placeStamp(), uncertain });
}

/* "Don't save" mid-conversation deletes the WHOLE conversation, not just what follows
 * (Ken, October 8 2026: the user realises partway through that this conversation
 * should not be kept at all). The conversation itself carries on - the AI still has
 * it on screen - only the copy on the device goes. Deleting a record is the kind of
 * action that asks first (the standing confirm-before-destroying rule); with nothing
 * recorded yet there is nothing to lose, so it does not. Turning saving back on
 * deletes nothing and does not ask. */
async function handlePrivacyToggle() {
    if (!conversationPrivate && storage.getConversationId()) {
        if (!(await confirmDanger({
            title: 'Delete this conversation?',
            body: 'Everything in this conversation so far will be deleted from this device, '
                + 'and nothing more will be saved. You can keep talking.',
            confirmLabel: 'Delete it',
            cancelLabel: 'Keep it',
        }))) return;
        conversationPrivate = true;
        applyPrivacyState();
        await storage.expungeCurrentConversation();
        return;
    }
    conversationPrivate = !conversationPrivate;
    applyPrivacyState();
}

// The colour scheme (Ken, September 3 2026). One place owns it, because it is
// applied from THREE: the inline script in index.html (before the first paint), app
// start-up, and the Settings dropdown.
//
// The stored value IS the attribute value IS the key in styles.css, so a scheme has
// one name and there is no mapping table to fall out of step. The only thing this
// knows that the stylesheet does not is the browser-CHROME tint -- the iPad's status
// bar, an installed window's title bar -- which has to be a real colour because a
// <meta> cannot read a CSS variable. Keep it in step with each scheme's page colour,
// or the app sits in a dark window inside a white frame.
const SCHEME_CHROME = {
    'bold': '#2c3e50', 'hc-light': '#000000', 'dark': '#15181b',
    'hc-dark': '#000000', 'yellow': '#000000', 'cb': '#2c3e50',
};

function applyColorScheme(scheme) {
    const chrome = SCHEME_CHROME[scheme];
    if (chrome) document.documentElement.setAttribute('data-theme', scheme);
    else document.documentElement.removeAttribute('data-theme');   // Default
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', chrome || '#2c3e50');
}

function initApp() {
    // Reporting from the launch screen, wired FIRST and on its own (CR-182): the tester
    // who most needs it is the one whose app did not finish starting, so nothing that
    // can throw may come before it. The report has no note, because the panel you
    // would type one into is exactly what may be unreachable (Ken, August 7 2026).
    try {
        const startReportBtn = document.getElementById('startReportBtn');
        if (startReportBtn) startReportBtn.addEventListener('click', () => sendProblemReportFromStart(startReportBtn));
    } catch { /* the report link must never be what stops the app starting */ }
    // The same report, from inside the red start-up failure card (Ken, November 17 2026):
    // on a short screen the link at the foot of the block can be out of sight, so a real
    // failure carries its own way to report. Wired here for the same reason as above.
    try {
        const failReportBtn = document.getElementById('startupErrorReportBtn');
        if (failReportBtn) failReportBtn.addEventListener('click', () => sendProblemReportFromStart(failReportBtn));
    } catch { /* never what stops the app starting */ }
    // "Switches not working? Turn switch access off" (Ken, November 21 2026), wired here
    // for the same reason: it is the way out when the app cannot be driven.
    try {
        const switchOffBtn = document.getElementById('switchOffBtn');
        if (switchOffBtn) switchOffBtn.addEventListener('click', () => turnSwitchAccessOffFromStart());
    } catch { /* never what stops the app starting */ }
    // A failed update check at launch (sw-register.js) is not a start-up failure: the
    // app is running and Start checks again. Recorded quietly so it can be counted.
    try {
        const noteSwUpdate = (msg) => {
            try { storage.logError('sw-update', `update check failed: ${msg}`, null, { quiet: true }); } catch { /* best effort */ }
        };
        if (window.__aacSwUpdateFailure) noteSwUpdate(window.__aacSwUpdateFailure);
        window.addEventListener('aac-sw-update-failed', (e) => noteSwUpdate(e && e.detail));
    } catch { /* never what stops the app starting */ }

    // One copy at a time (SEC-9). A second copy covers its screen and waits; Start is
    // refused while it waits (see handleStart), so it never opens a microphone.
    singleInstance.claim();

    // Stamp the error log with this build's version (Ken, July 2026).
    storage.setAppVersion(APP_VERSION);

    // Carry removed settings forward BEFORE anything reads them. Everything arriving
    // later - a named profile, an imported or restored backup - is migrated by
    // storage.saveSettings itself, which is the only way a bundle becomes live.
    // First launch: start with the layout suggested for this screen (Ken, October 8
    // 2026). Read before the migration below, which can save a bundle.
    const firstLaunch = storage.isFirstLaunch();
    // Before the migration: marks a new install so its unset button spacing means the
    // 2 mm default, where every older install keeps the flush gap it had.
    if (firstLaunch) storage.markNewInstall();
    storage.migrateStoredSettings();
    if (firstLaunch) {
        try {
            const el = document.documentElement;
            storage.applyLayoutSuggestion(
                layoutSuggestions.suggestionFor(el.clientWidth || window.innerWidth, el.clientHeight || window.innerHeight),
                layoutSuggestions.applyToSettings);
        } catch { /* a failed suggestion leaves the ordinary defaults, which work */ }
    }

    // Counting rides on the SAME switch as the weekly report, so a tester who turns
    // reporting off is not still having their taps written to disk. Set before the
    // first event below, or that one event escapes the setting.
    metrics.setEnabled(storage.loadWeeklySendEnabled());
    // THE APP WAS OPENED. Paired with start_pressed and conversation_started, this is
    // the clearest early-quit signal there is: a tester who opens the app and never
    // starts a conversation is drifting away while still nominally taking part, and
    // today looks identical to one who has stopped opening it altogether.
    metrics.event(metrics.EV.APP_OPENED);
    // The tally is held in memory and written on a debounce, so a page going away
    // between writes would lose the last couple of seconds. Both events fire on a
    // tablet where the app is backgrounded rather than closed.
    window.addEventListener('pagehide', () => metrics.flush());
    window.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') metrics.flush();
    });

    // Any logged error (thrown API/parse failure OR a silent no-responses path)
    // trips a faint-red wash on the transcript — a non-verbal heads-up that a
    // hiccup occurred and behavior may deviate; cleared on the next working
    // cycle (a real palette render) or on conversation reset.
    // Except a QUIET one: recorded, but nothing the user would notice (slow storage).
    window.addEventListener('aac-error-logged', (e) => {
        if (!(e && e.detail && e.detail.quiet)) ui.setTranscriptError(true);
    });

    // About Me removed a person, place or topic, or Restart removed them all, and their
    // Express Panel buttons went with them (Ken, November 26 2026). Without a redraw the
    // panel kept showing the buttons until something else redrew it, and one that was
    // switched on went on steering the AI.
    window.addEventListener('aac-express-situations-removed', () => {
        reconcileInfluencers();
        renderExpressPanel();
    });

    // Log the display metrics (and re-log on every viewport change) so we — and
    // beta testers — can see the real pixel box the app is running in. Started
    // first so the initial numbers are captured even if STT is unsupported.
    viewport.init();

    // OpenAI was removed as a speech service (October 31 2026). A device that had it
    // chosen goes back to this device's own hearing and voice, and its OpenAI key is
    // deleted. Before anything reads the speech settings. The release notes say so.
    try {
        if (storage.retireOpenAI()) {
            storage.logError('openai-retired', 'OpenAI speech settings were cleared; using this device instead', {}, { quiet: true });
        }
    } catch { /* never let a clean-up stop the app starting */ }
    // The keyguard layout file was replaced by "Save keyguard design" (November 27 2026).
    storage.retireKeyguardLayoutFile();

    // Can this environment actually capture the partner? platform.js answers from
    // MEASURED behavior, not feature detection — on iPadOS the API is present and
    // starts happily in a Home Screen app and in Chrome/Edge, then delivers nothing
    // at all. Trusting stt.isSupported() there would leave the user staring at a
    // lit microphone that will never hear a word, which for an AAC user is worse
    // than being told plainly. The app remains fully usable without capture (the
    // AI-optional property): the Express Panel and "In my own words" still speak,
    // and turns are still recorded — so this disables listening, not the app.
    // A paid backend bypasses the platform verdict entirely: it does its own
    // capture and never touches the browser's recognizer, so "Safari delivers
    // nothing in a Home Screen app" simply does not apply to it. That is the whole
    // point of paying — capture where the platform has none.
    const sttProvider = storage.loadSttProvider();
    // A paid backend counts only WITH ITS KEY IN HAND. An empty key constructs a
    // source perfectly well and then fails at start with 'no-key', which
    // handleSourceError treats as fatal and switches listening off — so treating a
    // keyless paid choice as "paid" would leave the user unable to listen at all,
    // rather than falling back to the recognizer they do have.
    // ⚠ sttKeyFor NAMES every paid service. This used to know only Deepgram and
    // Azure, so OpenAI, Google Cloud and ElevenLabs hearing quietly fell back to the
    // browser on every launch while Settings still showed the paid choice (CR-002).
    const usingPaidStt = sttProvider !== 'builtin' && !!sttKeyFor(sttProvider);
    const speechSupport = platform.speechRecognitionSupport();
    listeningUnavailable = (usingPaidStt || speechSupport.usable) ? null : speechSupport;

    // Recording indicator: whether the start-of-listening chime is enabled
    // (partner-awareness cue — see chime.js). Applied here so it's active before
    // the first listen; also live-updated from Settings.
    chime.setEnabled(storage.loadListenChime());
    // With auto-resume on, the mic restarts every exchange — chime only at the
    // start of the conversation rather than on each one (Ken).
    chime.setOncePerConversation(storage.loadAutoRelisten());
    // With a paid hearing service on an iPhone or iPad, the tone plays on the listening
    // audio, which is running whenever the microphone is: the tone's own audio is what
    // the device held back while the microphone was on (see chime.playsBeforeMicrophone).
    // Asked at each tone, so a change of hearing service in Settings takes effect at once.
    chime.setContextProvider(() => (platform.isIOS() && stt.currentSource() !== 'browser')
        ? audioSession.captureContext()
        : null);

    // Wire up capture wherever there is a recognizer to wire — including the
    // platforms platform.js measured as delivering nothing. That is the whole
    // point of warning rather than blocking (Ken, July 30 2026): if the button is
    // live but stt was never initialized, pressing it would do nothing and Safari
    // could never surprise us. Skipped only where the API is absent, because
    // `new SpeechRecognition()` would throw.
    //
    // Every stt entry point is null-safe when init() never ran (`if (!recognition)
    // return`), so on that path the rest of the app calls them harmlessly and no
    // microphone is ever lit. Initialization MUST continue past this point:
    // everything below — the Start button, the Express Panel, "In my own words",
    // the keyboard, Settings — is what the notice promises still works, and an
    // early return here left an iPad Home Screen app with no working controls at
    // all, Start included (Ken, July 30 2026).
    // Paid listening that gets no sound at all is an error, not just a count (Ken,
    // November 24 2026; see mic-check.js). Set whatever the hearing choice is, since
    // Settings can switch to a paid service later without a reload.
    // The message also says whether each audio connection's clock is moving
    // (audio-clock.js), and a stopped one is replaced so the next tap gets a fresh one.
    // Logged the first time only; put right every time (see mic-check.js).
    micCheck.setNoSoundReporter(async (message, { first }) => {
        if (first) {
            let clocks = '';
            try { clocks = await audioClock.describe(); } catch { /* the message goes anyway */ }
            storage.logError('stt-no-sound', clocks ? `${message}; audio: ${clocks}` : message);
        }
        // If the listening audio was replaced, the microphone is still attached to the old
        // one and will never hear anything: turn Listen off so the button says so and the
        // next tap starts on the new one (Ken's iPhone, December 26 2026).
        const replaced = await recoverStoppedAudio('no sound while listening');
        if (replaced.includes('listening') && isListening && !practiceMode) stt.stopListening();
    });
    // THE AUDIO MONITOR (Ken, November 25 2026; see audio-clock.js monitorOnce). Every
    // 30 seconds while the app is on screen, and 1.5 seconds after coming back to it
    // (once the device has had a moment to bring its audio back), it checks the audio
    // connections NOT in use and replaces one that has really stopped. A connection
    // the device had only paused is counted for the report and never logged as an
    // error. The listening audio counts as in use while Listen is on: closing it then
    // would cut off the microphone mid-conversation.
    // And while the microphone is being opened, about a second on an iPhone, when Listen
    // is not lit yet. Nothing is checked then: the device is changing its whole sound
    // setup, so any clock can stand still for a moment.
    audioClock.setInUse('listening', () => isListening || stt.isOpening());
    const runAudioMonitor = () => {
        if (document.visibilityState !== 'visible' || stt.isOpening()) return;
        monitorAudio().catch(() => { /* a check must never break anything */ });
    };
    setInterval(runAudioMonitor, 30000);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') setTimeout(runAudioMonitor, 1500);
    });
    // Every tap wakes the audio. A replaced audio connection starts asleep, and on an
    // iPad only a tap can wake it; before this only Start, Listen and the voice Test
    // did, so a replaced voice would have stayed silent until the next Start.
    for (const type of ['click', 'touchend', 'keydown']) {
        document.addEventListener(type, wakeAllAudio, { capture: true, passive: true });
    }
    if (speechSupport.apiPresent || usingPaidStt) {
        stt.setSilenceThreshold(storage.loadSilenceThreshold());
        // Stamp every partner turn with what heard it. Set beside init because that
        // is what fixes the choice; changing it needs a reload, so this cannot drift.
        storage.setSttBackend(usingPaidStt ? sttProvider : 'browser');
        stt.init(sttInitOptions(usingPaidStt ? sttProvider : 'builtin'));
    }

    // Hard backstop: a placeholder must never speak over the user's own statement
    // (a spoken button, or the composed statement itself). If a stray scheduled
    // placeholder fires while the user's TTS is playing, placeholders defers instead
    // of barging in (Ken, July 2026).
    //
    // ⚠ THE GATE COVERS SPEECH AND NOTHING ELSE. It used to carry `composerOpen` too
    // (August 20 2026), so the app stayed silent for as long as "In my own words" was
    // open, however long that was — and because the gate DEFERS rather than counting,
    // no placeholder was ever spent, so it was silent indefinitely rather than merely
    // late. Ken reversed it on August 25 2026, and his reasoning is the rule to keep:
    // COMPOSING IS THE EQUIVALENT OF READING THE OFFERED CARDS, so it follows the same
    // placeholder rules. Both are the user deciding what to say while the other person
    // waits, and the whole purpose of a floor-holder is to fill exactly that gap — the
    // longer it runs, the more it is needed. Typing is the SLOWER of the two, so the
    // old behaviour left the longest silences in the app entirely unfilled.
    //
    // What still holds while the box is open, unchanged: the partner speaking again
    // aborts and resets the ladder, tapping Speak stops it, and the per-turn cap ends
    // it — so it goes quiet after the same two phrases it would have said anyway.
    placeholders.setUserSpeakingGate(() => speakingUserStatement);

    // Count the floor-holding phrases as they are actually spoken. Nothing else can:
    // they are scheduled on timers, aborted by the partner resuming, and capped by a
    // setting, so how many a partner really hears per turn is not derivable from the
    // settings or from the saved conversation.
    placeholders.setOnSpoken(({ n, text }) => {
        metrics.event(metrics.EV.PLACEHOLDER_SPOKEN, { n });
        // The words as well as the count: the partner heard this sentence in the
        // user's voice, so a record without it is a record of a conversation with
        // the app's own speech edited out.
        storage.logPlaceholder({ text, n, ttsUsed: tts.lastVoiceUsed() });
    });
    // When a set of cards was ASKED for - see llm.setOnRequest for why it is a hook.
    llm.setOnRequest(({ reason }) => storage.logEvent('generation requested', { reason }));
    // Every request reads who the user is talking with, where they are and how they
    // feel at the moment it is built, so a partner switched off since the last request
    // can never be described to the AI as present (October 6 2026).
    llm.setSituationProvider(buildSituationBlock);
    // Openers, wrap-ups and goodbyes are filled in when shown (fill-ins.js).
    engine.setFillInProvider(fillInValues);
    // What was selected when a conversation begins - see storage.setContextProvider.
    storage.setContextProvider(contextSnapshot);

    // Tell the STT layer what the app is speaking so it can discard its own TTS
    // echo (placeholder ladder, prompts) instead of mistaking it for the partner and
    // renewing the partner's turn. The mic stays on throughout — only matching
    // echo content is dropped.
    tts.onSpeakingChange((speaking, text) => {
        if (speaking) stt.noteSpokenStart(text);
        else stt.noteSpokenEnd();
    });
    // On an iPhone or iPad, get the microphone out of the way before a sound starts.
    tts.setBeforeSound(stt.beforeSound);

    // Surface what the app is saying on the user's behalf as text in Region A —
    // nothing the system speaks is invisible (UI-Design.docx §7). Reserved for
    // SYSTEM speech (placeholders): the user's OWN statements go straight to the
    // transcript, so showing them here as tentative "pre-text" is redundant (Ken).
    tts.onSpeakingChange((speaking, text) => {
        // Help is excluded for the same reason a user statement is: this line exists
        // for speech the user cannot otherwise account for, and help is something
        // they just asked for — and it plays behind an open Settings panel anyway.
        if (speaking && ((speakingUserStatement && !announcingUserStatement) || speakingHelp)) return;
        ui.setNowPlaying(speaking ? text : null);
    });

    document.getElementById('startBtn').addEventListener('click', () => handleStart().catch((e) => { setStartBusy(false); throw e; }));
    // API-key notice (step 3 of the pre-start sequence): "Add an API key" opens
    // Settings; "Continue" proceeds into the conversation without a key.
    document.getElementById('apiKeyPromptBtn').addEventListener('click', () => {
        openSettings();
        revealSetting('apiKeyInput');   // the button promises the field, not the tab
    });
    document.getElementById('apiKeyContinueBtn').addEventListener('click', finishStart);

    // The click IS the fix: a permission request is only granted while the browser
    // still counts a tap as recent, and this handler runs directly inside one.
    // restoreDataFolder is deliberately reused rather than given a second entry
    // point — the code path that failed is the code path that must now succeed.
    document.getElementById('folderReconnectBtn').addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        let ok = false;
        try { ok = await storage.restoreDataFolder(); } catch { ok = false; }
        if (ok) {
            try { await adoptDataFolder(); } catch { /* best-effort */ }
            btn.disabled = false;
            dismissFolderNotice();
            return;
        }
        // ⚠ FAILURE MUST NOT LOOK LIKE SUCCESS. This used to dismiss either way, so a
        // reconnect that did nothing was indistinguishable from one that worked - the
        // card simply went away and the conversation started. Two rounds of diagnosis
        // were spent on a misreading that this caused (Ken, August 31 2026: "it appears
        // to connect"). Say what happened, and leave the way out visible.
        try { storage.logError('folder', 'reconnect was not granted: ' + storage.folderReconnectTrace()); }
        catch { /* best-effort */ }
        const title = document.querySelector('#folderPrompt .apikey-prompt-title');
        if (title) {
            title.textContent = 'Conversant could not get back into your data folder. ' +
                'Carry on without it for now, or choose the folder again in Settings.';
        }
        btn.hidden = true;                       // retrying does the same thing again
        btn.disabled = false;
    });
    document.getElementById('folderSkipBtn').addEventListener('click', dismissFolderNotice);
    document.getElementById('saveContinueBtn').addEventListener('click', dismissSaveNotice);
    // "Before you use Conversant" (before-you-use.js). The links open in a new tab, as the
    // known-issues page does, so the app is never navigated away from.
    document.getElementById('beforeUseOkBtn').addEventListener('click', () => leaveBeforeYouUse(true));
    document.getElementById('beforeUseLaterBtn').addEventListener('click', () => leaveBeforeYouUse(false));
    document.getElementById('beforeUseQuestionBtn').addEventListener('click', () => showBeforeUsePart(true));
    document.getElementById('beforeUseBackBtn').addEventListener('click', () => showBeforeUsePart(false));
    document.getElementById('beforeUseMoreBtn').addEventListener('click', () => {
        window.open(beforeYouUse.READ_MORE_URL, '_blank', 'noopener');
    });
    document.getElementById('beforeUseEmailBtn').addEventListener('click', () => {
        const subject = encodeURIComponent('A question about Conversant');
        window.open('mailto:' + beforeYouUse.CONTACT_EMAIL + '?subject=' + subject, '_blank', 'noopener');
    });
    ui.onListenClick(whileComposerClosed(toggleListening));
    ui.onRegenerateClick(handleRegenerate);
    ui.onSpeakClick(handleSpeakComposed);
    ui.onReframeClick(handleReframe);
    ui.onCancelComposerClick(handleCancelComposed);
    ui.onSettingsClick(whileComposerClosed(openSettings));
    // About Me is no longer a title-bar button — it's launched from the Settings
    // panel's "About Me" tab (see initSettingsTabs).
    // Persistent override controls (Conversation-Engine-Design.docx §5.1) — the
    // user's escape hatch when the engine's mode inference is wrong.
    // Every one of these dismisses "In my own words" first if it is open, and puts
    // back the cards that were showing - see whileComposerClosed. "Hold on" and
    // "Don't save" are the two deliberate exemptions and are wired straight through.
    ui.onInitiateClick(whileComposerClosed(handleInitiate));
    ui.onSayAgainClick(whileComposerClosed(handleSayAgain));
    ui.onHoldOnClick(handleHoldOn);
    // ANY TAP ON A BUTTON PUTS A PAGED EXPRESS PANEL BACK, EXCEPT "HOLD ON" AND MORE
    // ITSELF (Ken, September 14 2026). One listener in the capture phase rather than a
    // line in every handler, so a button added later obeys the rule without anyone
    // remembering it. The redraw waits a turn so the tapped button's own handler runs
    // against the panel it was tapped on.
    // Two deliberate exceptions besides those: taps inside Settings (paging there is for
    // reaching buttons to edit, and leaving Settings resets it anyway), and the ARMING tap
    // on a phrase in double-tap mode, which has not spoken yet - the phrase handler
    // resets when it actually speaks.
    document.addEventListener('click', (e) => {
        if (!expressPaging) return;
        // Review turns the panel's pages itself and puts them back at a turn change or
        // an answer; Hear it, Undo or a word step must not undo the user's paging
        // (CR-234). Leaving review resets it (restoreConversationScreen).
        if (reviewUI.isActive()) return;
        const btn = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!btn) return;
        if (btn.classList.contains('ep-more') || btn.id === 'holdOnBtn') return;
        // An Always button keeps the page it is on (Ken, October 6 2026): it used to put
        // the first page back before the phrase had even been said, so the button the
        // user pressed vanished while they waited to hear it.
        if (btn.classList.contains('ep-band-always')) return;
        if (btn.closest('#settingsDialog')) return;
        if (tapGuard.isArmingTap(btn)) return;   // a first tap of two has not acted yet
        resetExpressPaging();
        setTimeout(renderExpressPanel, 0);
    }, true);
    ui.onPardonClick(whileComposerClosed(handlePardon));
    ui.onWindDownClick(whileComposerClosed(handleWindDown));
    ui.onEndConversationClick(whileComposerClosed(handleEndConversation));
    ui.onPrivacyToggleClick(handlePrivacyToggle);
    // Seed the privacy state from the Settings default (per-conversation button
    // can override it live; it re-seeds at each Start/End conversation).
    conversationPrivate = storage.loadNoSaveDefault();
    applyPrivacyState();
    ui.showEngineState(engine.getSnapshot());
    // Draws the Command Bar in the stored mode (icons or short labels); calls
    // applyControlIcons itself, so this replaces it rather than preceding it.
    ui.setCommandLabelMode(storage.loadCommandLabels());
    applyConversationDockClasses();
    applyButtonSizing();   // compute the conversation layout (region sizes + gaps)
    // Region sizes depend on the viewport — recompute on resize/orientation.
    window.addEventListener('resize', applyButtonSizing);
    // Dragging a border is decided at the moment of the gesture (see borderUnder), so
    // these two are armed ONCE here rather than being rebuilt. They were briefly wired
    // inside openSettings, which meant they did not exist until the user had opened
    // Settings and were added again every time they did.
    document.addEventListener('pointerdown', onLayoutPointerDown, true);
    document.addEventListener('pointermove', onLayoutHover);
    wireLayoutHandles();
    refreshLayoutMode();
    // And entering fullscreen from inside Settings buries the panel under the whole
    // conversation screen until it is re-promoted — see repromoteSettingsOverFullscreen.
    document.addEventListener('fullscreenchange', repromoteSettingsOverFullscreen);
    // A lock asked for before full screen arrived is refused, so ask again once it has.
    document.addEventListener('fullscreenchange', () => { if (isReallyFullscreen()) applyScreenOrientation(); });
    // The lock ends when the user switches away; ask again when the app comes back.
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') applyScreenOrientation();
    });
    // And at launch: an installed Android app is allowed to hold the screen without a
    // tap, and waiting for Start left the first screen in whatever way the phone was
    // turned (Ken, October 31 2026). Never throws, so it cannot break start-up.
    applyScreenOrientation();
    document.addEventListener('webkitfullscreenchange', repromoteSettingsOverFullscreen);
    blockZoomGestures();
    // The controls tour watches for the press it just asked for. Capture phase, and
    // on document so it sees the Command Bar, the response cards and the Express
    // Panel alike — see handleTourPress for why it must not intercept. Inert unless
    // a tour is running.
    document.addEventListener('click', handleTourPress, true);
    ui.setCardsPerCategory(storage.loadResponsesPerCategory()); // 8-card mode → 8 reserved slots
    applyColorScheme(storage.loadColorScheme());
    ui.setCardTextMode(storage.loadCardTextMode());   // full / short / both, per the user's choice
    clearPalette(); // render the reserved empty card footprint at rest
    renderExpressPanel();
    expressEditor.init(document.getElementById('expressEditor'), {
        onChange: () => { reconcileInfluencers(); renderExpressPanel(); },
        onPick: renderExpressPanel,   // the mark lives on the panel, so a pick redraws it
        // The editor moved the caret into a box it just built, so the user is typing
        // and the dock must stay on the keyboard -- see syncExpressTabDock. Cleared by
        // the next tap on the tab, which is the next thing that could legitimately ask
        // for the panel back.
        onAutoFocus: () => { expressAutoFocusedBox = true; },
        // The editor needs the live grid to say where the panel runs out, which is
        // what the cut line in each list reports.
        layoutRows: expressLayoutRows,
    });
    controlEditor.init(document.getElementById('controlEditor'), { onChange: applyControlPhrases });
    spokenWordsEditor.init(document.getElementById('spokenWordsEditor'));
    learnedWordsEditor.init({
        list: document.getElementById('learnedWordsList'),
        status: document.getElementById('learnedWordsStatus'),
        clear: document.getElementById('forgetWordsBtn'),
        addInput: document.getElementById('addWordInput'),
        add: document.getElementById('addWordBtn'),
    });
    prediction.setKnownWordsProvider(knownNamesForTyping);
    // No onChange: placeholders.js reads the pools at the moment it speaks, so an
    // edit is in force on the next phrase with nothing to re-inject.
    placeholderEditor.init(document.getElementById('placeholderEditor'));
    // About Me is an ordinary Settings tab — it renders into its tab-panel and is
    // dismissed by the shared Settings Close button (no overlay of its own).
    worldviewUI.init({ onFolderConnected: adoptDataFolder });   // every store, not only About Me (CR-008)
    applyFontScales();   // user-set Transcript / Composer / Express text sizes
    initSliderSteppers(); // − / + fine-step buttons on the size sliders
    ui.setRegenerateLabel(storage.loadResponsesPerCategory() * 4); // "New 4"/"New 8"
    const settingsContent = document.getElementById('settingsContent');
    if (settingsContent) keepDropdownsOpeningDownward(settingsContent);
    keyboard.init();
    keyboard.setMode(storage.loadKeyboardMode());
    keyboard.setSideLayout(storage.loadSideLayout());
    keyboard.setBottomLayout(storage.loadBottomLayout());
    keyboard.setSideDockPosition(storage.loadSideDockPosition());
    keyboard.setKeyboardDock(storage.loadKeyboardDock());
    initSettingsTabs();
    initSpokenHelp();
    // Take the keyboard preview down when Settings is dismissed. The Close
    // button does this explicitly; this 'cancel' listener covers Escape (the
    // dialog 'close' event proved unreliable here). Settings is now a fixed
    // main-area panel (Spatial Stability), so there's no drag position to reset.
    const settingsDialog = document.getElementById('settingsDialog');
    settingsDialog.addEventListener('cancel', () => {
        // Mirror the Close button: persist the API key (covers paste paths that
        // didn't fire `input`) and take the keyboard fully down.
        const apiKeyInput = document.getElementById('apiKeyInput');
        if (apiKeyInput) {
            const key = keyFieldValue(apiKeyInput);   // null = untouched (still redacted)
            if (key !== null && key !== (storage.loadApiKey() || '')) { llm.setApiKey(key); storage.saveApiKey(key); }
        }
        keyboard.hideKeyboard();
        hostExpressPanel(false);   // Escape must return the panel to the dock too
        refreshPhraseAudio();
        leaveKeyNoticeIfAnswered();
    });
    // Release number with the build appended (Ken, July 30 2026) — "0.5.99 ·
    // 9e73383". A bug report needs the exact code, not just the version: several
    // deploys share one version during a dev cycle. Shown in three places, each
    // reachable when the others are not: Settings → About, the startup-failure
    // card, and the opening screen (Settings cannot be reached before Start).
    const versionEl = document.getElementById('aboutVersion');
    if (versionEl) versionEl.textContent = `${APP_VERSION} · ${BUILD_ID}`;
    const startVersionEl = document.getElementById('startVersion');
    if (startVersionEl) startVersionEl.textContent = `Version ${APP_VERSION} · ${BUILD_ID}`;

    tts.onVoicesReady(() => {
        const savedURI = storage.loadVoiceURI();
        if (savedURI) tts.setVoice(savedURI);
    });

    // Names the voice gets wrong. Wired once: pronunciation.apply reads the current
    // people and places on every utterance, so an edit takes effect immediately and
    // there is no cache to go stale. The respelling reaches the synthesiser and
    // nothing else — see pronunciation.js.
    tts.setPronouncer(pronunciation.apply);

    applyTtsProvider();
    // A downgrade to the device's own voice is not silent: the user still hears
    // their words, but they hear them in the wrong voice, and the reason belongs in
    // the error log (which also trips the transcript's red wash) rather than only in
    // the console.
    tts.onFallbackToBrowser((reason) => {
        storage.logError('voice', `Paid voice unavailable, used this device's voice instead: ${reason}`);
        // The voice found the audio clock stopped (audio-clock.js), which takes the
        // listening and the tone down with it; replace those too.
        if (reason === audioClock.STOPPED_MESSAGE) recoverStoppedAudio('the voice could not play');
    });
    // Counted, not shown: the app has already moved on, so there is nothing for the
    // user to do, but a run of these in a report says the device voice is hanging.
    tts.onDeviceVoiceStuck(() => metrics.event(metrics.EV.DEVICE_VOICE_STUCK));

    llm.onUsage((usage) => storage.addUsageTokens(usage));

    // Load the worldview registry + profile so generation can inject the
    // profile block even before the user opens "About Me". The data folder
    // isn't restored until Start, so this first load uses the localStorage
    // cache; handleStart() reloads from the folder once it's granted.
    // ⚠ THE KEY LIST IS SET FROM HERE, NOT BESIDE EACH setWorldviewBlock CALL. The
    // blocks are refreshed every turn because the user's ANSWERS change; the set of
    // QUESTIONS is static for a release, so it is set once, when the registry lands.
    // Without it the model invents key names and every gap it reports is discarded
    // in silence -- see setWorldviewKeys.
    worldview.loadRegistry()
        .then(() => llm.setWorldviewKeys(worldview.fieldKeys()))
        .catch(() => { /* registry optional at startup */ });
    worldview.load().catch(() => { /* falls back to empty profile */ });
    // Relationship graph (people/edges) — its own model + file. Loaded here from
    // the cache; handleStart() reloads from the folder and runs the one-time
    // migration of the former worldview "People" module once both are loaded.
    relationships.load().catch(() => { /* falls back to empty graph */ });
    // My Places (places + their facts) — its own model + file, same lifecycle.
    places.load().catch(() => { /* falls back to no places */ });
    topics.load().catch(() => { /* falls back to no topics */ });
    practiceLibrary.load().catch(() => { /* falls back to the built-in scenarios only */ });
    voiceProfile.load().catch(() => { /* falls back to no voice data */ });
    // Express Panel items — its own model + file. Loaded from cache now; the
    // folder copy (source of truth) is adopted in handleStart once granted.
    expressPanel.load().then(renderExpressPanel).catch(() => { /* falls back to defaults */ });
    // Control phrases (Hold on / Pardon? / openers / closers) — own model + file.
    controlPhrases.load().then(applyControlPhrases).catch(() => { /* engine keeps inline defaults */ });
    placeholderPhrases.load().catch(() => { /* the model falls back to its defaults */ });

    const savedKey = storage.loadApiKey();
    if (savedKey) {
        llm.setApiKey(savedKey);
        ui.setStatus('Ready — API key loaded');
    } else {
        // The status bar is visually hidden (v0.5.2), so a setStatus message alone is
        // invisible. Show the visible pre-start prompt instead (it lives in the start
        // block over the transcript). Keep the aria-live status for screen readers.
        ui.setStatus('No API key set — open Settings to add your Claude API key');
    }
    // Neither the "no API key" notice nor the listening notice is shown here —
    // they are steps 3 and 4 of the pre-start sequence (see handleStart), so they
    // never overlap the upgrade screen or each other.

    // Last, so a disabled Listen button and its explanatory tooltip survive
    // ui.applyControlIcons() above (which rewrites the button's label/title).
    applyListenAvailability();

    // ONE TAP OR TWO, for the whole conversation screen (Ken, October 1 2026). See
    // tap-guard.js for the rule. Installed after the button tour's and the panel
    // paging's own listeners, which ask it whether a tap only armed something.
    // In review, those two positions are Rewrite and Clear, which change what review
    // records, so they follow the setting like every other button (October 6 2026).
    // End conversation and "Don't save" ALWAYS ask for a second tap, for everyone, as
    // they always did for a switch user (Ken, November 13 2026: "Let's treat everyone
    // the same way"). Not in Conversation Review, where those two positions are Jump
    // and Hear it. First, so this rule wins over the general Command Bar one.
    tapGuard.addRule('#endConversationBtn, #privacyBtn', {
        always: () => !reviewUI.isActive(),
    });
    tapGuard.addRule('#listenControls > button');
    tapGuard.addRule('#regenerateBtn');
    tapGuard.addRule('#composerOverlay button');
    tapGuard.addRule('#epGrid .ep-btn', {
        armClass: 'ep-armed',
        exempt: (el) => el.classList.contains('ep-undefined')
            || (el.classList.contains('ep-audio') && el.classList.contains('ep-on')),   // stopping a sound
    });
    // Pausing a talk answer that is playing is always ONE tap, like stopping a sound:
    // it cannot say anything and has to work now. Continuing it speaks, so it follows
    // the setting like any other card.
    tapGuard.addRule('#responseOptions .response-card[data-index]', {
        exempt: (el) => el.classList.contains('response-card-speaking'),
    });
    // The error box's Try again replaces what is in the response area (CR-196).
    tapGuard.addRule('#responseOptions .response-error-retry');
    tapGuard.addRule('#transcriptLog [data-turn]', {
        exempt: () => !reviewUI.isActive(),
    });
    tapGuard.install();
    // Switch access (Switch Access Design, Ken, November 12 2026). Off unless "Number of
    // switches" is one, two or three; with it off the app is exactly as before.
    mouseExtras.install();   // no right-click menu or wheel-press scrolling outside text boxes
    switchAccess.init();
    if (firstLaunch && askAccessOnFirstLaunch()) showFirstLaunchChoice();
    refreshHelperNote();
    refreshSwitchOffLink();
    watchMicPermission();

    // Conversation Review: the second controller for the conversation screen. It owns
    // none of the live conversation's state and is handed only what it needs.
    reviewUI.init({
        drawExpressPanel: drawReviewPanel,
        restoreConversationScreen,
        closeSettings: () => {
            keyboard.hideKeyboard();
            hostExpressPanel(false);
            resetSpokenHelp(); document.getElementById('settingsDialog').close();
        },
        openSettingsAt: (tab) => {
            openSettings();
            const el = document.querySelector(`#settingsTabs .settings-tab[data-tab="${tab}"]`);
            if (el) activateSettingsTab(el, false);
        },
        conversationBusy: () => conversationInProgress(),
        // In the user's own voice, as Hear it promises; nothing is logged, because
        // review is not a conversation.
        speak: (text) => tts.speak(text).catch(() => {}),
        reportProblem: (about) => oneReportAtATime(() => sendProblemReportFromReview(about)),
        // EVERY button the user has, not only those on screen: a phrase behind More is
        // still on their panel, and review has to find it to turn to its page.
        panelItems: () => {
            const m = expressPanel.getModel();
            if (!m) return [];
            return [...(m.always || []), ...(m.context || []), ...Object.values(m.flex || {}).flat()].filter(Boolean);
        },
    });
}

// Put the live conversation screen back after a review. Review is only entered with
// no conversation under way, so "back" means the resting screen.
// --- Switch access settings (Switch Access Design sections 2.7 and 3, Ken, November 12
// 2026). Everything, "Number of switches" first, is on the Switch Access tab (moved from
// General, Ken, November 17 2026). The scanner itself is switch-access.js; it reads storage when configure() runs.

// The few app settings that suit switches, applied or put back through their OWN
// controls, so each one's live effect (the keyboard mode, the panel, the cards per
// category, listening) happens exactly as if the user had changed it by hand.
function applySwitchAppSettingsLive(switchesOn) {
    storage.applySwitchAppSettings(switchesOn, SWITCH_APP_SETTINGS);
    const kb = storage.loadKeyboardMode();
    const kbRadio = document.querySelector(`input[name="keyboardMode"][value="${kb}"]`);
    if (kbRadio && !kbRadio.checked) { kbRadio.checked = true; kbRadio.dispatchEvent(new Event('change')); }
    keyboard.setMode(kb);
    const tap = storage.loadExpressTapMode();
    const tapRadio = document.querySelector(`input[name="expressTapMode"][value="${tap}"]`);
    if (tapRadio) tapRadio.checked = true;
    const per = document.getElementById('responsesPerCategoryInput');
    if (per && Number(per.value) !== storage.loadResponsesPerCategory()) {
        per.value = String(storage.loadResponsesPerCategory());
        per.dispatchEvent(new Event('change'));
    }
    const relisten = document.getElementById('autoRelistenInput');
    if (relisten && relisten.checked !== storage.loadAutoRelisten()) {
        relisten.checked = storage.loadAutoRelisten();
        relisten.dispatchEvent(new Event('change'));
    }
    renderExpressPanel();
}

function reflectSwitchSettings() {
    const $ = (id) => document.getElementById(id);
    const count = storage.loadSwitchCount();          // 0 while switch access is off
    const number = storage.loadSwitchNumber();        // 1-3 either way
    const scan = storage.loadSwitchScan(number);
    if ($('switchOnInput')) $('switchOnInput').checked = count > 0;
    if ($('switchCountInput')) $('switchCountInput').value = String(number);
    const setRadio = (name, v) => {
        const r = document.querySelector(`input[name="${name}"][value="${v}"]`);
        if (r) r.checked = true;
    };
    setRadio('switchMethod', scan.method);
    setRadio('switchPattern', scan.pattern);
    setRadio('switchExit', scan.exit);
    setRadio('switchNewOpts', scan.newOpts);
    const setSelect = (id, v) => {
        const el = $(id);
        if (!el) return;
        const val = String(v);
        if (![...el.options].some((o) => o.value === val)) {
            const o = document.createElement('option');
            o.value = val; o.textContent = val;
            el.appendChild(o);
        }
        el.value = val;
    };
    setSelect('switchSpeedInput', scan.speed);
    setSelect('switchTapMsInput', scan.tapMs);
    setSelect('switchHeldSpeedInput', scan.heldSpeed);
    setSelect('switchRampInput', scan.rampStops);
    setSelect('switchActOnInput', scan.actOn);
    setSelect('switchMinMsInput', scan.minMs);
    setSelect('switchRepeatMsInput', scan.repeatMs);
    setSelect('switchForgiveInput', scan.forgiveMs);
    setSelect('switchReadingInput', scan.reading);
    setSelect('switchMoreFirstInput', scan.moreFirst);
    setSelect('switchSuggestInput', scan.suggest);
    setSelect('switchDropdownInput', scan.dropdown);
    if ($('switchFlexFirstInput')) $('switchFlexFirstInput').checked = !!scan.flexFirst;
    if ($('switchStayInput')) $('switchStayInput').checked = !!scan.stayKey;
    if ($('mouseSwitchesInput')) $('mouseSwitchesInput').checked = storage.loadMouseSwitches();
    for (const n of [1, 2, 3]) {
        const el = $('switchKeys' + n);
        if (el) el.textContent = switchAccess.keysFor(n).join(', ') || '(none)';
    }
    // With switch access off the scan settings are grayed out, but "Use switches" and
    // setting up the switches themselves stay usable (Ken, November 22 2026: the number
    // of switches and which switch is 1, 2 or 3 can be set before turning switches on).
    // With switches on, only the methods that do not go with this number of switches
    // are grayed out (not hidden, as the prototypes do).
    const panel = document.querySelector('.tab-panel[data-tab="switch"]');
    if (panel) {
        const setup = new Set(['switchOnInput', 'switchCountInput', 'switchKeySet1', 'switchKeySet2',
            'switchKeySet3', 'switchKeyReset', 'mouseSwitchesInput']);
        panel.querySelectorAll('input, select, button').forEach((el) => {
            el.disabled = count === 0 && !setup.has(el.id);
        });
        switchAccess.listenForSetup();
        if (count) {
            document.querySelectorAll('input[name="switchMethod"]').forEach((r) => {
                r.disabled = !methodsFor(count).includes(r.value);
            });
        }
    }
}

const setTagPrimed = makeTag('switchSetTag', 'Press switch');
function wireSwitchSettings() {
    const $ = (id) => document.getElementById(id);
    const save = (patch) => {
        storage.saveSwitchScan({ ...storage.loadSwitchScan(), ...patch });
        switchAccess.configure();
        reflectSwitchSettings();
    };
    // Turning switch access on or off keeps the number of switches and the scan settings
    // (Ken, November 22 2026: on/off separate from the number). The app settings that
    // suit switches are applied when it goes on and put back when it goes off.
    const onInput = $('switchOnInput');
    if (onInput) onInput.onchange = () => {
        const next = onInput.checked;
        if (next === (storage.loadSwitchCount() > 0)) return;
        storage.saveSwitchesOn(next);
        applySwitchAppSettingsLive(next);
        switchAccess.configure();
        reflectSwitchSettings();
        refreshSwitchOffLink();
        refreshHelperNote();
    };
    const countInput = $('switchCountInput');
    if (countInput) countInput.onchange = async () => {
        const prev = storage.loadSwitchNumber();
        const next = Number(countInput.value) || 1;
        if (next === prev) return;
        // Each number has its own starting values, and choosing a different number puts
        // them back. Changes may have taken a session of trial and error to find, so the
        // red card asks first, but only when something was changed (Design issue 12).
        if (changedFromStart(storage.loadSwitchScan(prev), prev)) {
            const ok = await confirmDanger({
                title: 'Put back the starting values?',
                body: 'Choosing a different number of switches puts back the starting values for it. The changes you made to the switch settings will be lost.',
                confirmLabel: 'Put them back',
                cancelLabel: 'Keep my changes',
            });
            if (!ok) { countInput.value = String(prev); return; }
        }
        storage.saveSwitchNumber(next);
        storage.saveSwitchScan({});
        switchAccess.configure();
        reflectSwitchSettings();
    };
    const radios = { switchMethod: 'method', switchPattern: 'pattern', switchExit: 'exit', switchNewOpts: 'newOpts' };
    for (const [name, field] of Object.entries(radios)) {
        document.querySelectorAll(`input[name="${name}"]`).forEach((r) => {
            r.onchange = () => { if (r.checked) save({ [field]: r.value }); };
        });
    }
    const numbers = {
        switchSpeedInput: 'speed', switchTapMsInput: 'tapMs', switchHeldSpeedInput: 'heldSpeed',
        switchRampInput: 'rampStops', switchMinMsInput: 'minMs', switchRepeatMsInput: 'repeatMs',
        switchForgiveInput: 'forgiveMs', switchReadingInput: 'reading',
    };
    for (const [id, field] of Object.entries(numbers)) {
        const el = $(id);
        if (el) el.onchange = () => save({ [field]: Number(el.value) });
    }
    const words = { switchActOnInput: 'actOn', switchMoreFirstInput: 'moreFirst', switchSuggestInput: 'suggest', switchDropdownInput: 'dropdown' };
    for (const [id, field] of Object.entries(words)) {
        const el = $(id);
        if (el) el.onchange = () => save({ [field]: el.value });
    }
    if ($('switchFlexFirstInput')) $('switchFlexFirstInput').onchange = () => save({ flexFirst: $('switchFlexFirstInput').checked });
    if ($('switchStayInput')) $('switchStayInput').onchange = () => save({ stayKey: $('switchStayInput').checked });
    if ($('mouseSwitchesInput')) $('mouseSwitchesInput').onchange = () => {
        storage.saveMouseSwitches($('mouseSwitchesInput').checked);
        switchAccess.configure();
        reflectSwitchSettings();   // the switch list adds or drops the mouse buttons at once
    };
    const status = $('switchKeyStatus');
    // "Set" PRIMES and the switch FIRES (Ken, November 22 2026): a primed "Set" button
    // has the dashed rings of a button waiting for its second press, and carries "Press
    // switch 1" (or 2, 3) on its edge until
    // a switch is pressed, Escape is pressed, or 15 seconds pass.
    const unprime = () => {
        setTagPrimed.hide();
        for (const k of [1, 2, 3]) $('switchKeySet' + k)?.classList.remove('switch-set-primed');
    };
    for (const n of [1, 2, 3]) {
        const btn = $('switchKeySet' + n);
        if (!btn) continue;
        btn.onclick = () => {
            // Any key, or a mouse button when mouse buttons are switches: whatever the
            // physical switch sends becomes switch n (Ken, November 22 2026).
            if (status) {
                status.hidden = false;
                status.textContent = 'Escape cancels; after 15 seconds with no press, nothing changes.';
            }
            unprime();
            btn.classList.add('switch-set-primed');
            setTagPrimed.show(btn, `Press switch ${n}`);
            switchAccess.captureKey((code) => {
                unprime();
                if (code) {
                    const keys = storage.loadSwitchKeys();
                    for (const k of Object.keys(keys)) if (keys[k] === code) delete keys[k];
                    keys[n] = code;
                    storage.saveSwitchKeys(keys);
                }
                if (status) status.hidden = true;
                switchAccess.configure();
                reflectSwitchSettings();
            });
        };
    }
    if ($('switchKeyReset')) $('switchKeyReset').onclick = () => {
        storage.saveSwitchKeys({});
        switchAccess.configure();
        reflectSwitchSettings();
    };
}

/*
 * THE FIRST-LAUNCH QUESTION (Switch Access Design section 2.7, Ken, November 12 2026).
 * Asked once, on the start screen, on the very first launch: touch, or one, two or three
 * switches. A switch user answers with switch 1 while the choices are highlighted in
 * turn (switch-access.js runChooser). After this the choice is only on the General tab.
 */
/*
 * ⚠ HIDDEN FOR NOW (Ken, November 21 2026): "we are probably a way from claiming that
 * we support switches." Nothing is deleted; set ASK_ACCESS_ON_FIRST_LAUNCH back to true
 * when switch access is ready to offer. Meanwhile every new user is a direct select
 * user, which is already what an unset "Number of switches" means, so nothing else
 * needs changing. The Switch Access tab in Settings is untouched.
 * A "?ask-access" in the address still shows the question, so
 * scripts/switch-access/browser-check.mjs can go on testing it.
 */
const ASK_ACCESS_ON_FIRST_LAUNCH = false;
function askAccessOnFirstLaunch() {
    if (ASK_ACCESS_ON_FIRST_LAUNCH) return true;
    try { return new URLSearchParams(location.search).has('ask-access'); } catch { return false; }
}

function showFirstLaunchChoice() {
    const block = document.getElementById('startBlock');
    const startBtn = document.getElementById('startBtn');
    if (!block || !startBtn) return;
    const wrap = document.createElement('div');
    wrap.id = 'firstLaunchChoice';
    const title = document.createElement('p');
    title.className = 'apikey-prompt-title';
    title.textContent = 'How will you use Conversant?';
    const row = document.createElement('div');
    row.className = 'first-launch-buttons';
    for (const [n, text] of [['0', 'Direct select'], ['1', 'One switch'], ['2', 'Two switches'], ['3', 'Three switches']]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.count = n;
        b.textContent = text;
        row.appendChild(b);
    }
    wrap.append(title, row);
    block.insertBefore(wrap, startBtn);
    startBtn.hidden = true;
    switchAccess.runChooser([...row.querySelectorAll('button')], (n) => {
        wrap.remove();
        startBtn.hidden = false;
        if (n > 0) {
            storage.saveSwitchCount(n);
            storage.saveSwitchScan({});
            applySwitchAppSettingsLive(true);
        }
        switchAccess.configure();
        refreshHelperNote();
        refreshSwitchOffLink();
    });
}

/*
 * QUESTIONS THE SWITCHES CANNOT ANSWER (Ken, November 15 2026). The microphone and the
 * data folder are each guarded by a question the DEVICE asks, outside the page, so the
 * switch scan can neither highlight nor press it. Nothing a page can do changes that;
 * what the app can do is say so BEFORE the question appears, so a helper is called.
 * Shown only when switch access is on and the device is actually going to ask.
 */

// The start screen: pressing Start makes Android ask for the data folder again, every
// launch. A plain line, not a card - a card would need its own press, and Start's tap
// has to reach the folder request directly (see handleStart).
async function refreshHelperNote() {
    const note = document.getElementById('helperNote');
    if (!note) return;
    let show = false;
    try { show = storage.loadSwitchCount() > 0 && await storage.folderWillAsk(); } catch { show = false; }
    note.textContent = show
        ? 'When you press Start, this device will ask to let Conversant back into your data '
            + 'folder. Your switches cannot answer that question. Ask a helper to tap Allow.'
        : '';
    note.hidden = !show;
}

/*
 * "SWITCHES NOT WORKING? TURN SWITCH ACCESS OFF" on the start screen (Ken, November 21
 * 2026). On his Android tablet the switches stopped responding, and with touch off while
 * switch access was on, nothing at all could be done. This is the way out. It shows only
 * while switch access is on; it takes touch even if touch is off (switch-access.js
 * TOUCH_ESCAPES); the scan passes it by, so a stray switch press cannot turn the switches
 * off; and it asks first. Turning switch access off here does what unchecking "Use switches" in
 * Settings does: the app settings that suit switches are put back as the user had them.
 * The number of switches and the scan settings are kept for when it is turned back on.
 */
function refreshSwitchOffLink() {
    const btn = document.getElementById('switchOffBtn');
    if (!btn) return;
    // It belongs to the start screen's footer: hidden with the report link while the
    // "What's new" notice has the region.
    const report = document.getElementById('startReportBtn');
    btn.hidden = storage.loadSwitchCount() === 0 || !!(report && report.hidden);
}
let switchOffInProgress = false;
async function turnSwitchAccessOffFromStart() {
    if (switchOffInProgress) return;
    switchOffInProgress = true;
    try {
        const ok = await switchAccess.withTouch(() => confirmNeutral({
            title: 'Turn switch access off?',
            body: 'Touch will work as usual, and the switches will do nothing. To turn switch access '
                + 'back on, open Settings, go to the Switch Access tab, and check "Use switches".',
            confirmLabel: 'Turn it off',
            cancelLabel: 'Keep it on',
        }));
        if (!ok) return;
        storage.saveSwitchCount(0);
        try { applySwitchAppSettingsLive(false); } catch { /* the switches are off either way */ }
        switchAccess.configure();
        try { reflectSwitchSettings(); } catch { /* Settings catches up when it is opened */ }
        refreshHelperNote();
        refreshSwitchOffLink();
    } finally {
        switchOffInProgress = false;
    }
}

// The microphone permission, kept up to date so Listen can read it WITHOUT waiting:
// any wait in the Listen tap would end the tap, and Safari starts its own recognizer
// only inside one. 'unknown' where the browser will not say, and then nothing is shown.
let micPermission = 'unknown';
async function watchMicPermission() {
    try {
        if (!navigator.permissions || !navigator.permissions.query) return;
        const status = await navigator.permissions.query({ name: 'microphone' });
        micPermission = status.state;
        status.onchange = () => { micPermission = status.state; };
    } catch { micPermission = 'unknown'; }
}

// Listen, for a switch user, when the device has not been given the microphone yet.
// Resolves true to go on and open it.
let micQuestionWarned = false;
function micQuestionAhead() {
    return storage.loadSwitchCount() > 0 && micPermission === 'prompt' && !micQuestionWarned;
}

function restoreConversationScreen() {
    resetExpressPaging();   // the live panel never resumes on a page review left it on (CR-234)
    ui.renderConversation(conversationHistory);
    clearPalette();
    ui.applyControlIcons();
    ui.setListenButtonState(isListening);
    ui.setWrapUpState(false);
    ui.setStartConversationState(false);
    applyPrivacyState();
    applyListenAvailability();
    renderExpressPanel();
}

// --- API key surfaces (Ken, July 2026) -----------------------------------------
// The manual (§3.2) promises a red invalid-key warning under the field and cues the
// user to add a key; neither existed. Three surfaces: (1) a format warning under the
// API Key field as you type; (2) a "Test" button that verifies the key against the
// API; (3) a visible "no API key yet" prompt on the pre-start screen (the hidden
// status bar can't show one). Step 3 of the pre-start sequence (afterWhatsNew)
// drives (3); the two functions below drive (1)/(2).

/*
 * Key fields: hidden at rest, readable while you are editing them.
 *
 * These were masked in CSS with -webkit-text-security, which is the property
 * Safari uses to render a password field — so Safari's password manager classified
 * them as credentials and offered to "Save Password" on every launch of the iPad
 * app, asking for a user name that means nothing for an API key (Ken, July 30
 * 2026). autocomplete="off" does not suppress that heuristic; removing the
 * password-shaped signal does.
 *
 * So a stored key is shown redacted — enough of each end to recognise WHICH key it
 * is, never enough to use — and the real value is put back only while the field has
 * focus. That is also better than masking was: a masked field makes a truncated
 * paste invisible, which is precisely the failure the Test button exists to catch.
 */
function redactKey(key) {
    const k = (key || '').trim();
    if (k.length <= 12) return k ? '•'.repeat(k.length) : '';
    return `${k.slice(0, 7)}…${k.slice(-4)}`;
}

// What the user has actually typed, or null when the field is showing the redacted
// placeholder (i.e. untouched). The persist-on-close paths must treat null as "no
// change" — saving the placeholder would overwrite the real key with "sk-ant-…4f2a".
function keyFieldValue(input) {
    if (!input) return null;
    // A key that could not be saved is still the one the user entered: hand it
    // back, or Test would report an empty box beside a box showing a key.
    if (input.dataset.redacted) return input._unsavedKey || null;
    return storage.cleanKey(input.value);
}

// ⚠ A KEY IN THE BOX IS NOT NECESSARILY A SAVED KEY (Ken, October 28 2026). Paste
// shortened the box to its "sk-ant-...xxxx" form straight after saving, whether or
// not the save stuck, and Test reads the saved copy - so on Ken's iPad the box
// showed a key and Test said "Enter your key first". Every save is now read back.
// If it did not stick, the key is kept in memory for this session (so Test and the
// app still work), the user is told it will not survive a restart, and an error is
// logged with lengths only - never the key - so a report shows what happened.
function checkKeySaved(input, value, where) {
    const kf = input && input._keyField;
    if (!kf) return true;
    const stored = (kf.load() || '').trim();
    if (stored === value) { delete input._unsavedKey; return true; }
    input._unsavedKey = value;
    let settingsChars = -1;
    try { settingsChars = (localStorage.getItem('aac_settings') || '').length; } catch { /* unreadable */ }
    storage.logError('key-not-saved',
        `${input.id} (${where}): entered ${value.length} chars, saved copy ${stored.length} chars, settings store ${settingsChars} chars`);
    setStatusLine(input.id.replace(/Input$/, 'Status'), 'warn',
        'The key could not be saved on this device. It works until the app closes. Use Report a problem so we can see why.');
    return false;
}

// Put a real value into a key field programmatically (a paste), leaving it in the
// un-redacted state so it is saved and readable.
function setKeyFieldValue(input, value) {
    value = storage.cleanKey(value);
    delete input._unsavedKey;
    input.value = value;
    delete input.dataset.redacted;
    input.classList.remove('key-redacted');
    input.readOnly = false;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    // A pasted key is saved by that input event; shorten it straight away rather
    // than leaving the whole key on screen until the box is next left.
    showRedactedKey(input, value);
    if (value) checkKeySaved(input, value.trim(), 'paste');
}

// Show the redacted form (unless the user is typing in it right now).
//
// ⚠ A SAVED KEY IS NEVER SHOWN IN FULL AGAIN (Ken, October 11 2026). The box used to
// put the whole key back when it was tapped, so anyone with the device could select
// and copy it. Now a box holding a saved key is READ-ONLY and keeps the short form;
// changing the key means "Clear" and then pasting or typing the new one. Read-only
// also keeps the on-screen keyboard away (keyboard.js skips read-only fields).
function showRedactedKey(input, key) {
    if (!input || document.activeElement === input) return;
    const k = (key || '').trim();
    if (!k) {
        input.value = ''; input.classList.remove('key-redacted');
        delete input.dataset.redacted; input.readOnly = false;
        return;
    }
    input.value = redactKey(k);            // set directly: no input event, so nothing re-saves
    input.dataset.redacted = '1';
    input.classList.add('key-redacted');
    input.readOnly = true;
}

// Save what is typed, and shorten it when focus leaves. `load`/`save` keep this
// generic over every key field.
// Called on every Settings open. The listeners are attached ONCE and read the
// callbacks from the box, which each open refreshes (CR-084): attaching them again
// each time made one keystroke save N times and fetch the voice list N times.
function wireKeyField(input, { load, save, onChange }) {
    if (!input) return;
    input._keyField = { load, save, onChange };
    if (!input.dataset.keyWired) {
        input.dataset.keyWired = '1';
        const cb = () => input._keyField;
        // No 'focus' handler: focusing a saved key's box used to reveal the whole key,
        // and is exactly what must no longer happen (see showRedactedKey).
        input.addEventListener('blur', () => {
            // A key placed in the box without an input event (some password managers
            // and extensions) is saved here, before the box is put back to the stored
            // key's short form - which used to throw it away, for every key box
            // (CR-283). Never saves the short form itself.
            const { load: ld, save: sv, onChange: ch } = cb();
            if (!input.dataset.redacted) {
                const v = storage.cleanKey(input.value);
                if (v !== (ld() || '').trim()) { sv(v); if (ch) ch(v); if (v) checkKeySaved(input, v, 'typed'); }
            }
            showRedactedKey(input, input._unsavedKey || ld());
        });
        input.addEventListener('input', () => {
            // Never save the redacted placeholder back over the real key.
            if (input.dataset.redacted) return;
            const { save: sv, onChange: ch } = cb();
            delete input._unsavedKey;
            const v = storage.cleanKey(input.value);
            sv(v);
            if (ch) ch(v);
        });
    }
    showRedactedKey(input, load());
}

// One status line, written the same way everywhere. There were three near-identical
// copies of this before Azure; a fourth would have been the point at which one of
// them quietly stopped clearing itself and nobody noticed, because an uncleared
// status line reads as a message about whatever the user did NEXT.
function setStatusLine(id, kind, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    if (!msg) { el.hidden = true; el.textContent = ''; el.className = 'api-key-status'; return; }
    el.hidden = false;
    el.textContent = msg;
    el.className = 'api-key-status ' + (kind === 'ok' ? 'ok' : kind === 'checking' ? 'checking' : 'warn');
}

// A Clear button beside each key box - the five paid speech services and the AI key
// (Ken, October 11 2026):
// on an iPad there is no quick way to empty a text box, so replacing a key meant
// deleting it a character at a time. Emptying goes through setKeyFieldValue, so the
// box's own input listener saves the empty key and runs that service's onChange,
// exactly as if the user had deleted it by hand.
// It asks first when a key is saved, because several services show a key only once
// when it is made; a key cleared by a stray tap may mean making a new one.
function wireKeyClearButtons() {
    const boxes = [
        ['Deepgram', 'deepgram', 'Deepgram'],
        ['Azure', 'azure', 'Azure Speech'],
        ['Google', 'google', 'Google Cloud'],
        ['Elevenlabs', 'elevenlabs', 'ElevenLabs'],
        // The AI key too (Ken, October 11 2026) - same box, same problem.
        ['Api', 'api', 'AI', ' Until you add a key again, the app cannot suggest responses.'],
    ];
    for (const [cap, id, label, extra = ''] of boxes) {
        const btn = document.getElementById('clear' + cap + 'KeyBtn');
        const input = document.getElementById(id + 'KeyInput');
        if (!btn || !input) continue;
        // Property handler, so re-opening Settings replaces rather than adds (CR-084).
        btn.onclick = async () => {
            const hasKey = !!input.dataset.redacted || !!input.value.trim();
            if (!hasKey) return;
            if (!(await confirmDanger({
                title: `Clear your ${label} key?`,
                body: `The key will be removed from this device. Some services show a key only once, so make sure you have a copy if you will need it again.${extra}`,
                confirmLabel: 'Clear the key',
                cancelLabel: 'Keep it',
            }))) return;
            setKeyFieldValue(input, '');
            setStatusLine(id + 'KeyStatus', null, '');
        };
    }
}

function showDeepgramStatus(kind, msg) {
    setStatusLine('deepgramKeyStatus', kind, msg);
}

function showAzureStatus(kind, msg) {
    setStatusLine('azureKeyStatus', kind, msg);
}

// Reads the clipboard for a Paste button. On an iPad, Safari decides each time
// whether to ask first: text copied from this app's own pages comes straight
// back, while text copied from another app or site makes Safari put up its own
// small "Paste" bubble, and the read waits until that bubble is tapped (or
// fails if anything else is tapped). Nothing on the page says so, so after a
// short wait the status line tells the user to tap the bubble. Kept short:
// Safari draws the bubble under the tapped button, on top of the end of this
// line, so a longer hint is partly covered (Ken, October 28 2026). The hint is
// iPad-only: elsewhere the browser's own prompt looks different.
async function readClipboardText(show) {
    const hint = platform.isIOS()
        ? setTimeout(() => show('checking', 'Tap the Paste bubble.'), 400)
        : null;
    try {
        const text = ((await navigator.clipboard.readText()) || '').trim();
        pasteRefusedOnce = false;
        return text;
    } finally {
        if (hint) { clearTimeout(hint); show(null, ''); }
    }
}

// What to say when Paste is refused. On an iPhone the first tap was refused and the
// second brought up the bubble, for both keys (Ken, November 1 2026), so the first
// refusal asks for another tap rather than sending the user to the long way round.
let pasteRefusedOnce = false;
function pasteRefusedMessage(box) {
    if (platform.isIOS() && !pasteRefusedOnce) {
        pasteRefusedOnce = true;
        return 'Tap Paste again.';
    }
    return `Could not paste. Tap ${box}, then touch and hold it until Paste appears, and choose Paste.`;
}

// The status line beside whichever Azure voice picker is being tested.
function showAzureVoiceStatus(which, kind, msg) {
    setStatusLine(which === 'partner' ? 'azurePartnerVoiceStatus' : 'azureVoiceStatus', kind, msg);
}

// Point tts.js at the chosen voice backend. Called at startup and whenever the
// setting changes — unlike transcription, this takes effect immediately, because
// tts.js routes per utterance instead of building a source once.
/*
 * ⚠ THIS FUNCTION KNEW ABOUT TWO PAID SERVICES AND THERE ARE FIVE (Ken, September 30
 * 2026). It was written when Deepgram and Azure were the only ones, and when OpenAI,
 * Google Cloud and ElevenLabs arrived nothing here was widened — so all three fell
 * through to the Deepgram branch and were handed DEEPGRAM's voice and DEEPGRAM's key.
 *
 * The voice was the visible half: choosing the OpenAI voice sent OpenAI the voice id
 * "aura-2-thalia-en", which it refused on every single utterance. It survived because
 * the Settings Test button computes the voice itself and so tested a combination the
 * app never actually sends — the exact test-and-operation divergence that made this
 * hard to place, and the reason a refusal now names the voice it was refused for.
 *
 * ⚠ THE SHAPE TO WATCH FOR, because it is what a five-service app keeps producing: an
 * `if (x === 'a') … else …` where the else branch is really "b" rather than "everything
 * that is not a". Adding a third option silently routes it to b.
 */
function applyTtsProvider() {
    const provider = storage.loadTtsProvider();
    tts.setProvider(provider, {
        model: paidVoiceFor(provider),
        // Read at speak time, so a key or region pasted into Settings works without a
        // reload. Which one is read depends on the provider, so the seam picks — the
        // alternative, choosing here, would mean tts.js could never change provider
        // without being re-wired.
        getKey: () => serviceKeyFor(provider),
        getRegion: () => storage.loadAzureRegion(),
        onBilled: (characters) => storage.addTtsCharacters(characters),
    });
    /*
     * EVERY paid voice is set regardless of which service is in use, so switching
     * provider in Settings does not have to re-read them and cannot pick up a stale one
     * from before the switch. All five, not the two this used to cover.
     */
    tts.setPaidVoice('deepgram', storage.loadAuraVoice() || ttsDeepgram.DEFAULT_VOICE);
    tts.setPaidVoice('azure', storage.loadAzureVoice() || ttsAzure.DEFAULT_VOICE);
    for (const id of Object.keys(TTS_PROVIDERS)) {
        tts.setPaidVoice(id, storage.loadServiceVoice(id) || TTS_PROVIDERS[id].defaultVoice);
    }
    /*
     * ⚠ AND THE PER-SERVICE READERS ARE WIRED HERE, NOT ONLY WHEN SETTINGS OPENS.
     *
     * They used to be set while building the Settings panel, so a user who launched the
     * app and simply started talking had none of them: the backend fell back to the
     * shared reader, which is the one above that used to return Deepgram's key. Wiring
     * them at startup means the right key is read whether or not anyone has been into
     * Settings this session. Settings still sets them again, harmlessly.
     */
    for (const id of Object.keys(TTS_PROVIDERS)) {
        tts.setProviderCredentials(id, {
            getKey: () => storage.loadServiceKey(id) || '',
            getModel: () => storage.loadServiceTtsModel(id) || TTS_PROVIDERS[id].defaultModel,
        });
    }
}

/** The key for any paid voice service, chosen by service rather than by exclusion. */
/*
 * The key a HEARING service needs, by name - every paid one, and nothing for the
 * device's own recognizer. A sibling of serviceKeyFor rather than a reuse, because
 * that one looks the catalog services up in the VOICE list; the hearing list is its
 * own, and a service in one need not be in the other.
 */
function sttKeyFor(provider) {
    if (provider === 'deepgram') return (storage.loadDeepgramKey() || '').trim();
    if (provider === 'azure') return (storage.loadAzureKey() || '').trim();
    if (STT_PROVIDERS[provider]) return (storage.loadServiceKey(provider) || '').trim();
    return '';
}

/*
 * A key has just been saved. If it belongs to the hearing service the user chose,
 * and that service is not what is listening (because the app started before the key
 * existed and fell back to the browser), switch to it now. Without this, a key
 * pasted after launch did nothing until the radio was touched or the app reloaded.
 * Only acts when the service actually differs: setSource stops any running capture.
 */
/* Everything stt.init needs, in one place, so startup and a later switch in Settings
 * build the hearing the same way (CR-037). */
function sttInitOptions(source) {
    return {
        // While Listen is waiting for a holding phrase to finish before it closes the
        // microphone, nothing more is taken in: the button already says it is off.
        onResult: (...a) => { if (!micClosePending) handleSpeechResult(...a); },
        onSilence: (...a) => { if (!micClosePending) handleSilencePeriod(...a); },
        onStatus: handleSttStatus,
        onPartnerSpeech: (...a) => { if (!micClosePending) handlePartnerResumed(...a); },
        source,
        // Read at start time, so a key pasted into Settings works on the next
        // Listen rather than needing a reload.
        getDeepgramKey: () => storage.loadDeepgramKey() || '',
        getAzureKey: () => storage.loadAzureKey() || '',
        getAzureRegion: () => storage.loadAzureRegion(),
        // The catalog services each have their own key, so the reader takes the
        // service id rather than there being one per vendor here.
        getRestKey: (id) => storage.loadServiceKey(id) || '',
        getRestModel: (id) => storage.loadServiceSttModel(id)
            || (STT_PROVIDERS[id] && STT_PROVIDERS[id].defaultModel) || '',
        onBilled: handleSttBilled,
        // The microphone closing and reopening around the app's own speech (iPad,
        // paid hearing). The screen does not show it (Ken), so the saved conversation
        // is the only place it can be seen afterwards.
        onMicEvent: (kind) => { storage.logEvent(kind).catch(() => {}); },
    };
}

/* Switch what does the listening, from Settings. Covers the two cases setSource alone
 * cannot (CR-037): hearing was never set up at all (a browser with no recognizer of
 * its own started on the free option), and a switch TO the device's recognizer where
 * there is none - refused, keeping what works. Returns false when refused. */
function switchHearing(source) {
    const support = platform.speechRecognitionSupport();
    if (source === 'builtin' && !support.apiPresent) return false;
    if (!stt.setSource(source) && stt.currentSource() !== (source === 'builtin' ? 'browser' : source)) {
        stt.setSilenceThreshold(storage.loadSilenceThreshold());
        stt.init(sttInitOptions(source));
    }
    storage.setSttBackend(stt.currentSource());
    const paid = stt.currentSource() !== 'browser';
    listeningUnavailable = (paid || support.usable) ? null : support;
    applyListenAvailability();
    return true;
}

function adoptChosenHearingIfKeyed(service) {
    // Every key field calls this when its key changes, which makes it the one place a
    // "needs a key" note can be taken back once the key is there (CR-246).
    recheckKeyNotes();
    const chosen = storage.loadSttProvider();
    if (chosen !== service || !sttKeyFor(service)) return;
    if (stt.currentSource() === service) return;
    switchHearing(service);
}

/*
 * Status lines that said a key was missing, re-checked against the keys as they are
 * NOW (CR-246). They were written once and cleared only by the control that wrote them,
 * so "this service needs a key" stayed on screen after the key was pasted, and across
 * reopening Settings. Only the missing-key notes are touched; any other status stays.
 */
function recheckKeyNotes() {
    const chosen = storage.loadSttProvider();
    const hear = document.getElementById('sttProviderStatus');
    if (hear) {
        if (chosen !== 'builtin' && !sttKeyFor(chosen)) {
            setStatusLine('sttProviderStatus', 'warn',
                'This service needs a key before it can hear anything. Add one below.');
        } else if (/needs a key/.test(hear.textContent)) {
            setStatusLine('sttProviderStatus', null, '');
        }
    }
    const byLabel = { 'Deepgram': 'deepgram', 'Azure Speech': 'azure',
        ...Object.fromEntries(Object.entries(TTS_PROVIDERS).map(([id, pr]) => [pr.label, id])) };
    for (const el of document.querySelectorAll('#settingsDialog .api-key-status')) {
        const m = !el.hidden && /^Add your (.+?) key above/.exec(el.textContent || '');
        if (m && byLabel[m[1]] && serviceKeyFor(byLabel[m[1]])) {
            el.hidden = true; el.textContent = '';
        }
    }
}

function serviceKeyFor(provider) {
    if (provider === 'azure') return (storage.loadAzureKey() || '').trim();
    if (provider === 'deepgram') return (storage.loadDeepgramKey() || '').trim();
    if (TTS_PROVIDERS[provider]) return (storage.loadServiceKey(provider) || '').trim();
    return '';
}

/*
 * The user's chosen voice for a paid service, falling back to that service's default.
 *
 * ⚠ EVERY SERVICE IS NAMED, and the last line returns nothing rather than guessing.
 * This used to end `return storage.loadAuraVoice() || …`, which meant OpenAI, Google
 * Cloud and ElevenLabs were all handed a DEEPGRAM voice id — refused on every
 * utterance. A voice id belongs to exactly one service and there is no sensible
 * default across them, so an unknown service gets nothing and the backend falls back
 * to its own default.
 */
function paidVoiceFor(provider) {
    if (provider === 'azure') return storage.loadAzureVoice() || ttsAzure.DEFAULT_VOICE;
    if (provider === 'deepgram') return storage.loadAuraVoice() || ttsDeepgram.DEFAULT_VOICE;
    if (TTS_PROVIDERS[provider]) {
        return storage.loadServiceVoice(provider) || TTS_PROVIDERS[provider].defaultVoice;
    }
    return '';
}

// Same shape as showDeepgramStatus, for whichever of the two Aura voice pickers is
// being tested.
function showAuraStatus(which, kind, msg) {
    setStatusLine(which === 'partner' ? 'auraPartnerVoiceStatus' : 'auraVoiceStatus', kind, msg);
}

// The Aura voice the Practice partner speaks in: the user's chosen partner voice,
// or the first voice in the list that is not the user's own, so the two sides are
// audibly different out of the box — the same rule as the browser-voice path.
function pickAuraPartnerVoice(chosen = storage.loadAuraPartnerVoice()) {
    if (chosen) return chosen;
    const own = storage.loadAuraVoice() || ttsDeepgram.DEFAULT_VOICE;
    const other = ttsDeepgram.VOICES.find((v) => v.id !== own);
    return other ? other.id : own;
}

// The same rule for Azure. Written out rather than folded into the function above
// because the two draw on different voice lists and different stored settings, and a
// shared version would take four arguments to say what two lines say plainly.
function pickAzurePartnerVoice(chosen = storage.loadAzurePartnerVoice()) {
    if (chosen) return chosen;
    const own = storage.loadAzureVoice() || ttsAzure.DEFAULT_VOICE;
    const other = azureVoiceList().find((v) => v.id !== own);
    return other ? other.id : own;
}

// The account's own voice list when it has been fetched, as the Settings pickers use;
// the shipped short list only until then (CR-235).
function azureVoiceList() {
    const cat = storage.loadAzureVoiceCatalog();
    return (cat && Array.isArray(cat.voices) && cat.voices.length) ? cat.voices : ttsAzure.VOICES;
}

// The same rule again for a catalog service (OpenAI, Google Cloud, ElevenLabs): the
// user's chosen partner voice, or the first in that service's list that is not the one
// they speak with. Written as one function rather than three because these three DO
// share a list shape — which is the whole claim of the catalog — where Deepgram's and
// Azure's do not.
function pickRestPartnerVoice(id, chosen = storage.loadServicePartnerVoice(id)) {
    if (chosen) return chosen;
    const provider = TTS_PROVIDERS[id];
    if (!provider) return null;
    const own = storage.loadServiceVoice(id) || provider.defaultVoice;
    const list = (storage.loadServiceVoiceCatalog(id) || provider.voices || []);
    return pickOtherVoice(list, own);   // same language first (CR-093)
}

/*
 * Everything that speaks AS SOMEONE OTHER THAN THE USER passes this: the Practice Mode
 * partner, the practice tour, and the spoken Settings help.
 *
 * ⚠ EVERY SERVICE'S VOICE GOES IN EVERY TIME, and that is the point rather than
 * belt-and-braces. tts.js takes the one that matches the service in use, so a caller
 * never has to know which that is — and the bug this prevents has happened twice.
 * Spoken help once passed only `voiceURI`, which the Deepgram backend ignores, so a
 * user on a paid voice heard the app explain itself in THEIR OWN voice: intelligible,
 * and indistinguishable from themselves, which loses half the point. Then the overrides
 * were carried as two named fields, `auraModel` and `azureVoice`, and when three more
 * services arrived they all fell to the Aura branch and were handed a Deepgram voice id.
 *
 * ⚠ SO IT IS A MAP KEYED BY SERVICE, and it must stay one. A named field per service is
 * a thing to remember at every call site; a map keyed by the same id everything else
 * uses cannot silently address the wrong service.
 */
function partnerVoiceOptions(scenario = null) {
    const voiceFor = {
        deepgram: pickAuraPartnerVoice(),
        azure: pickAzurePartnerVoice(),
    };
    for (const id of Object.keys(TTS_PROVIDERS)) voiceFor[id] = pickRestPartnerVoice(id);
    // A practice scenario's own voice replaces the general practice voice for the
    // service it was chosen on (Practice Scenarios document, section 3). Only the
    // practice partner passes a scenario: spoken help and the tour keep the general
    // voice, which is what the document promises.
    const own = (scenario && scenario.voices) || {};
    for (const [service, id] of Object.entries(own)) {
        if (id && service !== 'builtin') voiceFor[service] = id;
    }
    return { voiceURI: own.builtin || pickPartnerVoice(), voiceFor };
}

// The voices a practice scenario can be given: those of the service the user speaks
// with right now, drawn from the same lists the Speech tab's pickers use.
function practiceVoiceChoices() {
    const service = storage.loadTtsProvider();
    const named = (v) => [v.id, v.detail ? `${v.name} — ${v.detail}` : (v.name || v.id)];
    if (service === 'deepgram') return { service, options: ttsDeepgram.VOICES.map(named) };
    if (service === 'azure') return { service, options: azureVoiceList().map(named) };
    if (TTS_PROVIDERS[service]) {
        const p = TTS_PROVIDERS[service];
        return { service, options: (storage.loadServiceVoiceCatalog(service) || p.voices || []).map(named) };
    }
    return { service: 'builtin',
        options: tts.usableVoices(storage.loadShowNoveltyVoices()).map((v) => [v.voiceURI, tts.voiceLabel(v)]) };
}

function showApiKeyStatus(kind, msg) {
    const el = document.getElementById('apiKeyStatus');
    if (!el) return;
    if (!msg) { el.hidden = true; el.textContent = ''; el.className = 'api-key-status'; return; }
    el.hidden = false;
    el.textContent = msg;
    el.className = 'api-key-status ' + (kind === 'ok' ? 'ok' : kind === 'checking' ? 'checking' : 'warn');
}

// Format-check the current field value and reflect it under the field. Empty is not
// "invalid" (that's the missing-key case), so it just clears the line.
function reflectApiKeyFormat() {
    // Read through keyFieldValue: a redacted field holds "sk-ant-…4f2a", which
    // would fail the length check and put a red "too short" warning under a
    // perfectly good saved key.
    const input = document.getElementById('apiKeyInput');
    const key = keyFieldValue(input) ?? (storage.loadApiKey() || '');
    if (!key) { showApiKeyStatus(null, ''); return; }
    const v = llm.validateKeyFormat(key);
    if (v.ok) { showApiKeyStatus(null, ''); return; }
    const msg = v.reason === 'prefix' ? "This doesn't look right — a Claude key starts with sk-ant-."
        : v.reason === 'whitespace' ? 'Remove the spaces — a key is one unbroken string.'
        : 'This looks too short — check you copied the whole key.';
    showApiKeyStatus('warn', msg);
}

let lastSpeechResultAt = 0;

function handleSpeechResult(liveText, partnerHeard = true) {
    // The gap between deliveries WHILE THE PARTNER IS SPEAKING (CR-125). The app's own
    // words coming back are not partner speech, and a gap that spans a stop is not a
    // gap in delivery, so neither is counted; the clock restarts when listening stops.
    if (partnerHeard && liveText) {
        const now = Date.now();
        if (lastSpeechResultAt) metrics.sttGap(now - lastSpeechResultAt);
        lastSpeechResultAt = now;
    }
    // Live transcript while the partner is speaking — provisional, not yet
    // confirmed. Confirmation happens implicitly when the user picks a response.
    updatePartnerLive(liveText);
    if (liveText) ui.setTranscriptState('unconfirmed');
}

// The partner produced genuine (non-echo) speech. If they resumed after a pause
// that already fired a checkpoint, a placeholder may be scheduled or mid-utterance
// to hold the floor while the user chooses — but the partner is talking again, so
// that response window is stale. Cancel the placeholder timer (and any playing
// placeholder) so nothing is spoken over the partner; the next silence checkpoint
// re-arms and regenerates from the combined speech.
function handlePartnerResumed() {
    // The partner started talking again — abort and reset the placeholder ladder so
    // nothing is spoken over them (Ken). The next silence checkpoint regenerates from
    // the fuller utterance and re-arms placeholders. Detecting resumption fast matters
    // here; it's caught on the first interim STT result (except while a placeholder is
    // actively playing, where the echo guard blocks detection until it finishes — a
    // known limitation until Phase-2 partner voice recognition).
    // abortPlaceholders, not just stop: a generation still running from the last pause
    // must not restart the ladder when it returns; the next pause re-arms it (CR-183).
    abortPlaceholders();
}

// Fired each time the partner pauses for the configured silence period.
// Recording continues; we just take everything collected so far and refresh
// the response options from it. A later (more complete) period supersedes this.
// Per the no-confirmation-gate decision (June 15 2026) generation fires here on
// silence — there is no confirm-the-transcript step.
async function handleSilencePeriod(text) {
    metrics.checkpoint();
    lastSpeechResultAt = 0;   // the gap that ends at a checkpoint is the silence itself
    currentPartnerText = text;
    updatePartnerLive(text);
    // Mirror the pane in the transcript: write the partner's raw line now (Ken).
    // Each pause overwrites it and clears the cleaned line; it's finalized (cleaned
    // filled) when the user responds. Fire-and-forget so it doesn't delay options.
    const unfiled = newPartnerWords(text);
    if (unfiled) storage.logPartnerInterim({ rawTranscript: unfiled, partner: partnerStamp() });
    engine.partnerSpeaking(text);
    // The pause schedules the next holding phrase itself (August 7 2026: never gated on
    // the AI). The first of a turn comes the initial delay after a pause; later pauses
    // in the same turn wait the subsequent delay and count toward "Maximum per turn"
    // (Ken, November 13 2026). generateOptions only confirms or cancels it.
    // While Just listening, arm() does nothing (placeholders.setQuiet).
    placeholders.arm();
    if (justListening) { requestOptionsWhileListening(); return; }
    await generateOptions(text);
}

/*
 * Just listening: ask for a new set only once the set on screen has been up for the
 * "keep options up" time (Ken, December 7 2026). A pause that comes sooner is held, not
 * dropped: when the time is up the app asks once, with everything heard by then. The
 * decision itself is convLogic.justListeningWait, which is unit-tested.
 */
function requestOptionsWhileListening() {
    if (!justListening || jlTimer) return;   // one already waiting will use the newest words
    const wait = convLogic.justListeningWait({
        now: Date.now(), shownAt: jlShownAt,
        holdMs: storage.loadJustListeningHold() * 1000, busy: jlBusy,
    });
    if (wait === null) { jlAgain = true; return; }
    jlTimer = setTimeout(async () => {
        jlTimer = null;
        if (!justListening || !currentPartnerText) return;
        jlBusy = true;
        try { await generateOptions(currentPartnerText); }
        finally {
            jlBusy = false;
            jlShownAt = Date.now();
        }
        if (jlAgain) { jlAgain = false; requestOptionsWhileListening(); }
    }, wait);
}

// The panel's "Just listening" button, so a lit one is kept in view like any lit button.
function listeningButtonId() {
    const it = (expressPanel.getModel().context || []).find((x) => x && x.type === 'listening');
    return it ? it.id : null;
}

function resetJustListeningTiming() {
    if (jlTimer) { clearTimeout(jlTimer); jlTimer = null; }
    jlAgain = false;
    jlShownAt = 0;
}

function setJustListening(on) {
    if (justListening === !!on) return;
    justListening = !!on;
    // The roles exclude each other (Ken, December 20 2026).
    if (justListening && takingQuestions) setTakingQuestions(false);
    placeholders.setQuiet(justListening);
    resetJustListeningTiming();
    storage.logEvent(justListening ? 'just listening on' : 'just listening off');
    renderExpressPanel();
}

/*
 * The "Just listening" button. Switching it ON re-asks the AI, so the options on screen
 * become ways to join in; switching it OFF does not, the same rule as the rest of the
 * Context band. A pause after it is off gets ordinary options and holding phrases again.
 */
async function handleToggleListening(item) {
    if (editedInSettings(item)) return;
    setJustListening(!justListening);
    // Switching on re-asks the AI below; a pause meanwhile waits for that set rather
    // than overtaking it.
    if (justListening && currentPartnerText) jlShownAt = Date.now();
    ui.setStatus(justListening ? 'Just listening' : 'Listening normally');
    await noteContextSet('listening', justListening);
}

function takingQuestionsButtonId() {
    const it = (expressPanel.getModel().context || []).find((x) => x && x.type === 'questions');
    return it ? it.id : null;
}

function setTakingQuestions(on) {
    if (takingQuestions === !!on) return;
    takingQuestions = !!on;
    if (takingQuestions && justListening) setJustListening(false);
    // A question session starts with nothing said and no word to explain.
    talkSaid = [];
    talkUnclear = [];
    talkClarify = null;
    storage.logEvent(takingQuestions ? 'taking questions on' : 'taking questions off');
    renderExpressPanel();
}

/*
 * The "Taking questions" button. Unlike "Just listening", switching it OFF asks again
 * too, the same rule as a topic: the options on screen were answers built for a
 * question session, and switching it off is a request for ordinary options.
 */
async function handleToggleQuestions(item) {
    if (editedInSettings(item)) return;
    setTakingQuestions(!takingQuestions);
    await syncTopicDocs();   // the topic's documents move between the two ways of being sent
    ui.setStatus(takingQuestions
        ? (activeTopic ? `Taking questions on ${activeTopic.name || 'this topic'}` : 'Taking questions')
        : 'Chatting');
    metrics.event(metrics.EV.CONTEXT_SET, { kind: 'questions' });
    if (await refreshForContextChange()) metrics.event(metrics.EV.CONTEXT_REFRESH, { kind: 'questions' });
}

// Audio uploaded to the paid transcription service, in seconds. Reported per
// speech burst (the gate closing), so the running total reflects what was actually
// sent rather than how long the microphone was open — which is the difference the
// gating exists to create, and the number the user is billed on.
function handleSttBilled(seconds) {
    // The source reports its cumulative total for the session; store the delta.
    const delta = seconds - sttBilledThisSession;
    sttBilledThisSession = seconds;
    if (delta > 0) storage.addSttSeconds(delta);
}

// WHY THIS IS A WHITELIST AND NOT `status === 'listening'` (Ken, iPad, August 3 2026).
// It used to be that one-liner, which made every status the app did not recognise mean
// NOT LISTENING — silently, since none of the branches below match either, so nothing
// was shown and nothing was logged. The paid backend emits 'capturing' when the voice
// gate opens, i.e. the moment the user STARTS SPEAKING, so the indicator went dark
// exactly when it was most true. Capture carried on underneath, which is why speech
// still reached the transcript while the button said it was off.
//
// The knock-on was the damaging part: with isListening false, the next tap of the
// Listen button took the START branch instead of the stop branch, and
// startFreshListening() cleared the accumulated transcript. Repeated taps therefore
// discarded the partner's earlier speech a piece at a time — Ken counted to twelve and
// the recorded turn held only "seven, eight, nine, 10, 11, 12".
//
// So: only an explicit stop or error turns the indicator off. An unknown status leaves
// the state ALONE and is logged, because a silent state change is what made this cost
// an evening — the failure looked like a dead button rather than a status mapping.
function handleSttStatus(status, detail) {
    const was = isListening;
    // ⚠ 'idle' IS WHAT THE PHRASE-AT-A-TIME SOURCES REPORT WHEN THEY STOP, and this
    // function only knew 'stopped'. So every ordinary stop on those services logged
    // `unknown status "idle"` as an error, which trips the transcript's red wash — the
    // app telling the user something had gone wrong at the moment nothing had.
    if (status === 'stopped' || status === 'idle' || status === 'error') {
        isListening = false;
        lastSpeechResultAt = 0;   // no delivery gap spans a stop (CR-125)
    }
    else if (status === 'listening') isListening = true;
    // 'capturing' — the voice gate opened, i.e. someone is speaking right now. It
    // reports activity WITHIN a listening session, so it must leave the state alone:
    // clearing it was the bug, and setting it would be wrong in the other direction,
    // since the gate can open on the first syllable before the socket has finished
    // connecting and the button would then claim to be listening early — the very
    // thing moving 'listening' to ws.onopen was meant to stop. Measured: it does.
    else if (status === 'capturing') { /* activity, not a state change */ }
    // 'warning' — something went wrong with ONE phrase and capture is still running.
    // It has to be a separate state from 'error', because an error is fatal for the
    // whole listening session (handleSourceError clears the intent so nothing retries
    // into the same failure). That is right for a rejected key and wrong for a single
    // request that timed out on a flaky connection, where the next phrase would very
    // likely have worked — switching the microphone off there would turn a hiccup
    // into the end of the conversation.
    else if (status === 'warning') { /* recoverable: keep listening */ }
    else storage.logError('stt-status', `unknown status "${status}"`);
    // ⚠ THE MICROPHONE GOING ON OR OFF IS A USER-VISIBLE EVENT AND WAS NOT RECORDED.
    // Recorded HERE, off the was/is comparison this function already keeps, because it
    // is the only place that knows whether capture actually changed - the button is set
    // directly from several other paths (practice mode cues the AI partner with it and
    // opens no microphone at all), so recording from the button would log listening
    // that never happened.
    if (isListening !== was) storage.logEvent(isListening ? 'listen on' : 'listen off');
    ui.setListenButtonState(isListening);

    if (status === 'error') {
        ui.setStatus(`Microphone error: ${detail}`);
        // Record it — this also trips the transcript red-wash (via the
        // 'aac-error-logged' event) so a speech-recognition failure isn't silent now
        // that the status bar is hidden. The common case is 'network': the browser's
        // speech recognition is cloud-based (Chrome→Google, Edge→Microsoft), so with
        // no internet it can't transcribe at all and this is the only signal the user gets.
        storage.logError('stt', detail || 'unknown');
    } else if (status === 'warning') {
        // Recorded but not announced: it trips the transcript red-wash, which is the
        // right signal for "some of what they said may be missing", and there is
        // nothing for the user to do about it mid-conversation.
        storage.logError('stt', detail || 'a phrase could not be transcribed');
    } else if (status === 'listening') {
        ui.setStatus('Listening...');
    } else if (status === 'stopped' || status === 'idle') {   // REST sources say 'idle' (CR-108)
        ui.setStatus('Ready');
    }
}

// How long the Start button will wait for storage before going on without it.
// Generous — this is a stuck-detector, not a performance budget.
const STORAGE_WARMUP_MS = 6000;
// How much longer the pre-start chain will wait for a restore that is still running
// before it concludes there is no folder. Separate from the warm-up deadline above
// and deliberately so: that one decides when to stop BLOCKING Start, this one decides
// when it is safe to ANSWER a question about the folder. Conflating them is what put
// a reconnect card in front of a folder that was in the middle of connecting.
const FOLDER_ANSWER_GRACE_MS = 8000;

// Resolve `promise`, or give up after `ms` and carry on. Resolves rather than
// rejects, so callers need no extra error path; a timeout is logged, because a
// storage layer that stops answering is worth knowing about even though the app
// survives it.
/*
 * Stop waiting for `promise` after `ms` so the caller can carry on — and report a
 * fault ONLY if the work never finishes at all.
 *
 * ⚠ THE TWO ARE SEPARATE, AND CONFLATING THEM PUT A RED WASH ON THE TRANSCRIPT AT
 * EVERY LAUNCH. The deadline exists to stop BLOCKING Start; reaching it says the
 * work is SLOW, which is not the same as saying it is BROKEN. On Android, opening a
 * real data folder simply takes longer than the deadline, so every launch logged a
 * failure and painted the transcript with the app's error signal while the folder
 * connected perfectly well moments later (Ken, August 31 2026 - the trace on the
 * same launch reads "connected").
 *
 * A false alarm on that signal is worse than no signal: it is meant to tell the user
 * and their partner "expect a hiccup", and one that fires on every healthy start
 * teaches them to ignore the one time it matters.
 *
 * So: the deadline resolves QUIETLY, and a separate, much longer watch reports the
 * genuine case - work that has still not answered long afterwards.
 */
const HANG_FACTOR = 5;      // how much longer than the deadline counts as a real hang

async function withTimeout(promise, ms, label) {
    let deadlineTimer = null;
    let hangTimer = null;
    // ⚠ Whether the WORK finished, tracked separately from whether the RACE settled.
    // The race settles at the deadline, so a flag set in its `finally` would mark the
    // work "done" the moment we stopped waiting for it - and silence the hang watch
    // in exactly the case it exists for.
    let workDone = false;
    let hangLogged = false;
    const startedAt = Date.now();
    const done = () => {
        workDone = true;
        if (hangTimer !== null) clearTimeout(hangTimer);
        // Say how long it really took once it does finish, so a report can tell a slow
        // folder (Google Drive on Android) from a stuck one (Ken, October 16 2026).
        if (hangLogged) {
            try { storage.logError('timeout', `${label} finished after ${Date.now() - startedAt}ms`, null, { quiet: true }); } catch { /* best-effort */ }
        }
    };
    Promise.resolve(promise).then(done, done);

    const hangMs = ms * HANG_FACTOR;
    const watchForHang = () => {
        if (workDone) return;
        // A folder-permission dialog on screen is not a hang: the storage layer is
        // waiting on the USER, who may take as long as they like.
        if (storage.isAwaitingPermission()) { hangTimer = setTimeout(watchForHang, hangMs); return; }
        // ⚠ QUIET (Ken, October 16 2026): no pink wash. On a tablet whose data folder is
        // in Google Drive this fires at every Start while the app carries on normally
        // from its own copy, so the wash told the user nothing and taught them to ignore
        // it. It still goes in the error log and the reports, which is where it is used.
        hangLogged = true;
        try { storage.logError('timeout', `${label} had still not finished after ${hangMs}ms`, null, { quiet: true }); } catch { /* best-effort */ }
    };
    hangTimer = setTimeout(watchForHang, hangMs);

    let raceSettled = false;
    const deadline = new Promise((resolve) => {
        const check = () => {
            if (raceSettled || workDone) return;
            if (storage.isAwaitingPermission()) { deadlineTimer = setTimeout(check, ms); return; }
            resolve(null);      // carry on WITHOUT logging - slow is not broken
        };
        deadlineTimer = setTimeout(check, ms);
    });
    try {
        return await Promise.race([promise, deadline]);
    } finally {
        raceSettled = true;
        if (deadlineTimer !== null) clearTimeout(deadlineTimer);
        // hangTimer is deliberately NOT cleared here: the work may still be running,
        // and it is the only thing left watching it.
    }
}

// Adopt the data folder (or, on iPad, device storage) and reconcile every
// user-owned file against it: the folder copy wins where it exists, the
// localStorage cache is promoted where it doesn't (the v0.2.25 rule).
async function warmUpStorage() {
    try { await storage.restoreDataFolder(); } catch { /* no stored handle yet */ }
    // Ask the browser to promise not to erase this origin's storage. Fire and
    // forget: on Chrome and Safari the answer is silent - no prompt, no tap - so
    // there is nothing to wait for and nothing for the user to do.
    //
    // It used to be asked ONLY by a button in Settings, which is shown only where
    // there is no folder picker (the iPad). That was reasonable while a folder meant
    // Windows: the real data sits on disk, outside anything the browser sweeps. It
    // stopped being reasonable when Android turned out to have a folder too - a
    // phone runs out of space, Chrome is more aggressive when it does, and what is
    // lost is the app's memory of WHICH folder plus every setting. Recoverable, but
    // only by someone who had saved a settings profile into the folder first.
    //
    // So it is asked for everywhere, always, because it costs nothing to ask. The
    // button stays for the iPad, where it is also the only place the answer is
    // reported; everyone else can read the result under "persisted" in a problem
    // report. A promise worth having should not depend on finding a control.
    storage.requestPersistentStorage().catch(() => { /* declining is not an error */ });
    // Reload the worldview profile from the (now-restored) data folder, then
    // reconcile: if answers accumulated only in the localStorage cache (no
    // folder earlier), promote them to the on-disk worldview.json now.
    try { await worldview.load(); } catch { /* keep cached/empty profile */ }
    try { await worldview.syncToFolder(); } catch { /* best-effort */ }
    // Same for the relationship graph.
    try { await relationships.load(); } catch { /* keep cached/empty graph */ }
    try { await relationships.syncToFolder(); } catch { /* best-effort */ }
    // Same for My Places.
    try { await places.load(); } catch { /* keep cached/empty places */ }
    try { await places.syncToFolder(); } catch { /* best-effort */ }
    try { await topics.load(); } catch { /* keep cached/empty topics */ }
    try { await topics.syncToFolder(); } catch { /* best-effort */ }
    try { await practiceLibrary.load(); } catch { /* keep cached/empty scenarios */ }
    try { await practiceLibrary.syncToFolder(); } catch { /* best-effort */ }
    try { await voiceProfile.load(); } catch { /* keep cached/empty voice data */ }
    try { await voiceProfile.syncToFolder(); } catch { /* best-effort */ }
    // Same for the Express Panel items (adopt the folder copy, else promote cache).
    try { await expressPanel.load(); } catch { /* keep cached/default items */ }
    try { await expressPanel.syncToFolder(); } catch { /* best-effort */ }
    renderExpressPanel(); // reflect any adopted items
    // Same for the control phrases (Hold on / Pardon? / openers / closers).
    try { await controlPhrases.load(); } catch { /* keep cached/default phrases */ }
    try { await controlPhrases.syncToFolder(); } catch { /* best-effort */ }
    try { await placeholderPhrases.load(); } catch { /* keep cached/default phrases */ }
    try { await placeholderPhrases.syncToFolder(); } catch { /* best-effort */ }
    applyControlPhrases();
}

// A second tap on Start while the first is still waiting on storage ran everything
// twice, and the second engine reset could land after the conversation had begun
// (CR-215). The button is disabled while starting and re-enabled when the start
// finishes or fails.
let startInProgress = false;
// After a second with nothing else on screen, Start says it is working (Ken, November
// 24 2026): a disabled button that looks the same as an enabled one read as "Start does
// nothing". Most starts finish well inside the second and never show it.
let startSlowTimer = null;
function setStartBusy(busy) {
    startInProgress = busy;
    const btn = document.getElementById('startBtn');
    if (!btn) return;
    btn.disabled = busy;
    if (busy) btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
    if (startSlowTimer) { clearTimeout(startSlowTimer); startSlowTimer = null; }
    if (busy) {
        if (!btn.dataset.label) btn.dataset.label = btn.textContent;
        startSlowTimer = setTimeout(() => { if (startInProgress) btn.textContent = 'Starting…'; }, 1000);
    } else if (btn.dataset.label) {
        btn.textContent = btn.dataset.label;
    }
}

async function handleStart() {
    if (singleInstance.isBlocked()) return;   // another copy is open (SEC-9)
    if (startInProgress) return;
    setStartBusy(true);
    metrics.event(metrics.EV.START_PRESSED);
    // Bring the audio context up NOW, while a real tap is in hand. The chime
    // itself is fired from an async recognizer callback where WebKit would refuse
    // to start audio (see chime.unlock).
    chime.unlock();
    // Same reason, for the paid voice: iOS refuses to start audio outside a user
    // gesture, and placeholders fire on TIMERS — so without this the app would go
    // silent exactly when it is trying to hold the floor.
    wakeListeningAudio();   // wake the listening audio inside this tap
    tts.unlockAudio();
    // Same reason again, and it must stay ABOVE the first await below: a fullscreen
    // request is only granted while user activation lasts, and the first await in an
    // async handler ends it.
    // ⚠ THE DATA FOLDER IS ASKED FOR BEFORE FULL SCREEN, AND THE ORDER IS THE POINT.
    // requestFullscreen CONSUMES the tap - it does not merely need one - so anything
    // asking afterwards finds the tap already spent. Measured on Ken's Android tablet,
    // which has full screen ON: the trace read "tap:asking:activation-GONE", while his
    // phone, with it OFF, was unaffected. Chrome granted the permission anyway, so
    // this is a latent fault rather than the cause of what he was seeing - but a
    // browser that enforces it would break the folder to win a cosmetic full screen,
    // which is the wrong way round. Getting back into the user's own data outranks it.
    //
    // Android does not retain folder permission between launches (measured, INCLUDING
    // as an installed app), so it must be asked for at every start; asking here spends
    // the tap the user has already made. Windows keeps its permission, so this is a
    // no-op there. Not awaited: warmUpStorage picks up the answer, and blocking Start
    // on a dialog would leave a dead-looking button while the user reads it.
    storage.requestFolderPermissionNow();
    requestAppFullscreen();
    applyScreenOrientation();
    // Check for a newer deployed version when the session starts. If one is
    // found the worker activates and the controllerchange handler in index.html
    // reloads the page; when nothing is new this is a cheap no-op.
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistration()
            .then((reg) => reg && reg.update())
            .catch(() => { /* update check is best-effort */ });
    }
    // Warm up storage, but NEVER let it strand the user on the Start screen. Each
    // call is already try/caught, which covers a rejection — it does not cover a
    // promise that simply never settles, and a hung storage call here would leave
    // Start looking like a dead button with nothing on screen and nothing logged.
    // The data is a nice-to-have at this moment (every module falls back to its
    // localStorage cache); getting the user into the conversation is not.
    await withTimeout(warmUpStorage(), STORAGE_WARMUP_MS, 'storage warm-up');
    // Storage is now reconnected, so the weekly report can count what is actually
    // on disk. See scheduleWeeklyReport for why it is not on a page-load timer.
    scheduleWeeklyReport();
    // The phrase lists are loaded from the folder by now. A short delay keeps the first
    // fetches clear of the pre-start screens and the first thing the user says.
    setTimeout(refreshPhraseAudio, 2000);
    // Fresh conversation state for this session.
    engine.reset();
    ui.showEngineState(engine.getSnapshot());
    // Pre-start screens run in a strict SEQUENCE, never overlapping (Ken, July 18
    // 2026): Start (greyed screen) → the "What's new" upgrade screen (Close) → the
    // listening notice (Continue anyway) → the API-key notice (Close) → the
    // conversation. Each step hands off to the next only when dismissed, so no two
    // ever sit on top of each other. All three intermediate screens are optional
    // and skipped when not needed.
    //
    // The listening notice comes BEFORE the API-key one because it is about where
    // the user opened the app, and its remedy ("open it in Safari instead") is
    // something they may want to act on before anything else — whereas the API key
    // can be added at any time from Settings.
    //
    // Step 1b, ahead of all of them: "Before you use Conversant" (Ken, December 7 2026),
    // shown until this device has answered "I understand". It goes first because it is
    // about using the app at all, where every later step is about this session.
    beforeYouUseStep();
}

function beforeYouUseStep() {
    const prompt = document.getElementById('beforeUsePrompt');
    let understood = null;
    try { understood = storage.loadBeforeYouUseUnderstood(); } catch { /* show it */ }
    const show = beforeYouUse.shouldShow({
        forced: beforeYouUse.forcedByAddress(location.search), understood,
    });
    if (!show || !prompt) return whatsNewStep();
    document.getElementById('beforeUseNotes').hidden = false;
    document.getElementById('beforeUseContact').hidden = true;
    document.getElementById('startBtn').hidden = true;   // the card carries its own controls
    setStartScreenFooter(false);   // as for "What's new": the card needs the whole region
    prompt.hidden = false;
    keepStartFocus(prompt);
}

// "I understand" remembers it; "Continue for now" does not, so the notes come back next
// launch. Either way the start sequence carries on: this is a notice, never a gate.
function leaveBeforeYouUse(understood) {
    if (understood) {
        try { storage.saveBeforeYouUseUnderstood(beforeYouUse.NOTES_VERSION); }
        catch { /* best-effort: worst case the notes show again */ }
    }
    document.getElementById('beforeUsePrompt').hidden = true;
    document.getElementById('startBtn').hidden = false;
    setStartScreenFooter(true);
    whatsNewStep();
}

function showBeforeUsePart(contact) {
    document.getElementById('beforeUseNotes').hidden = contact;
    document.getElementById('beforeUseContact').hidden = !contact;
    const a = document.activeElement;
    if (a && a.offsetParent === null) try { a.blur(); } catch { /* gone */ }
    keepStartFocus(document.getElementById(contact ? 'beforeUseContact' : 'beforeUseNotes'));
}

function whatsNewStep() {
    const whatsNewNotes = whatsNew.pending(APP_VERSION);
    if (whatsNewNotes.length) {
        // Step 2 — upgrade screen. The app has already re-rendered post-update, so
        // the transcript's location is known; the panel fills that region (a
        // keyguard opening — Spatial Stability). "Close" advances to step 3.
        document.getElementById('startBtn').hidden = true;   // panel carries its own "Close"
        // The notice fills the transcript region, so nothing else may stand in it
        // (Ken, August 19 2026). The version line and the report link are siblings
        // inside the same block, and the notice is a flex item sharing the height
        // with them — so every line they occupy is a line of release notes the user
        // has to scroll to reach. Neither is needed on this screen: they exist for a
        // tester whose app is too broken to drive, and reaching this notice means it
        // started, pressed Start, and rendered. Restored on dismiss, because the
        // API-key notice that may follow shows in this same block.
        setStartScreenFooter(false);
        whatsNew.renderPanel(APP_VERSION, whatsNewNotes, afterWhatsNew);
    } else {
        afterWhatsNew();
    }
}

// Step 3 was a "listening may not work here" notice. REMOVED (Ken, July 30 2026)
// once the iPad Home Screen app was confirmed working apart from capture: "I'm not
// convinced that it is necessary to keep hitting a person in the face with this
// warning each time they start the app, they will understand that quickly and
// probably before they create the desktop app via user documentation."
//
// It is a property of the platform, not an event — it is identical on every launch
// and there is nothing to act on, so a recurring modal step teaches nothing after
// the first read and costs a tap forever. The user documentation carries it
// instead. What survives in code: the verdict still reaches the screen-reader
// status line, still disables the control where there is no recognizer at all, and
// is still reported by platform.describe() in a bug report.
function afterWhatsNew() {
    setStartScreenFooter(true);
    afterFolderNotice();
}

// Step 3b — the reconnect notice, shown only when a folder is REMEMBERED but the
// app has not been let back into it. Its whole purpose is to put a fresh tap behind
// the permission request: the automatic attempt during start-up happens several
// steps after the Start tap, and where the browser no longer counts that tap as
// recent, the request is refused outright (measured on Android, every launch).
//
// It comes BEFORE the API-key notice for the same reason the listening notice used
// to: it is about the app finding the user's own data, and carrying on without it
// means this session writes to the localStorage cache instead of their folder. An
// API key can be added at any time afterwards from Settings.
//
// Skipped entirely where the folder connected normally, so Windows sees nothing new.
async function afterFolderNotice() {
    const prompt = document.getElementById('folderPrompt');
    // ⚠ WAIT FOR THE RESTORE BEFORE DECIDING. This is what was actually putting the
    // card in front of Ken at every launch, and it is not about permission at all:
    // warmUpStorage is abandoned after STORAGE_WARMUP_MS so a hung storage layer can
    // never strand anyone on the Start screen, and on Android that deadline is reached
    // while the folder is still being opened - slow, not hung. The chain then asked
    // "do we have a folder?", got "not yet", and offered to reconnect one that was
    // already connecting. His report shows it finishing moments later, behind the card.
    //
    // So the deadline is left exactly as it is (it guards a real failure) and only the
    // QUESTION is deferred: give an in-flight restore a little longer to answer before
    // concluding there is no folder. Bounded, so a genuinely hung restore still falls
    // through to the card rather than replacing one stall with another.
    try { await storage.settleRestore(FOLDER_ANSWER_GRACE_MS); } catch { /* decide anyway */ }
    let needed = false;
    try { needed = !storage.hasDataFolder() && await storage.hasRememberedFolder(); }
    catch { needed = false; }
    if (!needed || !prompt) return afterSaveNotice();
    // Reset: the card is reused, and a failure last time rewrote its wording and hid
    // its button. Without this, one failed reconnect would leave the card permanently
    // stuck on its failure message for the rest of the session.
    const title = prompt.querySelector('.apikey-prompt-title');
    if (title) {
        title.textContent = 'Let Conversant back into your data folder to load your ' +
            'settings and conversations.';
    }
    const rbtn = document.getElementById('folderReconnectBtn');
    if (rbtn) { rbtn.hidden = false; rbtn.disabled = false; }
    document.getElementById('startBtn').hidden = true;   // the card carries its own controls
    document.getElementById('whatsNewPanel').hidden = true;
    prompt.hidden = false;
    keepStartFocus(prompt);
}

// Each start-up step hides the button that was just pressed. A keyboard or switch
// user was then dropped back at the top of the page; this hands focus to the next
// step's own button instead (CR-016). Only when focus has been lost, so nothing is
// taken from somebody who is elsewhere.
function keepStartFocus(region) {
    const a = document.activeElement;
    const lost = !a || a === document.body || a.offsetParent === null
        || !!(a.closest && a.closest('#startBlock'));
    if (!lost || !region) return;
    const b = [...region.querySelectorAll('button')].find((x) => !x.hidden && !x.disabled);
    if (b) try { b.focus({ preventScroll: true }); } catch { /* gone */ }
}

// Leave the reconnect notice, whichever way it was answered, and carry on down the
// chain. Never blocks: without the folder the app still runs on its cache, which is
// what it does for a user who has never chosen one.
function dismissFolderNotice() {
    document.getElementById('folderPrompt').hidden = true;
    document.getElementById('startBtn').hidden = false;
    afterSaveNotice();
}

// Step 3c — the app tested saving and could not (Ken, November 23 2026). Shown at
// every start until it is fixed, BEFORE anything else, because the person most hurt is
// the one who opens Settings next and spends an hour entering things: no save button
// or field in the app reports a failed write, so nothing else would tell them. Skipped
// when the check passed or never ran (no storage in use, the ordinary no-folder case).
function afterSaveNotice() {
    const check = storage.lastSaveCheck();
    const prompt = document.getElementById('savePrompt');
    if (!check || check.ok || !prompt) return afterListeningNotice();
    document.getElementById('savePromptText').textContent =
        saveCheckMessage(check, !storage.supportsUserChosenFolder());
    document.getElementById('startBtn').hidden = true;   // the card carries its own control
    document.getElementById('whatsNewPanel').hidden = true;
    prompt.hidden = false;
    keepStartFocus(prompt);
}

function dismissSaveNotice() {
    document.getElementById('savePrompt').hidden = true;
    document.getElementById('startBtn').hidden = false;
    afterListeningNotice();
}

// The version line and the "save a report" link at the foot of the pre-start block.
// Hidden only while the "What's new" notice is up, so it gets the whole transcript
// region; see the call site for why they are safe to drop for that one screen.
function setStartScreenFooter(show) {
    for (const id of ['startVersion', 'startReportBtn']) {
        const el = document.getElementById(id);
        if (el) el.hidden = !show;
    }
    refreshSwitchOffLink();   // goes with the report link
}

// Step 4 — the API-key notice, shown only when no key is set (informational: the
// app works without one). "Close" enters the conversation; "Add an API key"
// opens Settings. When a key IS set, skip straight into the conversation.
function afterListeningNotice() {
    const hasKey = !!(storage.loadApiKey() || '').trim();
    const prompt = document.getElementById('apiKeyPrompt');
    if (!hasKey && prompt) {
        document.getElementById('startBtn').hidden = true;   // Close is the proceed control here
        document.getElementById('whatsNewPanel').hidden = true;
        prompt.hidden = false;
        keepStartFocus(prompt);
    } else {
        finishStart();
    }
}

// The API-key notice sends the user to Settings to add a key. Closing Settings with a
// key now set means the notice has been answered, so go on into the app rather than
// show the same request again (Ken's iPhone, November 8 2026: he added the key, closed
// Settings and was asked for it again). Without a key it stays, so Close still works.
function leaveKeyNoticeIfAnswered() {
    const prompt = document.getElementById('apiKeyPrompt');
    if (!prompt || prompt.hidden) return;
    if ((storage.loadApiKey() || '').trim()) finishStart();
}

// Leave the pre-start sequence and enter the conversation: hide the start block and
// un-dim the conversation surface. The end of the Start → upgrade → listening →
// API-key chain.
function finishStart() {
    setStartBusy(false);
    document.getElementById('startBtn').hidden = false;   // restore for any later start screen
    document.getElementById('apiKeyPrompt').hidden = true;
    document.getElementById('folderPrompt').hidden = true;
    document.getElementById('savePrompt').hidden = true;
    document.getElementById('beforeUsePrompt').hidden = true;
    // Focus left behind on the page itself counts too: closing "What's new" removes
    // the button that had it (CR-122).
    const focusInStart = !document.activeElement || document.activeElement === document.body
        || !!(document.activeElement.closest && document.activeElement.closest('#startBlock'));
    document.getElementById('startBlock').classList.add('hidden');
    document.querySelector('main').classList.remove('disabled');
    // Before Start these regions are INERT, not just unclickable: pointer-events
    // blocks a tap but not a keyboard, so Tab from Start used to reach Listen and
    // the Express Panel and skip the start-up steps that reconnect the data folder
    // and unlock the audio (CR-017).
    document.querySelectorAll('[data-prestart-inert]').forEach((el) => el.removeAttribute('inert'));
    // Into the conversation: focus goes to Listen rather than the top of the page.
    if (focusInStart) keepStartFocus(document.getElementById('listenControls'));
}

/*
 * Wake the paid hearing services' shared listening audio, inside a real tap (see
 * audio-session.js). ONLY when a paid service is listening: the device's own
 * recognizer never uses it, and making it on every device kept an unused audio channel
 * running all session on computers, Android and the iPad's Safari tab (November 13 2026
 * findings, item 9). Called from Start, Listen, and the taps that reply - a reply's tap
 * is what lets automatic listening restart afterwards if something (a phone call, Siri)
 * stopped the audio, where before only a Listen tap could.
 */
function wakeListeningAudio() {
    if (stt.currentSource() !== 'browser') audioSession.unlockCapture();
}

/* Wake every audio connection the app uses, from inside a tap. Cheap: each one is
 * skipped when it is already running. */
function wakeAllAudio() {
    try { audioClock.refreshLeftStopped(); } catch { /* never block a tap */ }
    try { tts.unlockAudio(); } catch { /* never block a tap */ }
    try { chime.unlock(); } catch { /* never block a tap */ }
    try { wakeListeningAudio(); } catch { /* never block a tap */ }
}

/*
 * AUDIO THAT SAYS IT IS RUNNING BUT IS NOT (Ken's iPad, November 25 2026; see
 * audio-clock.js). Left open overnight, the installed app's voice, listening tone and
 * paid listening were all silent while every audio connection reported "running", and
 * a reload fixed it. This closes any connection whose clock has stopped; its owner
 * makes a new one, and the next tap wakes it.
 *
 * If one is found stopped AGAIN after being replaced, a new connection does not help
 * on this device, so the app reloads as soon as nothing is under way - the same wait
 * an update uses. A reload is the one thing known to fix it.
 */
let audioNeedsReload = false;
let recoveringAudio = false;
function noteAudioReplaced(why, { replaced, again }) {
    if (!replaced.length) return;
    storage.logError('audio-restart',
        `${why}: audio had stopped; replaced ${replaced.join(', ')}` +
        (again ? ' (stopped again after being replaced: reloading when nothing is under way)' : ''),
        null, { quiet: true });
    if (again) { audioNeedsReload = true; reloadForUpdateIfIdle(); }
}
async function recoverStoppedAudio(why) {
    if (recoveringAudio) return [];
    recoveringAudio = true;
    try {
        const result = await audioClock.replaceStopped();
        noteAudioReplaced(why, result);
        return result.replaced;
    } catch { return []; /* a recovery attempt must never break anything */ } finally {
        recoveringAudio = false;
    }
}
// The monitor's pass: idle connections only, a paused one nudged rather than replaced.
// On an iPhone it only notes a stopped one, for the next tap to replace (monitorOnce).
async function monitorAudio() {
    if (recoveringAudio) return;
    recoveringAudio = true;
    try {
        noteAudioReplaced('audio check', await audioClock.monitorOnce({ replace: !platform.isIPhone() }));
    } catch { /* a check must never break anything */ } finally {
        recoveringAudio = false;
    }
}

function toggleListening() {
    chime.unlock();   // a genuine tap — see handleStart
    wakeListeningAudio();   // and wakes the listening audio (audio-session.js)
    // Practice Mode: "Start Listening" does NOT open the mic — it cues the AI
    // partner to speak, reinforcing the same step (and honoring the same
    // manualListenArmed / auto-resume gate) as a real conversation.
    if (practiceMode) return togglePracticeCue();
    // WHICH BRANCH a tap takes is the whole question when the button misbehaves: the
    // symptom "tapping it does nothing" was really "it took the start branch because
    // the app thought it had stopped".
    metrics.event(metrics.EV.LISTEN, { auto: false, status: isListening ? 'stop' : 'start' });
    // A tap while the microphone is waiting to close (below) changes the user's mind:
    // it stays open and the button comes back on.
    if (micClosePending) {
        micClosePending = null;
        manualListenArmed = true;
        ui.setListenButtonState(true);
        return;
    }
    if (isListening) {
        // Manual stop: disarm auto-resume until the user starts again.
        manualListenArmed = false;
        // TURNING LISTEN OFF ENDS THE HOLDING PHRASES (Ken, December 7 2026: "Yes, stop
        // them"). A tester's two reports each had a holding phrase play about 10 seconds
        // after he turned Listen off: the app should not keep talking for someone who has
        // stopped listening. A phrase already playing still finishes (stop() leaves it),
        // and the epoch keeps an AI answer still on its way from starting the ladder again.
        // Listen on and a later pause start them again, with the turn's count kept.
        abortPlaceholders();
        // A HOLDING PHRASE ALWAYS FINISHES (Ken, October 9 2026). On an iPad, closing
        // the microphone changes the device's sound setup and cut off whatever was
        // playing, so the phrase stopped mid-word. The button goes off at once and
        // nothing more is heard (micClosePending gates the hearing callbacks), but the
        // microphone itself closes when the phrase ends. Capped, so a phrase that never
        // reports its end cannot hold the microphone open.
        // ⚠ NOT WHEN THE MICROPHONE IS ALREADY CLOSED FOR THE PHRASE (iPad, paid hearing;
        // problem 4b of the November 13 2026 findings). Then stopping changes no sound
        // setup and cuts nothing off, and waiting meant the phrase's end reopened the
        // microphone first - the iPad asked for it again after the user had said stop.
        if (placeholders.isPlaying() && !stt.isClosedForSpeech()) {
            const pending = {};
            micClosePending = pending;
            ui.setListenButtonState(false);
            const started = Date.now();
            const waitThenClose = () => {
                if (micClosePending !== pending) return;   // the user turned it back on
                if (placeholders.isPlaying() && Date.now() - started < 8000) { setTimeout(waitThenClose, 100); return; }
                micClosePending = null;
                stt.stopListening();
            };
            setTimeout(waitThenClose, 100);
            return;
        }
        stt.stopListening();
    } else {
        // A switch user is warned before the device's own microphone question, which
        // the switch scan cannot reach (see micQuestionAhead). Once per session: if the
        // helper was not there, Listen goes straight to the question next time.
        if (micQuestionAhead()) {
            micQuestionWarned = true;
            confirmNeutral({
                title: 'The microphone question',
                body: 'This device is about to ask whether Conversant may use the microphone. '
                    + 'Your switches cannot answer that question. Ask a helper to tap Allow when it appears.',
                confirmLabel: 'Start listening',
                cancelLabel: 'Not now',
            }).then((go) => { if (go && !isListening) toggleListening(); });
            return;
        }
        // Never open the microphone while a recording is still audible (CR-064).
        if (audioPlayer) { preemptSound().then(() => { if (!isListening) toggleListening(); }); return; }
        // Manual start: arm auto-resume for the rest of this session.
        manualListenArmed = true;
        // A stop/start in the MIDDLE of a partner turn is a PAUSE, not a turn
        // boundary (Ken, August 5 2026) — the Listen button controls the microphone,
        // and the partner still holds the floor. Resuming keeps what they have said
        // so far; only a genuinely new turn starts fresh. Uncommitted speech is the
        // test for "mid-turn": every floor change (response picked, pardon, end of
        // conversation) clears the buffer, so an empty one means the last turn is
        // closed and the two paths would be identical anyway.
        if (heardPartnerText()) resumePartnerCapture();
        else startFreshListening();
    }
}

// Reopen the mic on a partner turn that is still running — the counterpart to
// startFreshListening for a stop/start that is a pause (Ken, August 5 2026).
//
// It deliberately does almost NOTHING beyond reopening the microphone. The offered
// choices, the turn steering, currentPartnerText, the promoted-history index and the
// storage-side pending transcript entry all belong to the turn that is still in
// progress, and clearing any of them is what made a mid-turn stop/start lose the
// partner's words. The next silence checkpoint overwrites the pending entry with the
// combined text, which is exactly what an uninterrupted pause already does.
function resumePartnerCapture() {
    stt.resumeListening({ delayMs: toneBeforeMic() });
}

// On an iPhone or iPad using its own listening, the tone is played BEFORE the microphone
// opens, and the microphone waits for it (see chime.playBeforeListening): played
// afterwards, the device held the tone back and let it out over the user's next reply.
// With a paid hearing service it is not: the microphone opens at once and the tone plays
// on the listening audio when the Listen button lights, so it means "listening now"
// rather than "about to start getting ready" (Ken, November 23 2026; see
// chime.playsBeforeMicrophone). Everywhere else this returns 0 and the tone plays when
// listening begins, exactly as before.
function toneBeforeMic() {
    const tonesFirst = chime.playsBeforeMicrophone({
        ios: platform.isIOS(),
        paidHearing: stt.currentSource() !== 'browser',
    });
    return tonesFirst ? chime.playBeforeListening() : 0;
}

// Begin a new partner-capture session with a cleared transcript and options.
function startFreshListening(opts = {}) {
    // A new partner turn. Anything still on offer was never taken — which is the
    // measure the saved conversations can never show — and the checkpoint count for
    // the turn just ended is closed off.
    metrics.paletteAbandoned('new turn');
    metrics.turnBoundary();
    placeholders.endTurn();   // and the holding phrases count afresh ("Maximum per turn")
    noteConversationStarted();
    currentPartnerText = '';
    lastIngestedPartnerText = '';
    currentPartnerUncertain = null;
    // Last turn's choices are gone, unless the user only asked about them and still owes
    // the answer (Ken, December 2 2026) - then the buttons stay while the partner explains.
    showOwedChoices();
    clearTurnSteering();
    dropHeldForComposer();
    // At a talk: the next question, so the last one's answers go - unless this is
    // listening for the explanation of a word the user asked about, where the answers
    // stay up until the new ones replace them.
    if (!opts.keepCards) { talkQuestion = ''; talkClarify = null; dropPausedAnswer(); }
    talkUnclear = [];
    pendingPartnerHistoryIdx = -1;   // fresh partner turn — not yet promoted to history
    filedPartnerText = '';
    generationToken++;
    ui.setLiveTranscript('');
    ui.setTranscriptState('idle');
    if (!opts.keepCards) clearPalette();
    // Create the transcript file as soon as we enter Listen mode, so it exists and
    // mirrors the conversation pane from the very start (Ken). Idempotent — a no-op
    // if this conversation's log already exists. Fire-and-forget (needs a granted
    // data folder; a no-op without one).
    storage.startConversationLog();
    stt.startListening({ delayMs: toneBeforeMic() });
}


// Is this the AI refusing because too many requests arrived at once? Matched on the
// status number in the message, which is how llm.js reports it ("API error 429: ...").
// 529 is Anthropic's overloaded, which is the same situation from the other side.
function isRateLimit(err) {
    const m = (err && err.message) || '';
    return /\b(429|529)\b/.test(m);
}

// Which kind of failure a generation error is, for the counts (Ken, October 9 2026).
// A REFUSAL is the AI declining to write - nothing broke - and it is the one failure
// that can stop a user saying something real, so it is counted on its own rather
// than lost among dropped connections. The screen is unchanged: only the record knows.
function isRefusal(err) {
    return !!err && (err.stopReason === 'refusal' || /stop: refusal\b/.test(err.message || ''));
}
function failureEvent(err) {
    if (isRefusal(err)) return metrics.EV.AI_REFUSED;
    return isRateLimit(err) ? metrics.EV.RATE_LIMITED : metrics.EV.GENERATION_FAILED;
}

// The talk settings of the place the user has tapped, or null when that is not a talk
// that is switched on. Read fresh each time, so switching the talk on or off in My
// Places takes effect at the next question.
// A topic takes questions only while "Taking questions" is on (Ken, December 20 2026,
// replacing the per-topic brief/in-depth setting of November 26). Otherwise, in either
// other role, the topic lends its documents to the ordinary response options (below).
function activeTalk() {
    const t = activeTopic && activeTopic.topicId ? topics.getTopic(activeTopic.topicId) : null;
    return t && takingQuestions ? { sources: t.sources, note: t.note, name: t.name } : null;
}

function activeBriefTopic() {
    const t = activeTopic && activeTopic.topicId ? topics.getTopic(activeTopic.topicId) : null;
    return t && !takingQuestions ? t : null;
}

// Give the AI a brief topic's documents as background facts, or none. Read again only
// when the topic, its documents or a document's version changed, so most requests cost
// one small read of the documents list. Called before every request for options.
let topicDocsKey = '';
async function syncTopicDocs() {
    const t = activeBriefTopic();
    if (!t || !t.sources.length) {
        if (topicDocsKey) { llm.setTopicDocs([]); topicDocsKey = ''; }
        return;
    }
    let index = [];
    try { index = await sourceMaterial.listSources(); } catch { /* no folder: none */ }
    const used = t.sources.map((id) => index.find((d) => d.id === id)).filter(Boolean);
    const key = t.id + '|' + used.map((d) => `${d.id}@${d.updated || ''}`).join(',');
    if (key === topicDocsKey) return;
    let docs = [];
    try { docs = await sourceMaterial.readSources(used.map((d) => d.id)); } catch { docs = []; }
    llm.setTopicDocs(docs);
    topicDocsKey = key;
}

// The question to answer. After the user asked what a word meant, what the person says
// next is the explanation, not a new question, so it is answered together with the
// question it explains.
function talkQuestionFor(heard) {
    if (!talkClarify) return heard;
    return `${talkClarify.question}

(Asked what they meant by "${talkClarify.word}", they said: "${heard}")`;
}

// The "What do you mean by...?" buttons for the question on screen. Never in Settings,
// where the panel is being edited, and never when the place is not a talk.
function clarifyButtons() {
    if (expressPanelInSettings || !activeTalk() || !talkUnclear.length) return [];
    return talkUnclear.map((word, i) => ({
        type: 'phrase', id: `clarify-${i}`, clarify: true, word,
        text: `What do you mean by "${word}"?`,
    }));
}

// A "What do you mean by...?" button: say it, record it, and listen for the answer
// while the answers stay up.
async function handleClarify(item) {
    noteUserAction('clarify');
    abortPlaceholders();
    generationToken++;
    const question = talkQuestion || heardPartnerText();
    ui.setStatus('Speaking...');
    if (!(await speakUserStatement(item.text))) return;
    logSpokenUserTurn(item.text);   // the question first, then what the user asked
    finalizePendingPartnerTurn();
    talkClarify = { question, word: item.word };
    talkUnclear = [];
    renderExpressPanel();
    manualListenArmed = true;
    startFreshListening({ keepCards: true });
    ui.setStatus('Listening for what they meant...');
}

// Who the audience is, for pitching the answers: the person's name and "anything worth
// knowing", then their "how I talk with them" settings.
function talkAudienceText(personId) {
    if (!personId) return '';
    const p = relationships.listPeople().find((x) => x.id === personId);
    if (!p) return '';
    const who = [p.nickname || p.name, p.about].filter(Boolean).join(': ');
    return [who, relationships.buildPartnerBlock(personId)].filter(Boolean).join('\n');
}

/*
 * QUESTION SESSIONS: four answers to an audience question, from the talk's documents
 * (Ken, November 2026). Called by generateOptions (each pause in the question), New 4,
 * Reframe and a change of place. Returns false, having done nothing, when the talk has
 * no readable documents, so the caller falls back to ordinary suggestions rather than
 * four answers that can only say "I don't know".
 *
 * opts: { token, reason, ingest, avoid, steer, placeholderEpoch }
 *   ingest  true for a new or growing question: the engine records it as the partner's
 *           turn. False for New 4 and Reframe, which only replace the cards.
 */
/*
 * THE CHECK AFTER WRITING (Ken, November 9 2026: "word check, then rewrite"). Each
 * answer is checked against a list of known slips (question-session.answerSlips); one
 * that has any is rewritten by the AI in the background. The original stays on screen
 * meanwhile, so the user never waits, and the rewrite replaces it only if it is better
 * and the user has not already tapped that answer.
 */
let slipWords;   // the British word lists, loaded once; null when they could not be
async function loadSlipWords() {
    if (slipWords !== undefined) return slipWords;
    try { slipWords = await (await fetch('./data/slip-words.json')).json(); }
    catch { slipWords = null; }
    return slipWords;
}

async function checkTalkAnswers(palette) {
    const british = await loadSlipWords();
    (palette || []).forEach((card) => {
        const slips = qs.answerSlips(card.text, british);
        if (!slips.length) return;
        storage.logEvent('answer flagged', { slips: slips.map((x) => x.kind) });
        llm.rewriteAnswer({ text: card.text, slips }).then((fixed) => {
            if (!fixed || fixed === card.text) return;
            if (qs.answerSlips(fixed, british).length >= slips.length) return;   // no better
            const at = lastPalette.indexOf(card);
            if (at < 0) return;                                        // replaced since (New 4, next question)
            if (answerPlay && answerPlay.index === at) return;         // tapped: leave it alone
            if (talkSaid.some((x) => x.a && card.text.startsWith(x.a.slice(0, 40)))) return;   // already said
            const swapped = { ...card, text: fixed };
            lastPalette = lastPalette.map((m, k) => (k === at ? swapped : m));
            storage.logEvent('answer rewritten', { slips: slips.map((x) => x.kind) });
            if (composerOpen) {
                if (heldForComposer && heldForComposer.palette) {
                    heldForComposer.palette = heldForComposer.palette.map((m) => (m === card ? swapped : m));
                }
                return;
            }
            showPalette(lastPalette);
            markAnswerCard();
        }).catch((err) => storage.logError('rewriteAnswer', err.message));
    });
}

async function generateTalkAnswers(question, opts = {}) {
    const talk = activeTalk();
    if (!talk || !talk.sources.length || !question) return false;
    let material = [];
    try { material = await sourceMaterial.readSources(talk.sources); } catch { /* treated as none */ }
    if (!material.length) return false;

    const token = opts.token || ++generationToken;
    if (token !== generationToken) return true;   // superseded while reading the documents
    ui.setPaletteBusy(true);
    ui.setStatus('Writing answers...');
    ui.setTranscriptState('generating');
    const startedAt = Date.now();
    try {
        const result = await llm.generateAnswers({
            question, material,
            speakerNote: talk.note,
            audience: talkAudienceText(activePartner && activePartner.personId),
            alreadySaid: talkSaid,
            avoid: opts.avoid || [],
            steer: opts.steer || '',
        });
        if (token !== generationToken) {
            metrics.event(metrics.EV.GENERATION_SUPERSEDED, { ms: Date.now() - startedAt });
            return true;
        }
        metrics.event(metrics.EV.GENERATION, { ms: Date.now() - startedAt });
        const responses = qs.answersToResponses(result.answers);
        // A question needs no classifying: it is the partner's turn and the user owes an
        // answer. Ingesting it keeps the engine's record of whose turn it is right.
        const snap = opts.ingest
            ? engine.ingestClassification({
                classification: { partner_action: 'QUESTION', turn_status: 'COMPLETE', is_repair_initiator: false },
                responses }, question)
            : engine.refreshPalette(responses);
        if (opts.ingest) lastIngestedPartnerText = question;
        ui.showEngineState(snap);
        lastPalette = snap.palette;
        talkQuestion = question;
        talkUnclear = result.unclearWords || [];
        renderExpressPanel();   // the "What do you mean by...?" buttons, if any
        currentStatic = { kind: null, full: [] };   // New 4 asks again, it does not page
        setOfferedChoices([]);
        setOfferedRange(null);
        if (composerOpen) {
            // Held while "In my own words" is open, exactly as ordinary suggestions are.
            heldForComposer = { palette: snap.palette, at: Date.now() };
            metrics.event(metrics.EV.PALETTE_HELD, { kind: 'ai' });
        } else {
            showPalette(snap.palette);
        }
        ui.setTranscriptState('ready');
        ui.setStatus('Pick an answer');
        checkTalkAnswers(snap.palette);   // the word check, and a rewrite of any it flags
        // The holding phrases were armed by the pause, as in everyday conversation;
        // this confirms or cancels them the same way generateOptions does.
        if (opts.placeholderEpoch !== undefined) {
            if (opts.placeholderEpoch === placeholderEpoch) placeholders.start();
        }
    } catch (err) {
        if (token !== generationToken) return true;
        metrics.event(failureEvent(err), { ms: Date.now() - startedAt });
        storage.logError('generateAnswers', err.message, {
            partner: (question || '').slice(0, 200),
            ...(err.reply ? { reply: String(err.reply).slice(0, 400) } : {}),
        });
        updatePartnerLive(question);
        ui.setTranscriptState('uncleaned');
        notePaletteReplacedByError();
        ui.showResponseError('AI is unavailable — reply using the Express Panel or “In my own words.” The question is shown above.',
            () => generateTalkAnswers(question, { ...opts, token: undefined }));
        ui.setStatus(`Error: ${err.message}`);
    }
    return true;
}

async function generateOptions(partnerText) {
    const token = ++generationToken;
    ui.setPaletteBusy(true);   // the cards showing may be replaced — say so (Ken)
    const pEpoch = placeholderEpoch;   // if a speaking button fires mid-generation, don't restart placeholders
    await syncTopicDocs();   // a brief topic's documents, current as of this request

    // FAST PATH — winding down + a plain farewell reply: re-offer the goodbyes
    // NOW, skipping the AI round-trip, so the user can speak another closing
    // without waiting (Ken, July 2026 — saving time matters more than saving
    // tokens here). We feed the engine a synthetic CLOSING classification (the
    // same object shape the AI path produces), so all sequence-stack/floor
    // bookkeeping is identical; the AI would have classified this CLOSING and we'd
    // have shown the static closers anyway. Scoped to the pre-closing phase, and
    // precision-biased, so a non-match just falls through to the normal path
    // below. See conversation-logic.looksLikeClosing for the field-feedback note.
    const preSnap = engine.getSnapshot();
    const windingDown = preSnap.mode === engine.MODE.PRE_CLOSING_CLOSING
        || preSnap.phase === 'PRE_CLOSING' || preSnap.phase === 'CLOSING';
    if (windingDown && convLogic.looksLikeClosing(partnerText)) {
        placeholders.stop(); // a farewell doesn't need a "let me think" filler
        updatePartnerLive(partnerText);
        const snap = engine.ingestClassification(
            { classification: { partner_action: 'CLOSING', turn_status: 'COMPLETE', is_repair_initiator: false }, responses: [] },
            partnerText,
        );
        lastIngestedPartnerText = partnerText;
        ui.showEngineState(snap);
        lastPalette = snap.palette;
        // A goodbye ends any choice they offered earlier in the turn: drop the choice
        // buttons and the steering, as the AI path does for a closing (CR-126).
        clearTurnSteering();
        setOfferedChoices([]);
        setOfferedRange(null);
        // The PARTNER started closing, so offer the decline alongside the goodbyes.
        // Held, not drawn, while "In my own words" is open (CR-020).
        if (composerOpen) holdClosingsForComposer(snap.palette);
        else renderStaticPalette('closing', snap.palette,
            'Say goodbye — or hold them a moment', { pin: declineClosingCard() });
        ui.setTranscriptState('ready');
        return;
    }

    // ⚠ NO KEY IS A WAY OF USING THE APP, NOT A FAILURE (CR-184). Without one there are
    // no suggestions to ask for, so nothing is asked and nothing is logged: the words
    // still show, and the Express Panel and "In my own words" still answer. Asking
    // anyway logged an error at every pause and left the red error wash on for good.
    if (!(storage.loadApiKey() || '').trim()) {
        ui.setPaletteBusy(false);
        ui.setTranscriptState('idle');
        ui.setStatus('No AI key - reply with the Express Panel or In my own words');
        return;
    }

    // At a talk, the question gets four answers from the talk's documents instead.
    if (activeTalk()) {
        clearTurnSteering();
        if (await generateTalkAnswers(talkQuestionFor(partnerText), { token, ingest: true, reason: 'reprompt',
            placeholderEpoch: pEpoch })) return;
        if (token !== generationToken) return;
    }

    ui.setStatus('Generating response options...');
    ui.setTranscriptState('generating');
    // ⚠ THE CARDS ARE NOT CLEARED HERE, AND MUST NEVER BE (Ken, August 21 2026):
    // "In no case should the response options be cleared until something is spoken
    // or the set there is replaced -- but in all cases, not until they are replaced
    // with a new set." A reprompt replaces them when the new set is READY; it does
    // not empty the region and leave the user with nothing in the meantime.
    //
    // This used to clear unconditionally, and it cost more than the gap. Clearing
    // also strips `palette-refreshing`, so it switched OFF the provisional look that
    // setPaletteBusy(true) had turned on thirty lines earlier -- the cards dimming
    // slightly and the stripe sweeping, which exist precisely to say "a reprompt is
    // running". The feature therefore worked when the user pressed New N themselves
    // (that path never clears) and was dead on every reprompt the app started by
    // itself, which is the case it was built for.
    //
    // What the user could do while it ran was already right and is unchanged: tap a
    // card or an Express phrase and it speaks, abandoning the reprompt; open "In my
    // own words" and the reprompt is abandoned too (openComposer bumps the token).
    //
    // The partner has said more, so this is a fresh offer: any steering of the
    // shorter turn is dropped rather than silently shaping the new palette.
    clearTurnSteering();

    // Generate from prior committed turns plus what the partner has said so far in
    // this one. All of it is the recognizer's own wording; nothing rewrites it.
    const history = requestHistory(partnerText);

    // Inject the current worldview profile so the assistant speaks AS the user.
    // Rebuilt each turn so questionnaire edits take effect immediately.
    llm.setWorldviewBlock(worldview.buildBlock());
    llm.setExtraNames(worldview.extraNames());
    llm.setRelationshipsBlock(relationships.buildBlock());
    // Omit the place they are standing in — buildHereBlock already carries it, with
    // the framing that fits being present rather than the "places I go" framing.
    llm.setPlacesBlock(places.buildBlock(activePlace && activePlace.placeId));
    llm.setSituationBlock(buildSituationBlock());
    llm.setVoiceBlock(voiceBlockText());

    const startedAt = Date.now();
    try {
        const requestContext = engine.buildRequestContext();
        const result = await llm.generateResponses(history, requestContext, { reason: 'reprompt', perCategory: storage.loadResponsesPerCategory() });
        if (token !== generationToken) {
            // Superseded by a later pause. Since July 10 2026 every pause regenerates
            // for the same partner turn and the newest wins, so this work was BILLED
            // AND DISCARDED — which is the entire cost of a short silence setting, and
            // the only number that says whether shortening it was a good trade.
            metrics.event(metrics.EV.GENERATION_SUPERSEDED, { ms: Date.now() - startedAt });
            return;
        }
        metrics.event(metrics.EV.GENERATION, { ms: Date.now() - startedAt });

        // Engine ingests the classification and updates mode / stack / palette.
        const snap = engine.ingestClassification(result, partnerText);
        lastIngestedPartnerText = partnerText;
        ui.showEngineState(snap);
        lastPalette = snap.palette;

        // Every checkpoint shows a palette now — we no longer suppress on a
        // turn_status guess (Ken, July 10 2026). generationOutcome still flags the one
        // real anomaly: the model returned an EMPTY palette when it owed responses
        // (logs → transcript red-wash + errors.log). Pure logic, unit-tested in
        // conversation-logic.js.
        const outcome = convLogic.generationOutcome(snap);
        if (outcome.anomaly) {
            storage.logError(outcome.anomaly.context, outcome.anomaly.message, { partner: (partnerText || '').slice(0, 200) });
        }

        // The partner themselves closed → offer the goodbyes as a pageable static
        // palette (New N dips further); otherwise the normal response cards.
        if (snap.mode === engine.MODE.PRE_CLOSING_CLOSING && composerOpen) {
            // ⚠ Goodbyes are held like any other set while the box is open, or they
            // were drawn under it and an OLDER held set then replaced them on Cancel
            // (CR-020).
            holdClosingsForComposer(snap.palette);
        } else if (snap.mode === engine.MODE.PRE_CLOSING_CLOSING) {
            // Partner-initiated close — pin the decline so they can be held a moment.
            renderStaticPalette('closing', snap.palette,
                'Say goodbye — or hold them a moment', { pin: declineClosingCard() });
        } else if (composerOpen) {
            // ⚠ THE USER IS IN "In my own words", so these cards must not be rendered
            // under the composer — but they must not be thrown away either (Ken,
            // August 21 2026): "the reprompt results should be preserved and displayed
            // when the user selects in my own words and cancels from the compose
            // window. They should be discarded if the user speaks something from
            // within the compose window."
            //
            // Until now this could not arise, because opening the composer abandoned
            // the request outright. That solved the two real problems — a new set
            // landing under the box, and a placeholder speaking mid-sentence — by
            // throwing away work that was already paid for and, on a cancel, leaving
            // the user staring at cards older than what the partner had said.
            //
            // The engine has ALREADY ingested this classification above, so the
            // conversation state is current either way; only the rendering waits.
            currentStatic = { kind: null, full: [] };
            heldForComposer = { palette: snap.palette, at: Date.now() };
            metrics.event(metrics.EV.PALETTE_HELD, { kind: 'ai' });
        } else if (switchAccess.holdOptions(() => {
            currentStatic = { kind: null, full: [] };
            showPalette(snap.palette);
        })) {
            // A switch user is choosing among the options on screen: the newer set waits
            // until the highlight leaves them, so the cards do not change under a press
            // (Switch Access Proposal section 3.4). The engine is already current.
            metrics.event(metrics.EV.PALETTE_HELD, { kind: 'switch' });
        } else {
            currentStatic = { kind: null, full: [] };  // AI responses — New N regenerates, not pages
            showPalette(snap.palette);
        }
        ui.setTranscriptState('ready');
        // A closed set on the table → offer the alternatives as Express Panel chips
        // too, so the user can escalate from a one-tap answer to the full four-way
        // treatment of one of them. Deferred with the cards when the composer is open,
        // so the panel and the palette never describe different versions of the turn.
        // What they just offered, or else the choices of an earlier question the user
        // still owes an answer to (the partner asked something else first).
        let offered = (snap.lastClassification && snap.lastClassification.offered_options) || [];
        let range = (snap.lastClassification && snap.lastClassification.offered_range) || null;
        if (!offered.length && !range) { offered = engine.openChoices(); range = engine.openRange(); }
        if (heldForComposer) { heldForComposer.offered = offered; heldForComposer.range = range; }
        else { setOfferedChoices(offered); setOfferedRange(range); }
        // Leave the closing branch's own message alone — it set a more specific one
        // above and this line used to overwrite it.
        if (snap.mode === engine.MODE.REPAIR_OF_SELF) {
            ui.setStatus('Partner didn\'t catch that — choose how to repeat');
        } else if (snap.mode !== engine.MODE.PRE_CLOSING_CLOSING) {
            ui.setStatus(offered.length
                ? 'Pick one of their options, or say something else'
                : 'Select a response');
        }
        // The placeholder ladder is already running — arm() started it at the
        // silence checkpoint and the first one may already have spoken (Ken,
        // August 7 2026: placeholders are gated by partner silence, not by this
        // round-trip). So this is now a CONFIRM-or-CANCEL, not a start:
        //   - stop() if a speaking button (Say again / Hold on / Wind down) fired
        //     while this generation was in flight — the user has acted, so no
        //     further placeholder may speak over or right after their statement;
        //   - stop() on a repair-initiator, the one turn that warrants none
        //     (shouldPlayPlaceholder); an acknowledgment may already have slipped
        //     out on a slow round-trip, which is the accepted cost;
        //   - otherwise start(), which just consumes the armed flag and lets the
        //     ladder continue to its later rungs.
        // Either way the response options above still show.
        if (pEpoch === placeholderEpoch && convLogic.shouldPlayPlaceholder(snap)) {
            placeholders.start();
        } else if (pEpoch === placeholderEpoch) {
            // When the epoch moved, abortPlaceholders already stopped the ladder - and
            // the user's own statement may be playing right now (CR-046).
            placeholders.stop();
        }
        // Repair-of-self ("What?"): pre-generate the rephrase + expand wordings in ONE
        // call so those cards show real, speakable text (re-speak is already in hand).
        if (snap.mode === engine.MODE.REPAIR_OF_SELF) prefetchRepairOptions(token);

        // Which of the partner's words the model would not swear to. Recorded, not
        // acted on: it does not change the responses (the model answers the turn as it
        // best understands it either way) and nothing is shown to the user yet. Its
        // job for now is to say how well the microphone is doing -- see the note in
        // usage-summary on what this measure can and cannot see.
        currentPartnerUncertain = Array.isArray(result.heardUncertain) ? result.heardUncertain : null;

        // Record facts the model lacked — drives the questionnaire's "suggested
        // next." Open gaps only; recordGaps drops answered/declined keys.
        // ⚠ The partner's words go with a gap ONLY when this conversation is being
        // saved. In a "Don't save" conversation the gap is still noted (it carries no
        // content), but what the other person said is not written into About Me, which
        // lives in the data folder and in every backup (CR-011).
        const gapContext = storage.isConversationSaving() ? partnerText : '';
        if (result.missingFacts && result.missingFacts.length) {
            worldview.recordGaps(result.missingFacts, gapContext).catch(() => { /* non-fatal */ });
        }
        // And the ones About Me has no question for at all, which become questions of
        // their own — the only way a fact outside our fixed set can ever be recorded.
        // Reaches here from a PRACTICE conversation too (it runs this same path), so a
        // rehearsal for an appointment finds out what the app does not know in time to
        // fix it. See worldview.recordExtraGaps.
        if (result.missingOther && result.missingOther.length) {
            worldview.recordExtraGaps(result.missingOther, gapContext).catch(() => { /* non-fatal */ });
        }
    } catch (err) {
        if (token !== generationToken) return;
        // A rate-limit refusal is separated from every other failure because it is not
        // a product fault at all: it is several testers sharing one key, and the fix is
        // separate keys rather than anything in the app. Counted apart so a run of them
        // cannot be read as the app breaking.
        metrics.event(failureEvent(err), { ms: Date.now() - startedAt });
        // The AI's own reply is kept when it could not be read - it is the only way to
        // tell afterwards what went wrong. Private detail, like the partner's words:
        // stripped for a private conversation and never sent in a weekly report.
        storage.logError('generateOptions', err.message, {
            partner: (partnerText || '').slice(0, 200),
            ...(err.reply ? { reply: String(err.reply).slice(0, 400) } : {}),
        });
        // ⚠ THE HOLDING PHRASES ARE NOT STOPPED HERE. They are armed by the partner's
        // silence precisely so they still speak when the AI fails or there is no key -
        // that is when the user is slowest to answer. Stopping them on every failure
        // meant no holding phrase ever played without a key (CR-062). Every user action
        // and the partner resuming still stop them.
        // The AI is unreachable, so it can neither suggest responses NOR tidy the
        // transcript. Keep the partner's raw words visible, marked blue/italic
        // (state 'uncleaned' on the LIVE turn), so the user can read them and reply
        // with the Express Panel / "In my own words" — those commit + save on top of
        // this (the red wash from logError flags the hiccup). Nothing is committed
        // here: when the user replies the partner turn is committed like any other, so
        // the words aren't duplicated and none are lost if the partner keeps talking.
        // Try again retries the same turn.
        updatePartnerLive(partnerText);
        ui.setTranscriptState('uncleaned');
        notePaletteReplacedByError();
        ui.showResponseError('AI is unavailable — reply using the Express Panel or “In my own words.” The partner\'s words are shown above.', () => generateOptions(partnerText));
        ui.setStatus(`Error: ${err.message}`);
    }
}

// A response from the palette was selected. Repair-of-self operations act on the
// user's own last utterance; everything else is a normal SPP / opener / closer.
/*
 * A TALK ANSWER IS SPOKEN ONE SENTENCE AT A TIME, AND A TAP PAUSES IT (Ken, November 9
 * 2026). First tap speaks it; a tap while it is speaking pauses it at once (always one
 * tap, like stopping a sound); a tap on the paused card continues it from the START of
 * the sentence it was in, so the user can correct or clarify something in between and
 * then carry on. Picking another answer, or Listen for the next question, drops it.
 *
 * WHY SENTENCE BY SENTENCE: it is the only way to know, on every voice, which sentence
 * was playing when the tap came. The device voice cannot hold a paused sentence while
 * something else is said, so continuing means saying it again, and the start of the
 * interrupted sentence is also where a listener follows best. The cost is a short beat
 * between sentences on a paid voice while each is fetched.
 *
 * Each run is recorded as its own turn, with `paused` set when it was cut off, so the
 * saved conversation shows what was actually said, in order.
 */
let answerPlay = null;   // { index, text, sentences, next, state: 'speaking'|'paused', run, raw, first }

function markAnswerCard() {
    document.querySelectorAll('#responseOptions .response-card-speaking, #responseOptions .response-card-paused')
        .forEach((c) => c.classList.remove('response-card-speaking', 'response-card-paused'));
    if (!answerPlay || !lastPalette[answerPlay.index] || lastPalette[answerPlay.index].text !== answerPlay.text) return;
    const card = document.querySelector(`#responseOptions .response-card[data-index="${answerPlay.index}"]`);
    if (card) card.classList.add(answerPlay.state === 'paused' ? 'response-card-paused' : 'response-card-speaking');
}

function dropPausedAnswer() {
    answerPlay = null;
    markAnswerCard();
}

function pauseAnswer() {
    if (!answerPlay || answerPlay.state !== 'speaking') return;
    answerPlay.state = 'paused';
    noteUserAction('pause answer');
    tts.cancel();
    markAnswerCard();
    ui.setStatus('Paused. Tap the answer again to carry on, or say something first.');
}

async function handleAnswerCard(response, index) {
    // A tap on the answer that is playing pauses it; on the paused one, continues it.
    if (answerPlay && answerPlay.index === index && answerPlay.text === response.text) {
        if (answerPlay.state === 'speaking') { pauseAnswer(); return; }
        if (answerPlay.state === 'paused') { await playAnswer(); return; }
    }
    // A different answer, or the same one finished: start it from the beginning.
    if (answerPlay && answerPlay.state === 'speaking') tts.cancel();
    answerPlay = null;
    await preemptSound();
    const shownAtTap = (shownCards.cards || []).slice();
    const decideMs = noteUserAction('card', index);
    metrics.paletteTaken({ slot: response.slot || null, index, decideMs });
    placeholders.stop();
    generationToken++;
    ui.setPaletteBusy(false);
    overlayClearLatch();
    const raw = heardPartnerText();
    if (!practiceMode) { stt.stopListening(); stt.resetTranscript(); }
    currentPartnerText = '';
    engine.selectResponse(response);
    ui.showEngineState(engine.getSnapshot());
    answerPlay = { index, text: response.text, sentences: qs.splitSentences(response.text), next: 0,
        state: 'speaking', run: 0, raw, first: true, decideMs, shownAtTap };
    await playAnswer();
}

async function playAnswer() {
    const play = answerPlay;
    if (!play) return;
    play.state = 'speaking';
    const run = ++play.run;
    const from = play.next;
    markAnswerCard();
    ui.setStatus('Speaking... tap the answer to pause');
    let cut = false;
    for (let i = from; i < play.sentences.length; i++) {
        play.next = i;
        const speaking = speakUserStatement(play.sentences[i]);
        const mine = statementSeq;   // speakUserStatement has just taken its number
        // The next sentence is fetched while this one plays, so a paid voice does not
        // leave a gap between them (see tts.prepare).
        if (i + 1 < play.sentences.length) tts.prepare(play.sentences[i + 1]);
        const ok = await speaking;
        // Something else said while this was playing (an Express phrase, Say again...)
        // cut it off: that is a pause too, so it can be continued afterwards.
        if (answerPlay === play && play.run === run && play.state === 'speaking' && statementSeq !== mine) {
            play.state = 'paused';
        }
        if (answerPlay !== play || play.run !== run || play.state !== 'speaking' || !ok) { cut = true; break; }
        play.next = i + 1;
    }
    // What this run said: whole sentences, plus the one cut off by a pause.
    const end = cut ? Math.min(play.next + 1, play.sentences.length) : play.sentences.length;
    const said = play.sentences.slice(from, end).join(' ');
    const stillOurs = answerPlay === play;
    const paused = stillOurs && play.state === 'paused';
    if (said) {
        await commitExchange(play.first ? play.raw : '', said, play.index,
            { decideMs: play.first ? play.decideMs : null, chosenFrom: play.shownAtTap, paused });
        play.first = false;
        talkSaid.push({ q: talkQuestion, a: said });
        if (talkSaid.length > 30) talkSaid.shift();
    }
    if (!stillOurs) return;   // another answer, Listen, or End took over
    if (paused) {
        // The answers stay up, with this one marked, until it is continued or dropped.
        markAnswerCard();
        return;
    }
    // Finished. The answers stay on screen so the user can pick another to go deeper
    // (Ken, November 8 2026); they are cleared when Listen is tapped for the next question.
    answerPlay = null;
    showPalette(lastPalette);
    ui.setTranscriptState('idle');
    ui.setStatus('Pick another answer to go deeper, or tap Listen for the next question');
}

async function handleResponseSelected(response, index) {
    wakeListeningAudio();   // inside the tap, before anything waits
    if (qs.isAnswerSlot(response.slot)) return handleAnswerCard(response, index);
    await preemptSound();   // a playing clip stops, and is recorded, first (CR-064)
    if (response.op) return handleRepairOfSelf(response, index);

    // Opening the conversation: after the user's opening statement is spoken, the
    // partner is expected to reply, so start recording automatically (Ken) —
    // regardless of the auto-resume setting, and arm the session so later
    // exchanges can auto-resume too. Captured before selectResponse clears the mode.
    const wasOpener = response.slot === 'OPENER';
    const wasWindDown = response.slot === 'WIND_DOWN';
    const wasClosing = response.slot === 'CLOSING';
    const wasDecline = response.slot === engine.SLOT.CLOSING_DECLINE;

    // ⚠ WHAT WAS ACTUALLY ON SCREEN, captured HERE rather than read from a global
    // later (Ken found this in his own transcript, September 10 2026: a wind-down and
    // a goodbye he had chosen were both logged with the options and the CATEGORY of an
    // earlier AI set - "See you later!" recorded as an INITIATIVE).
    //
    // The cause: `lastPalette` is only ever assigned from an AI generation, and a
    // static palette - openers, wind-downs, goodbyes, the repair options - never
    // touches it. So every selection from one of those recorded the stale AI set
    // beside it. **That corrupts the category-selection distribution, which is one of
    // the two headline beta measures**, by filing closings as INITIATIVE.
    //
    // `shownCards` is the record `showPalette` already keeps of what is on the panel,
    // for exactly this class of reason. Read at the tap, not at commit time, because
    // several paths between here and there replace or clear the panel.
    const shownAtTap = (shownCards.cards || []).slice();
    // Stop the deliberation clock before anything else happens in here — speaking
    // takes a second or more, so a reading time taken after it would be wrong by the
    // length of the sentence.
    // ⚠ AN OPENER OVER A LIVE CONVERSATION ENDS THAT CONVERSATION (CR-133). The opener
    // set was written into the OLD conversation's file, so there it is recorded as
    // "new conversation", and the set and the pick are written again into the new file
    // below, where the opener actually belongs.
    const opensNewConversation = response.slot === 'OPENER' && pendingNewConversation;
    const decideMs = noteUserAction(opensNewConversation ? 'new conversation' : 'card',
        opensNewConversation ? null : index);
    metrics.paletteTaken({ slot: response.slot || null, index, decideMs });

    placeholders.stop();

    // ⚠ A PROMISE DOES NOT HAND THE FLOOR BACK (Ken, September 7 2026). "Give me a
    // second and I'll type it" leaves the partner's question standing and the user
    // still owing the answer, so this branch runs BEFORE the mic is stopped and the
    // heard speech is consumed below. Everything it deliberately skips is a way of
    // saying the turn is over:
    //   - the partner's speech is NOT read out and cleared, so the answer the user
    //     is about to type still commits against the question that prompted it;
    //   - the recognizer keeps running and its buffer is left alone, because the
    //     partner will very likely say "sure, take your time";
    //   - commitExchange is NOT called -- there is no exchange yet;
    //   - the cards stay up. The user's next move is to open the composer, and Ken's
    //     call is that it stays a deliberate act rather than opening by itself.
    // It IS recorded, unlike the "Hold on" placeholder it otherwise resembles: a
    // promise is a commitment the partner heard, and the AI's next turn is written
    // against a history that has to contain it.
    if (response.defers) {
        generationToken++;
        ui.setPaletteBusy(false);
        const heardAtTap = heardPartnerText();
        ui.setStatus('Speaking...');
        if (!(await speakUserStatement(response.text))) return;
        fileTurnAtPromise(response.text, heardAtTap);   // append AFTER speaking (Ken)
        ui.showEngineState(engine.deferAnswer(response.text));
        // A real person's "sure, take your time" is caught by the microphone, which is
        // still on. In practice nobody speaks until cued, so Listen stayed lit with
        // nothing coming and took two taps (Ken's iPad report, December 24 2026). Cue
        // them as after any reply, or put Listen out so one tap does it.
        if (practiceMode) { practiceResumeOrIdle(); return; }
        ui.setStatus('Say it in your own words when you are ready');
        return;
    }
    // The user has decided, so their choice beats any refresh still in flight:
    // abandon it and drop the "cards may change" cue now rather than when the
    // palette is cleared several awaits later (Ken, August 20 2026).
    generationToken++; // invalidate any in-flight generation
    ui.setPaletteBusy(false);

    // ⚠ THE DEFERRED ENDING, AND IT MUST HAPPEN HERE — BEFORE `raw` IS READ BELOW.
    // Start conversation puts the openers up without ending anything (see
    // handleInitiate), so choosing one is the moment the old conversation actually
    // closes. terminateConversation() commits whatever the other person had half-said
    // to the OLD conversation and then clears the speech buffer, which is exactly the
    // right home for it. Doing this after `raw` was read would carry their words
    // forward into the NEW conversation instead, where nobody said them — a turn in
    // the wrong file, silent, and only visible weeks later in a review.
    // ⚠ CHOOSING ANY CARD COMMITS, so there is nothing left to go back to and the latch
    // must go out here rather than on the paths that happen to redraw the palette. It
    // was originally cleared only when an opener closed a live conversation, which left
    // the button lit after the ordinary case of opening a conversation from cold - the
    // palette is CLEARED at the end of that path rather than replaced, so the guard in
    // showPalette never saw it either. Two partial clears and no complete one.
    overlayClearLatch();

    if (wasOpener && pendingNewConversation) {
        pendingNewConversation = false;
        await terminateConversation();
        noteConversationStarted();
        if (opensNewConversation) {
            await storage.logOffer({ kind: 'opener', options: shownAtTap });
            await storage.finalizeOffer({ outcome: 'card', selectedIndex: index, shownMs: decideMs });
        }
        // terminateConversation() resets the engine, so put it back into the opening
        // state the card was drawn from before the selection below consumes it.
        ui.showEngineState(engine.initiate({ partnerName: fillInValues().name }));
    }

    // Capture the partner's speech BEFORE stopping the mic — if they were still
    // talking (resumed after the options appeared), grab what they'd said, not just
    // the last checkpoint's text.
    const raw = heardPartnerText();
    // In Practice Mode there is no mic — the partner line lives in currentPartnerText
    // (set when it was fed through the pipeline), and touching STT is unnecessary.
    if (!practiceMode) {
        stt.stopListening();
        // Discard the STT buffer now that the partner turn has been consumed.
        // stopListening() leaves accumulatedText intact, so without this a follow-up
        // selection whose mic never restarts (e.g. re-offered closings with
        // auto-resume off) would read the SAME partner speech back out of
        // heardPartnerText() and re-commit it — the last utterance appearing once per
        // closing pick (Ken, July 10 2026).
        stt.resetTranscript();
    }
    currentPartnerText = '';

    ui.setStatus('Speaking...');
    if (wasOpener) relockLayoutForConversation();
    if (!(await speakUserStatement(response.text))) return;

    // Append the exchange to the transcript AFTER it has been spoken (Ken). The
    // now-playing line is suppressed for user statements (speakUserStatement), so
    // the statement isn't shown as pre-text — it appears once it has been said.
    engine.selectResponse(response);
    ui.showEngineState(engine.getSnapshot());
    await commitExchange(raw, response.text, index, { decideMs, chosenFrom: shownAtTap });

    if (wasDecline) {
        // The user held the partner back, so the conversation is open again: leave
        // pre-closing, drop the goodbyes, and start listening for their reply (the
        // user has just claimed the floor to say something, and the partner will
        // typically wait). From here "In my own words" / Reframe generate the lead.
        ui.showEngineState(engine.reopenFromClosing());
        resetStaticPaging();
        clearPalette();
        if (practiceMode) {
            // No mic in practice: wait for the user to say their piece (composer /
            // Express), then Start Listening cues the partner's reply as usual.
            isListening = false;
            ui.setListenButtonState(false);
        } else {
            manualListenArmed = true;
            startFreshListening();   // the partner will likely wait — capture their reply
        }
        ui.setStatus('Go ahead — say what you wanted to say');
    } else if (wasOpener) {
        manualListenArmed = true;   // starting a conversation arms auto-resume
        // Practice Mode has NO mic: "capturing" there means cueing the AI partner, and
        // practiceResumeOrIdle already gates that on the user's own auto-resume setting
        // — which is the point of Practice Mode, since it rehearses their real rhythm.
        // Without this guard startFreshListening() opened a REAL microphone in a
        // practice session. The asymmetry with the live path, which captures whatever
        // auto-resume says, is deliberate: losing a real partner's words is
        // irreversible, while an uncued practice partner simply waits for a tap.
        // (Ken, August 7 2026.)
        if (practiceMode) practiceResumeOrIdle();
        else startFreshListening();   // begin capturing the partner now
    } else if (wasWindDown || wasClosing) {
        // After a wind-down statement, offer the goodbyes so the user can sign off
        // without waiting for the partner to reply; after a goodbye, re-offer them
        // (the partner may say bye back). Listening still resumes if armed (Ken).
        offerClosings();
        // A goodbye ends the conversation, so a switch user's highlight goes to Listen,
        // where listening can be turned off, rather than back to the goodbyes (Ken,
        // November 13 2026).
        if (wasClosing) switchAccess.focusStop('#listenBtn');
    } else {
        // What was said has been said: the cards go back to empty outlines, so a stray
        // tap cannot speak a stale answer (CR-090). Listening may redraw them anyway.
        clearPalette();
        resumeOrIdle();
    }
}

// Show the CLOSING palette (goodbyes) after a wind-down or closing was spoken, so a
// farewell is one tap away, and resume listening (if armed) so a partner reply is
// still captured. The mic-resume mirrors startFreshListening but WITHOUT clearing
// the palette (we want the closings to stay visible).
function offerClosings() {
    // Same practice guard as the opener path above: this opened a REAL microphone in a
    // practice session. It deliberately does NOT cue the AI partner instead — that
    // would generate a reply immediately and its palette would replace the closings we
    // are about to show, whereas a live mic just waits. So in practice the goodbyes are
    // shown and the user taps Start Listening when ready, matching the decline-a-closing
    // rule already in force. (Ken, August 7 2026.)
    if (!practiceMode && manualListenArmed && autoResumeOn()) {
        currentPartnerText = '';
        currentPartnerUncertain = null;
        generationToken++;
        ui.setLiveTranscript('');
        ui.setTranscriptState('idle');
        // The same new-turn bookkeeping startFreshListening and resumeOrIdle do, so the
        // usage counts see the partner's reply as a new turn (CR-128).
        metrics.paletteAbandoned('new turn');
        metrics.turnBoundary();
        metrics.event(metrics.EV.LISTEN, { auto: true, status: 'start' });
        pendingPartnerHistoryIdx = -1;
        filedPartnerText = '';
        stt.startListening({ delayMs: toneBeforeMic() });
    }
    const snap = engine.showClosings();
    ui.showEngineState(snap);
    renderStaticPalette('closing', snap.palette, 'Say goodbye, or wait for their reply');
}

// REPAIR-OF-SELF (design §7.2): re-speak verbatim (instant, no LLM), or
// rephrase / expand the user's last utterance via a round-trip.
// Pre-generate the rephrase + expand wordings (one combined call) when the partner
// asks the user to repeat, so their cards show real text instead of a hint (Ken).
// Best-effort: on failure/supersession the cards keep their hints and tapping
// falls back to an on-demand round-trip in handleRepairOfSelf.
async function prefetchRepairOptions(token) {
    const last = engine.getLastUserUtterance();
    if (!last) return;
    ui.setPaletteBusy(true);   // rephrase/expand still show hints; their wording is coming
    let opts;
    try {
        opts = await llm.repairOptions(last, conversationHistory);
    } catch (err) {
        storage.logError('repairOptions', err.message);
        if (token === generationToken) ui.setPaletteBusy(false);   // nothing is coming (CR-026)
        return;
    }
    // Bail if a newer turn superseded this, or the user already left repair-of-self.
    if (token !== generationToken) return;
    // Left repair already: nothing will replace these cards' "on the way" look (CR-236).
    if (engine.getMode() !== engine.MODE.REPAIR_OF_SELF) { ui.setPaletteBusy(false); return; }
    const snap = engine.setRepairOptions(opts);
    // The engine's snapshots are COPIES, so every record that holds the earlier,
    // hint-only cards is updated here too - otherwise Wrap up's cancel, the composer's
    // Cancel and the saved offer all kept the blanks (CR-022).
    lastPalette = snap.palette;
    storage.reviseOffer(snap.palette).catch(() => { /* best effort */ });
    // Under an open composer, update what will be shown on Cancel instead of drawing
    // under the box (CR-020).
    if (composerOpen) {
        if (heldForComposer && heldForComposer.kind !== 'closing') heldForComposer.palette = snap.palette;
        else if (!heldForComposer) heldForComposer = { palette: snap.palette, at: Date.now() };
        return;
    }
    // Deliberately NOT showPalette: these cards are already on screen and the user is
    // already reading them — two of the three simply gain real wording in place of
    // their hint. Restarting the deliberation clock here would report the reading as
    // shorter than it was, and counting it as a fresh offer would inflate the
    // denominator abandonment is measured against.
    ui.showResponses(snap.palette, handleResponseSelected);
    shownCards = { cards: snap.palette, kind: shownCards.kind };
}

async function handleRepairOfSelf(response, index = -1) {
    const wasListening = isListening;
    placeholders.stop();
    generationToken++;
    ui.setPaletteBusy(false);   // the repair cards in flight are abandoned (CR-090)
    stt.stopListening();

    // "Sorry, let me try that again." -- the card that hands the turn back to the
    // user instead of guessing at it. Its whole point is that it does NOT replace
    // what the user said, so it deliberately does not go through the flow below:
    //
    //   - it does NOT call engine.completeRepairOfSelf, which would make the retry
    //     phrase itself the user's last utterance -- the thing still being repaired
    //     would be lost, and "Repeat what I said" would afterwards re-speak
    //     "Sorry, let me try that again";
    //   - it therefore leaves the repair palette up, so a user who changes their
    //     mind mid-retype can still pick one of the other three;
    //   - it preloads the composer with what they said, because retyping a whole
    //     sentence to fix one word is the slowest path in the app.
    if (response.op === 'retry') {
        const phrase = (response.text || '').trim();
        if (!phrase) return;
        ui.setStatus('Speaking...');
        if (!(await speakUserStatement(phrase))) return;
        logSpokenUserTurn(phrase);         // append AFTER speaking (Ken)
        openComposer({ text: engine.getLastUserUtterance() });
        return;
    }

    // A failed or empty repair leaves the turn where it was, so the microphone comes
    // back as it was too - it used to stay off with the cards still up (CR-023).
    const giveUp = (status) => {
        ui.setStatus(status);
        if (wasListening && !practiceMode) resumePartnerCapture();
    };
    let text = engine.getLastUserUtterance();
    if (!text) { giveUp('Nothing to repeat yet'); return; }
    if (response.op !== 'respeak') {
        // Prefer the pre-generated wording already shown on the card; only round-trip
        // if the pre-generation hasn't arrived yet or failed.
        if (response.text && response.text.trim()) {
            text = response.text.trim();
        } else {
            ui.setStatus(response.op === 'expand' ? 'Expanding…' : 'Rephrasing…');
            try {
                text = await llm.repairSelf(engine.getLastUserUtterance(), response.op, conversationHistory);
            } catch (err) {
                storage.logError('repairSelf', err.message, { op: response.op });
                giveUp(`Error: ${err.message}`);
                return;
            }
        }
    }

    // The partner's repair-initiator turn ("What?"), including anything heard since
    // the last pause. Consumed here, so the buffer is emptied with it - otherwise the
    // next Listen tap re-records it (CR-003).
    const raw = heardPartnerText();
    if (!practiceMode) stt.resetTranscript();
    currentPartnerText = '';

    // The card was taken: same bookkeeping as any other card, so the offer closes as
    // 'card' and the REPAIR choice reaches the category counts (CR-023).
    const shownAtTap = (shownCards.cards || []).slice();
    const decideMs = noteUserAction('card', index);
    metrics.paletteTaken({ slot: response.slot || null, index, decideMs });

    ui.setStatus('Speaking...');
    if (!(await speakUserStatement(text))) return;

    // Append to the transcript AFTER speaking (Ken); the now-playing line stays
    // suppressed during the speech, so there's no pre-text preview.
    engine.completeRepairOfSelf(text);
    ui.showEngineState(engine.getSnapshot());

    // Through the shared commit step, like every other reply, so the turn carries who
    // and where, the holding phrases ease off, and the partner's "What?" is finalized
    // in place (CR-023). source 'control': the user's earlier words re-spoken, or the
    // app's rewording of them - never new composition, so never a voice exemplar.
    await commitExchange(raw, text, index, { decideMs, chosenFrom: shownAtTap, source: 'control' });
    clearPalette();
    resumeOrIdle();
}

// Commit the partner turn (it feeds context for future turns) followed by the
// user's response. `raw` may be empty (openers / closers have no captured partner
// turn).
//
// ⚠ THE PARTNER'S WORDS ARE RECORDED AS HEARD. There used to be a second AI request
// here that rewrote them into readable prose; it was removed on August 27 2026
// because of WHEN it ran -- after the user had already chosen a response, so it could
// never improve the suggestions for the turn it tidied, while it could quietly
// rewrite something that had been right. The reasoning is in full above
// llm.generateResponses. What survives of it is `heard_uncertain`, which reports the
// same judgment instead of acting on it, inside the request that was going out
// anyway.
/**
 * What the synthesiser was actually handed, when that differs from the words shown.
 * Two layers can move it: an Express phrase carrying its own spoken form, and a name
 * carrying a respelling. Returns null when they are the same, which is nearly every
 * turn — see storage.logUserResponse for why the log stores it separately.
 *
 * Recomputed here rather than reported back from tts because it is deterministic
 * given the same lexicon, and this runs microseconds after the speech, so the two
 * cannot disagree.
 */
function spokenFormFor(displayText, spokenOverride) {
    const said = pronunciation.apply(spokenOverride || displayText);
    return said && said !== displayText ? said : null;
}

async function commitExchange(heard, userText, index, opts = {}) {
    const raw = newPartnerWords(heard);   // not what a promise already filed
    filedPartnerText = '';
    const uncertain = currentPartnerUncertain;
    currentPartnerUncertain = null;
    const chosenFrom = opts.chosenFrom || null;
    const { spokenText = null, decideMs = null } = opts;
    // The user has taken the floor, so the partner's turn — and any choices it put
    // on the table, and any steering of it — is done. Shared by every path that
    // commits a user turn (response pick, Express phrase, composer, repair-of-self).
    // The exception is a turn that only ASKED about the choices: the engine keeps those
    // open, and their buttons stay up.
    showOwedChoices();
    clearTurnSteering();
    dropHeldForComposer();
    // One more full exchange of how this device behaves has now played out in front
    // of the other person, so the floor-holding phrases ease off a step (see the
    // easing-off note in placeholders.js). It is counted HERE, at the one choke point
    // every user turn passes through, and deliberately NOT at the silence checkpoint:
    // a hesitant speaker produces several checkpoints inside one turn, so counting
    // those would go quiet while they were still on their first sentence.
    placeholders.noteExchange();
    if (raw) {
        // Updates the entry in place if it was already promoted by a mid-turn user
        // command (so it stays before that command), else appends it.
        placePartnerTurn(raw);
    }
    conversationHistory.push({ role: 'user', text: userText });
    // Render the running transcript (user turn visible now) and clear the live turn.
    ui.renderConversation(conversationHistory);
    ui.setLiveTranscript('');

    const userLog = {
        selectedText: userText,
        // A sound button played a recording: nothing was synthesized, so neither the
        // spoken form nor the voice applies (September 14 2026).
        spokenText: opts.audio ? null : spokenFormFor(userText, spokenText),
        ttsUsed: opts.audio ? null : tts.lastVoiceUsed(),
        audio: opts.audio || null,
        paused: opts.paused || null,
        selectedIndex: index,
        // Only a palette selection (index >= 0) has a meaningful "all options"
        // list; a free-composed utterance (index -1) was not picked from a
        // palette, so don't log the (possibly stale) last palette against it.
        // The palette the user actually chose from, passed in by the caller. Falls
        // back to lastPalette only for a caller that does not know (none today with
        // index >= 0) - kept so a future caller degrades rather than logging nothing.
        allOptions: index >= 0 ? (chosenFrom || lastPalette).map(m => m.text).filter(Boolean) : [],
        // WHICH KIND of response was chosen — the CA category, not its position
        // (Ken, August 7 2026). Position carries category on a static layout, but a
        // position alone cannot be read back as a category later, because the
        // palette's composition varies: four structural slots on an ordinary turn,
        // the CHOICE family on a closed-set turn, openers/wind-downs/closings, or
        // the three repair-of-self options. So the slot is recorded explicitly.
        // This is what makes "is every category earning its cell?" answerable — a
        // category never selected across a whole beta is a design finding, and
        // heavy REPAIR use means something upstream is failing.
        selectedSlot: index >= 0 ? ((chosenFrom || lastPalette)[index] || {}).slot || null : null,
        // The option only asked them something, so their question stayed open.
        askedOnly: index >= 0 && !!((chosenFrom || lastPalette)[index] || {}).asks,
        // 'card' when the user tapped one of the AI's suggestions. index < 0 reaches
        // here from repair-of-self and other non-palette commits, which are our words
        // rather than theirs — see the source field in storage.logUserResponse.
        source: opts.audio ? 'audio' : (opts.source || (index >= 0 ? 'card' : 'control')),
        // How long the cards were up before the user acted — see the field note in
        // storage.logUserResponse. null when no cards were showing.
        decideMs,
        // Stamp the situation at this turn (who, how the user felt, where they
        // were, what they were aiming for) — each null when its toggle is off.
        partner: partnerStamp(),
        feeling: feelingStamp(),
        place: placeStamp(),
        topic: topicStamp(),
        goals: goalStamp(),
    };

    if (raw) {
        // Finalize the partner entry FIRST, then write the user turn, so the file keeps
        // partner-then-user order whether or not a pause had already written the
        // partner line: with a handle the entry is updated in place at its existing
        // position, without one it is appended and must land before the user's turn.
        const stamp = partnerStamp();
        const placeAt = placeStamp();
        const partnerHandle = storage.detachPendingPartnerTurn();
        (async () => {
            await storage.finalizePartnerTurn(partnerHandle, {
                rawTranscript: raw,
                // Kept equal to the raw wording, and kept as a field: every reader of
                // an older conversation still expects it, and files written while the
                // tidy-up existed genuinely differ. Nothing writes a different value.
                cleanedTranscript: raw,
                partner: stamp,
                // Where they were, so hearing trouble can be read per room and not only
                // per person. Already stamped on the user's side of the exchange; the
                // partner's side is the half that says how well they were heard.
                place: placeAt,
                uncertain,
            });
            await storage.logUserResponse(userLog);
        })();
    } else {
        storage.logUserResponse(userLog);
    }
}

// Whether listening restarts by itself after the user speaks. The setting, except while
// taking questions: there each answer is followed by a deliberate Listen tap for the next
// question, which is what clears the answers (Ken, November 8 2026).
function autoResumeOn() {
    return storage.loadAutoRelisten() && !takingQuestions;
}

// Auto-resume only if the user has manually started listening this session (and
// hasn't since manually stopped) — see manualListenArmed.
function resumeOrIdle() {
    if (practiceMode) return practiceResumeOrIdle();
    if (manualListenArmed && autoResumeOn()) {
        metrics.event(metrics.EV.LISTEN, { auto: true, status: 'start' });
        startFreshListening();
    } else {
        ui.setTranscriptState('idle');
        ui.setStatus('Ready — tap Listen for the next exchange');
    }
}

// --- Practice Mode (§8) --------------------------------------------------------
// The AI plays the communication partner. "Start Listening" cues the partner (no
// mic); the partner's line is spoken in a distinct voice and fed through the SAME
// generation pipeline as a real utterance, so the user picks responses exactly as
// in a real conversation. The listen gate (manualListenArmed + auto-resume) is the
// real one, so practice rehearses the actual discipline.
//
// Practice is entered and left from Settings → Practice (Ken, July 2026), not the
// pre-start screen: it's a mode you drop into and out of from the conversation
// screen, so leaving practice returns there rather than to the Start screen.

// The voice the AI partner speaks in: the user's chosen partner voice, or — if
// none set — the first available voice that isn't the user's own, so it's audibly
// distinct out of the box.
// `chosen` is passed in by the Settings Test button so it can resolve the value
// currently showing in the select rather than the last-saved one.
function pickPartnerVoice(chosen = storage.loadPartnerVoice()) {
    if (chosen) return chosen;
    // Auto never lands on a novelty voice, whatever the user's show/hide choice —
    // that setting governs what they may CHOOSE, not what the app picks for them.
    // Before this, on an iPad, every en-US voice except the user's own was a gag
    // voice, so the practice partner spoke as Albert or Zarvox.
    const voices = tts.usableVoices(false);
    if (!voices.length) return undefined;

    // Resolve what the user's voice ACTUALLY is before excluding it. When Voice is
    // left on "Browser default" the app holds no URI, and the earlier version
    // excluded "no URI" — which excludes nothing, so it returned the first voice in
    // the list. That is precisely the voice the browser default resolves to, so the
    // partner came out sounding identical to the user (Ken, July 31 2026, on the
    // iPad). `default` is the flag that marks it; the first voice is the fallback
    // where nothing is flagged.
    // Resolved against the FULL list, not the filtered one: if the user has turned
    // the joke voices back on and chosen Whisper, that is still the voice we must
    // avoid sounding like, even though it is not a candidate for the partner.
    const all = tts.getVoices();
    const ownURI = tts.getSelectedVoiceURI();
    const own = all.find(v => v.voiceURI === ownURI)
        || all.find(v => v.default)
        || all[0];

    // Prefer a different voice IN THE SAME LANGUAGE. "Any other voice" is fine with
    // the three or four a desktop offers, but an iPad carries dozens across many
    // languages, where the first non-match can easily be another language — audibly
    // distinct and completely unintelligible, which is not the point.
    const different = v => v.voiceURI !== own.voiceURI;
    const pick = voices.find(v => different(v) && v.lang === own.lang)
        || voices.find(different);
    return pick ? pick.voiceURI : undefined;
}

/*
 * ── The practice partner must not end up sounding exactly like the user ──────
 *
 * Both halves of this exist because both are reachable by going back and changing a
 * setting, and a collision is SILENT: in Practice Mode you would hear yourself
 * answering yourself, with nothing on screen saying why.
 *
 * ⚠ THE TWO DIRECTIONS ARE TREATED DIFFERENTLY ON PURPOSE (Ken, September 6 2026),
 * and the rule is about whose decision it was:
 *
 *   Partner already set to Orion, then the user picks Orion as THEIR OWN voice.
 *     The collision is a SIDE EFFECT of a decision about something else, so it is
 *     repaired rather than announced: the partner drops back to Auto, which is
 *     defined as "a voice that isn't yours" and therefore self-corrects. Not silent
 *     in the way that matters — the picker visibly reads Auto afterwards.
 *
 *   Own voice already Orion, then the user goes to the partner picker and CHOOSES
 *     Orion. That is a deliberate choice about this very setting, so it is kept and
 *     the consequence is stated. Overriding it would be the app quietly refusing what
 *     was just asked for, which is worse than a sentence of explanation.
 */

// The device voice the user actually speaks with. "Browser default" stores no URI, so
// it has to be resolved the same way pickPartnerVoice resolves it — comparing against
// an empty URI would match nothing and miss the collision entirely.
function resolvedOwnDeviceVoice() {
    const all = tts.getVoices();
    if (!all.length) return null;
    const ownURI = tts.getSelectedVoiceURI();
    const own = all.find(v => v.voiceURI === ownURI) || all.find(v => v.default) || all[0];
    return own ? own.voiceURI : null;
}

// The user changed their OWN voice. If the partner was explicitly set to that same
// voice, release it back to Auto. Returns true when something was released, so the
// caller can redraw its picker.
function releasePartnerIfNowSameAsOwn(service, newOwnVoice) {
    const slot = {
        builtin:  { load: storage.loadPartnerVoice, save: storage.savePartnerVoice, empty: '' },
        deepgram: { load: storage.loadAuraPartnerVoice, save: storage.saveAuraPartnerVoice, empty: null },
        azure:    { load: storage.loadAzurePartnerVoice, save: storage.saveAzurePartnerVoice, empty: null },
    }[service] || (TTS_PROVIDERS[service] && {
        load: () => storage.loadServicePartnerVoice(service),
        save: (v) => storage.saveServicePartnerVoice(service, v),
        empty: null,
    });
    if (!slot) return false;
    const partner = slot.load();
    if (!partner || partner !== newOwnVoice) return false;   // Auto already self-corrects
    slot.save(slot.empty);
    return true;
}

// The user chose a PARTNER voice. If it is the voice they speak with, keep it and say
// what it means. Returns the message, or '' when there is nothing to say.
function partnerVoiceCollisionNote(service, chosenPartner) {
    if (!chosenPartner) return '';                            // Auto cannot collide
    // ⚠ Looked up by service, never by an else-branch. The version this replaces read
    // "azure ? ... : aura", so every catalog service was compared against a DEEPGRAM
    // voice id and could never collide - the warning simply never appeared on three of
    // the five. Same shape as the speak() routing and the cost rates.
    const own = service === 'builtin' ? resolvedOwnDeviceVoice()
              : service === 'azure'    ? (storage.loadAzureVoice() || ttsAzure.DEFAULT_VOICE)
              : service === 'deepgram' ? (storage.loadAuraVoice() || ttsDeepgram.DEFAULT_VOICE)
              : TTS_PROVIDERS[service] ? (storage.loadServiceVoice(service)
                                          || TTS_PROVIDERS[service].defaultVoice)
                                       : null;
    if (!own) return '';
    if (chosenPartner !== own) return '';
    return 'That is the voice you speak with, so in Practice the other person will sound exactly like you.';
}

// Settings → Practice tab: the scenario list, the editor for the user's own scenarios,
// or — while practicing — the way out. Built in practice-editor.js.
let practiceEditorReady = false;
function renderPracticePanel() {
    if (!practiceEditorReady) {
        practiceEditor.init(document.getElementById('practicePanel'), {
            isPracticing: () => !!(practiceMode && practiceScenario),
            currentTitle: () => (practiceScenario ? practiceScenario.title : ''),
            hasKey: () => !!(storage.loadApiKey() || '').trim(),
            appVersion: () => APP_VERSION,
            onStart: (scenario) => startPractice(scenario),
            onEnd: async () => {
                await endPractice();
                renderPracticePanel();
                hostExpressPanel(false);   // the panel must not close inside the dialog
                resetSpokenHelp(); document.getElementById('settingsDialog').close();
            },
            onGoToKey: () => activateSettingsTab(document.querySelector('#settingsTabs .settings-tab[data-tab="general"]'), true),
            voiceChoices: () => practiceVoiceChoices(),
            hearVoice: (service, id) => tts.speak('Hello. This is how I will sound when you practice.',
                partnerVoiceOptions({ voices: id ? { [service]: id } : {} })),
        });
        practiceEditorReady = true;
    }
    practiceEditor.render();
}


// Enter Practice Mode with the chosen scenario: close Settings, start a fresh
// conversation on the real conversation screen, and wait for the user to tap Start
// Listening to cue the partner (never auto-plays — reinforces the step).
async function startPractice(scenario) {
    // A scenario carrying `steps` is the controls tour, not a conversation — see
    // practice-tour.js.
    const isTour = Array.isArray(scenario.steps) && scenario.steps.length > 0;
    keyboard.hideKeyboard();
    hostExpressPanel(false);       // the panel must not close inside the dialog
    resetSpokenHelp(); document.getElementById('settingsDialog').close();
    // ⚠ THE REAL CONVERSATION IS ENDED FIRST, while practice is still off. The
    // teardown commits the partner's unanswered words with the CURRENT stamp, and with
    // practice already on that stamp read "Practice: <title>" - which filed the whole
    // real conversation as a rehearsal (CR-024).
    await terminateConversation();
    practiceMode = true;
    practiceScenario = scenario;
    // Who, how and what for belong to the conversation that just ended, not to the
    // rehearsal; the teardown does not clear them, so this does (CR-025). Place is
    // left alone on purpose: ending a conversation does not move you.
    clearInfluencers();
    // A scenario started from someone in About Me makes that person the active
    // partner, so "how I talk with them" and their goals shape the suggestions exactly
    // as in a real conversation. The id is not an Express Panel button's, so no button
    // lights: the person may have none.
    const person = scenario.personId ? relationships.getPerson(scenario.personId) : null;
    if (person) {
        activePartner = { id: `practice:${person.id}`, type: 'partner', personId: person.id,
                          name: person.name, nickname: person.nickname };
        renderExpressPanel();
    }
    practiceOpeners = [];
    applyControlPhrases();
    // A conversation the user opens gets opening lines written for it. Fetched in the
    // background: until they arrive, Start conversation offers the ordinary openers,
    // which still work.
    if (!isTour && scenario.opensWith === 'user') {
        llm.generatePracticeOpeners(scenario, storage.loadResponsesPerCategory?.() === 2 ? 8 : 4)
            .then((lines) => {
                if (!practiceMode || practiceScenario !== scenario) return;
                practiceOpeners = lines;
                applyControlPhrases();
            })
            .catch((e) => storage.logError('practice-openers', e.message || String(e)));
    }
    isListening = false;
    manualListenArmed = false;
    ui.setListenButtonState(false);
    applyListenAvailability();   // practice needs no mic — re-enable Listen if capture is unavailable
    ui.setStatus(scenario.opensWith === 'user'
        ? `Practice: ${scenario.title}. You speak first — tap Start conversation.`
        : `Practice: ${scenario.title}. Tap Start Listening to hear the other person.`);
    // Set here, after the teardown above, so choosing a conversational scenario also
    // clears a tour left running from a previous one.
    tour = isTour ? practiceTour.createTour(scenario.steps) : null;
    ui.setCoachLine(null);
    if (isTour) speakTourStep();
}

// Abort practice and return to the standard conversation screen. Shared by the
// Practice tab's "End practice" button and by End conversation while practicing.
async function endPractice() {
    if (!practiceMode) return;
    await handleEndConversation();
}

// The partner takes a turn: author their line, speak it in the partner voice, then
// feed it through the normal pipeline so the user's response palette appears.
// The practice partner's turn currently being cued, so an interrupted one can be
// wound down without touching a NEWER one that has already started (CR-026).
let practiceCueToken = 0;

// The cue ended without the normal path running: put the Listen button and the
// "cards may change" look back, unless a newer cue owns them now.
function endPracticeCue(token) {
    if (practiceCueToken !== token) return;
    isListening = false;
    ui.setListenButtonState(false);
    ui.setPaletteBusy(false);
}

async function advancePracticePartner() {
    // Never during the button tour: it has no partner and needs no AI key (CR-028).
    if (!practiceMode || tour) return;
    // A rehearsal the partner opens is a conversation too, for the usage counts (CR-129).
    noteConversationStarted();
    const token = ++generationToken;   // aborts if the user ends/pauses mid-generation
    practiceCueToken = token;
    ui.setPaletteBusy(true);   // the cards showing may be replaced — say so (Ken)
    isListening = true;
    ui.setListenButtonState(true);     // red pulse + chime (rehearse the "listening" feel)
    ui.setStatus('The other person is speaking…');
    // ⚠ A PAUSE KEEPS WHAT THEY SAID (CR-169), as it does with a real microphone: a line
    // already spoken this turn and not yet answered is part of the history the partner
    // continues from, and the new line is added to it rather than replacing it.
    const prior = currentPartnerText;
    // The part of it the conversation does not already hold (it holds what was filed
    // above a promise, or moved up by a command such as "Repeat what I said").
    const unfiled = pendingPartnerHistoryIdx >= 0 ? '' : newPartnerWords(prior);
    let line;
    const askedAt = Date.now();
    try {
        line = await llm.generatePartnerUtterance(practiceScenario,
            unfiled ? [...conversationHistory, { role: 'partner', text: unfiled }] : conversationHistory);
    } catch (e) {
        storage.logError('practice-partner', e.message || String(e), { partner: partnerStamp() });
        ui.setStatus('Could not reach the AI. Check your API key and internet, then tap Start Listening.');
        endPracticeCue(token);
        return;
    }
    if (token !== generationToken || !practiceMode) { endPracticeCue(token); return; }   // superseded (ended/paused)
    // Speak the partner's line in the DISTINCT partner voice. The mic is off in
    // practice, so there's no echo to filter.
    // Both voices are passed; tts.js uses whichever matches the active provider, so
    // the partner stays distinct from the user on either one.
    const writtenAt = Date.now();
    await tts.speak(line, partnerVoiceOptions(practiceScenario));
    // How long the AI took to write the line and how long the voice took to say it,
    // in the conversation file (Ken, October 8 2026: a line showed on screen at once and
    // was not heard for 20 to 30 seconds, and nothing recorded which step was slow).
    // "speechMs" includes the playing itself; a 100-character line plays for about 6s.
    try {
        await storage.startConversationLog();
        void storage.logEvent('practice partner line', {
            aiMs: writtenAt - askedAt,
            speechMs: Date.now() - writtenAt,
            chars: line.length,
            voice: tts.lastVoiceUsed().provider,
            fellBack: !!tts.lastVoiceUsed().fellBack,
        });
    } catch { /* a record that cannot be written must not stop the rehearsal */ }
    if (token !== generationToken || !practiceMode) {
        // Interrupted after the line was heard (Wrap up, Start conversation, a pause).
        // It was SAID, so it goes in the record - it used to vanish - but no new cards
        // are asked for, because the user has already moved on (CR-026).
        if (practiceMode) {
            // Added to what is still unanswered, read NOW: an answer given while this
            // line was being spoken has already used up what came before it.
            currentPartnerText = currentPartnerText ? `${currentPartnerText} ${line}` : line;
            updatePartnerLive(currentPartnerText);
            storage.logPartnerInterim({ rawTranscript: newPartnerWords(currentPartnerText), partner: partnerStamp() });
        }
        endPracticeCue(token);
        return;
    }
    // Feed the spoken line through the normal pipeline (logs the partner turn,
    // updates the engine, generates the user's response palette). Mic-free.
    await handleSilencePeriod(prior ? `${prior} ${line}` : line);
}

// --- The controls tour (practice-tour.js) ---

// Say the current step and show it, then wait for the user to press the control it
// names. Nothing here is timed: the tour advances on a press and on nothing else, so
// a user who stops to think, or to try the button twice, is never left behind.
// Wait until nothing is being said, so the next instruction never cuts off the
// sentence the user just made the app speak - which is the very thing the tour is
// showing them (CR-027). Capped, so the tour can never stall.
async function waitUntilQuiet(ceilingMs = 15000) {
    const until = Date.now() + ceilingMs;
    while ((speakingUserStatement || tts.isSpeaking()) && Date.now() < until) {
        await new Promise((r) => setTimeout(r, 150));
    }
}

async function speakTourStep() {
    const before = practiceTour.currentStep(tour);
    if (!before) return;
    await waitUntilQuiet();
    // A press made while waiting may have moved the tour on; say the step it is on now.
    const step = practiceTour.currentStep(tour);
    if (!step || step !== before) return;
    ui.setCoachLine(step.say);
    // The practice partner's voice, for the same reason spoken help uses it: it must
    // be audibly NOT the user's own, or the app explaining itself sounds like the
    // user saying it. One selection, already solved, nothing extra to configure.
    await tts.speak(step.say, partnerVoiceOptions());
}

// Set when the tour's last step was one that ends the session, so the closing
// message can be said AFTER the teardown instead of being wiped by it.
let tourFinishPending = false;

/**
 * A press landed somewhere while the tour is running.
 *
 * ⚠ OBSERVES, NEVER INTERCEPTS — no preventDefault and no stopPropagation. The whole
 * point is to learn what a button does, so the button must actually do it; a tour
 * that swallowed the press would be teaching a mime of the app.
 * ⚠ RUNS ON THE CAPTURE PHASE, which looks wrong for an observer and is not. The last
 * step is End conversation, whose handler clears the tour — on the bubble phase the
 * tour would already be gone by the time this ran, and the final step would never be
 * credited. Capture sees every press regardless of what the handler then does to the
 * state this depends on.
 * A press on anything else is ignored in silence: on this surface a stray tap is
 * ordinary, and a tour that scolded or restarted would be worse than one that waits.
 */
function handleTourPress(e) {
    if (!tour || !practiceMode) return;
    // With "two taps" on, the first tap only arms the control - it is not a press yet.
    if (tapGuard.isArmingTap(e.target)) return;
    const step = practiceTour.currentStep(tour);
    const result = practiceTour.pressed(tour, e.target);
    if (result === 'ignored') { hintWhere(step, e.target); return; }
    if (result === 'finished') {
        const viaSessionEnd = practiceTour.finishedBySessionEnd(tour);
        tour = null;
        if (viaSessionEnd) tourFinishPending = true;   // announced by the teardown
        else announceTourFinished();
        return;
    }
    // Let the pressed control finish what it is doing — several of them repaint the
    // palette or open the composer — before the next instruction talks over it.
    setTimeout(speakTourStep, 700);
}

// When the wrong control is pressed, say where the right one is (Ken, August 15
// 2026) — its icon, its place in the row, and its color where a color actually
// distinguishes it. Describing the button is what "no scolding" should have meant:
// silence tells someone they were wrong without helping them be right, and on a row
// of nine unlabelled icons that is the whole difficulty.
let lastHintAt = 0;

function hintWhere(step, target) {
    if (!step || !step.where) return;
    // Only when the press landed on something PRESSABLE. A tap on the transcript, a
    // heading, or a stray bit of background is not a wrong answer and must not be
    // answered as though it were.
    if (!target || typeof target.closest !== 'function') return;
    if (!target.closest('button, .response-card, .ep-btn')) return;
    // Rapid repeat taps are one gesture, not several questions; without this the
    // hint restarts on each one and the user never hears the end of it.
    const now = Date.now();
    if (now - lastHintAt < 2500) return;
    lastHintAt = now;
    // The instruction STAYS on screen and the hint is added to it — the user still
    // needs to know what they are being asked to do, not only where the button is.
    const where = whereFor(step);
    ui.setCoachLine(`${step.say}\n${where}`);
    // Only the new information is spoken. Repeating the whole instruction on every
    // mis-tap would be slower to sit through each time it happened. Not over the
    // user's own sentence, though: the text is on screen either way (CR-027).
    if (!speakingUserStatement) tts.speak(where, partnerVoiceOptions());
}

// The tour's hints describe each command button's PICTURE. With words chosen for the
// command buttons instead (Settings > Commands), the picture is not on screen, so the
// hint names the word the button actually shows (CR-257).
function whereFor(step) {
    const el = step && step.target ? document.querySelector(step.target) : null;
    if (el && el.closest('#listenControls') && el.classList.contains('cmd-worded')) {
        const face = (el.textContent || '').trim();
        if (face) return `The one I mean is the button that says "${face}", in the row of buttons across the middle.`;
    }
    return step.where;
}

function announceTourFinished() {
    tourFinishPending = false;
    ui.setCoachLine(practiceTour.TOUR_DONE);
    tts.speak(practiceTour.TOUR_DONE,
        partnerVoiceOptions());
}

// "Start Listening" in practice: cue the partner (or pause if already in a turn).
function togglePracticeCue() {
    // In the tour, Listen is simply the first step's target: it has already been
    // observed by handleTourPress, and there is no AI partner to cue. Returning here
    // is what keeps the tour free of generation calls (and so free of an API key).
    if (tour) return;
    if (isListening) {
        // Pause: stop the current partner turn and disarm auto-resume (mirrors a
        // manual Stop). The user taps again to continue.
        manualListenArmed = false;
        isListening = false;
        generationToken++;             // abort any in-flight partner/options generation
        placeholders.stop();
        tts.cancel();
        ui.setListenButtonState(false);
        ui.setPaletteBusy(false);      // nothing is coming now (CR-026)
        ui.setStatus('Paused — tap Start Listening to continue.');
    } else {
        manualListenArmed = true;      // arm auto-resume for the rest of the session
        advancePracticePartner();
    }
}

// After the user responds in practice, either auto-cue the next partner turn (if
// auto-resume is armed) or wait for the user to tap Start Listening — the SAME gate
// as a real conversation.
function practiceResumeOrIdle() {
    if (!tour && manualListenArmed && autoResumeOn()) {
        advancePracticePartner();
    } else {
        isListening = false;
        ui.setTranscriptState('idle');
        ui.setListenButtonState(false);
        ui.setStatus('Your turn is done — tap Start Listening to hear their reply.');
    }
}

// --- Persistent override controls (design §5.1) ---

// Fully clear and TERMINATE the current conversation (Ken): stop audio +
// listening, invalidate in-flight generation, drop the uncommitted partner turn,
// CLEAR the conversation window (transcript history) and ALL cards, and reset the
// engine to STANDBY. Shared by End conversation and Start conversation.
async function terminateConversation() {
    conversationEpoch++;
    stopExpressAudio({ abort: true });
    placeholders.stop();
    tts.cancel();
    // Question sessions: a new conversation has said nothing yet and pauses nothing.
    answerPlay = null;
    talkQuestion = '';
    talkSaid = [];
    talkUnclear = [];
    talkClarify = null;
    // ⚠ THE TOUR IS DELIBERATELY NOT CLEARED HERE, and the first cut got this wrong.
    // This function is not "the conversation ended" — it is "wipe the conversation
    // state", and START conversation calls it too, which is step two of the tour. So
    // clearing here killed the tour on its own second instruction, leaving a blank
    // coach line and no error. The tour ends where the SESSION ends
    // (handleEndConversation) and nowhere else.
    // A new conversation gets its own start-of-listening cue, whichever mode.
    chime.resetConversation();
    // ...and starts over at the user's initial delay, because the person in front of
    // them has not yet learned what a pause on this device means (see placeholders.js).
    placeholders.resetConversation();
    // Raises "it ended" only if one had actually begun — see conversationBoundary.
    metrics.conversationBoundary({ turns: conversationHistory.length, practice: practiceMode });
    manualListenArmed = false;
    // Practice never opened a microphone, so it must not record one going off (CR-136).
    if (!practiceMode) stt.stopListening();
    else { isListening = false; ui.setListenButtonState(false); }
    // Capture the partner's pending (uncommitted) turn BEFORE we discard the STT
    // buffer / history. If the partner spoke but the user ended / restarted before
    // choosing a reply, commit their words to THIS conversation instead of dropping
    // them (Ken, July 12 2026). Grab the situation stamp now too — it's captured
    // before clearInfluencers() (End's caller) can null the active Partner.
    const pendingRaw = newPartnerWords(heardPartnerText());   // not what a promise already filed
    filedPartnerText = '';
    const pendingStamp = partnerStamp();
    const pendingPlace = placeStamp();
    const pendingUncertain = currentPartnerUncertain;
    // stopListening() deliberately keeps accumulatedText (it survives restarts across
    // silences), so discard the partner's captured speech explicitly now that we've
    // grabbed it — otherwise it would leak into the next conversation: heardPartnerText()
    // would read the stale buffer when the user picks the next opener, and it would be
    // committed at the top of the new conversation though nobody spoke.
    stt.resetTranscript();
    generationToken++;                 // invalidate any in-flight generation
    currentPartnerText = '';
    currentPartnerUncertain = null;
    setOfferedChoices([]);
    setOfferedRange(null);
    clearTurnSteering();
    dropHeldForComposer();
    lastPalette = [];
    resetStaticPaging();                 // opener/wind-down/closing paging starts fresh
    conversationHistory.length = 0;     // clear the conversation window
    pendingPartnerHistoryIdx = -1;
    engine.reset();
    ui.renderConversation(conversationHistory);
    ui.setLiveTranscript('');
    ui.setTranscriptState('idle');
    ui.setTranscriptError(false);        // fresh conversation starts clean
    clearPalette();                     // clear all cards (back to empty reserved)
    ui.showEngineState(engine.getSnapshot());

    // Finalize the pending partner turn (if any) in the CURRENT <id>.json, THEN
    // reset the id. Ordered/awaited so the write lands in this conversation's file,
    // not the next one's, and done BEFORE the privacy re-seed below so it uses THIS
    // conversation's save setting. Finalized as heard — a
    // dangling turn with no user reply isn't a completed exchange, and raw keeps
    // the flush fast so it can't race the id reset. `heardPartnerText()` may hold
    // speech captured since the last pause, so prefer it over the pending entry's
    // last-written raw.
    const pendingHandle = storage.detachPendingPartnerTurn();
    const finalRaw = pendingRaw || (pendingHandle ? pendingHandle.rawTranscript : '');
    if (finalRaw) {
        await storage.finalizePartnerTurn(pendingHandle, { rawTranscript: finalRaw, cleanedTranscript: finalRaw, partner: pendingStamp,
            place: pendingPlace, uncertain: pendingUncertain });
    }
    // Let this conversation's last writes land before its log is dropped (CR-001).
    // Capped, so a write that never settles cannot leave End conversation hanging;
    // the writes capture their own target, so finishing late is still safe.
    await Promise.race([storage.whenLogWritten(), new Promise(r => setTimeout(r, 2000))]);
    storage.resetConversationId();       // next conversation gets a fresh id (error-log correlation)

    // Re-seed conversation privacy from the Settings default — a per-conversation
    // "Don't save" choice does not carry into the next conversation (Ken). After the
    // flush above, so the pending turn is written under this conversation's setting.
    conversationPrivate = storage.loadNoSaveDefault();
    applyPrivacyState();
    reloadForUpdateIfIdle();   // a waiting update can take over now (CR-092)
}

// How many opener / wind-down / closing cards the response footprint can show: 8
// with the 2-per-category (8-card) setting, otherwise 4. These are flat lists (one
// per card), so we cap the palette to this before showing it (Ken — 8-card mode
// fills all 8 with conversation starters).
function conversationPaletteCap() {
    return storage.loadResponsesPerCategory() === 2 ? 8 : 4;
}

// --- Static conversation palettes: openers / wind-downs / closings -------------
// These predefined, user-owned lists (control-phrases.js) can define MORE cards
// than the footprint shows. The user pages through the extra cards (Ken, July
// 2026): re-pressing Wind down dips to the next set of wind-downs, and the "New N"
// button dips into whichever static set is showing. A per-kind offset persists for
// the whole conversation and wraps; it's reset when a conversation starts/ends.
const staticOffsets = { opener: 0, windDown: 0, closing: 0 };
let currentStatic = { kind: null, full: [] };  // static palette currently shown (for New N)
// "In my own words" is open, so a reprompt that finishes must wait rather than render
// under the box; and what it produced, kept for the cancel path (Ken, August 21 2026).
let composerOpen = false;
let heldForComposer = null;   // { palette, offered, at }

function dropHeldForComposer() { heldForComposer = null; }

// Goodbyes that arrived while the user was composing: kept to be shown on Cancel,
// with the decline card pinned, exactly as they would have been drawn.
function holdClosingsForComposer(palette) {
    currentStatic = { kind: null, full: [] };
    heldForComposer = { palette, at: Date.now(), kind: 'closing' };
    metrics.event(metrics.EV.PALETTE_HELD, { kind: 'closing' });
}

/* Put up the cards a reprompt produced while the user was composing. Only the CANCEL
 * path calls this: speaking from the box ends the turn, and Reframe replaces the set
 * with something the user explicitly asked for. */
function showHeldForComposer() {
    if (!heldForComposer) return false;
    const { palette, offered, range, at } = heldForComposer;
    metrics.event(metrics.EV.PALETTE_TAKEN, { kind: heldForComposer.kind || 'ai', heldMs: Date.now() - at });
    const kind = heldForComposer.kind;
    heldForComposer = null;
    if (kind === 'closing') {
        renderStaticPalette('closing', palette,
            'Say goodbye — or hold them a moment', { pin: declineClosingCard() });
        return true;
    }
    currentStatic = { kind: null, full: [] };
    showPalette(palette);
    setOfferedChoices(offered || []);
    setOfferedRange(range || null);
    ui.setStatus('Select a response');
    return true;
}
let shownCards = { cards: [], kind: 'ai' };      // what is on the Response Panel right now

/* TEMPORARY PALETTE OVERLAYS — Wrap up and Start conversation (Ken, August 26 2026).
 *
 * Both buttons replace the Response Panel with a set of predefined cards, and before
 * this neither could be taken back: a stray tap left the user somewhere they had not
 * meant to go, with no way out that did not either say something or end something.
 *
 * ⚠ ONE BACKOUT SLOT, NOT ONE PER BUTTON, and the reason is the case with two presses
 * in it: from the openers you press Wrap up. If each button kept its own backout, the
 * Wrap up cancel would return you to the OPENERS - another place you did not mean to
 * be - and you would have to find the second cancel to get home. Keeping the first
 * capture means one cancel always returns to the real cards.
 */
let paletteOverlay = null;   // { which:'wrapUp'|'opener', cards, kind, static, status }

// An opener is showing over a live conversation that has NOT been ended yet. The
// ending is deferred to the moment an opener is actually chosen — see handleInitiate.
let pendingNewConversation = false;

function overlayEnter(which) {
    // Keep the FIRST capture: it is the one that leads back out of the app's overlays
    // entirely rather than into the other one.
    if (!paletteOverlay) {
        paletteOverlay = {
            which, cards: shownCards.cards, kind: shownCards.kind,
            static: currentStatic, status: ui.getStatus(),
            // The engine's phase and mode, so cancelling puts back a closing or a
            // "What?" exactly as it was (CR-130).
            phase: engine.getSnapshot().phase, mode: engine.getMode(),
        };
    }
    paletteOverlay.which = which;
    ui.setWrapUpState(which === 'wrapUp');
    ui.setStartConversationState(which === 'opener');
}

function overlayCancel() {
    const back = paletteOverlay;
    paletteOverlay = null;
    pendingNewConversation = false;
    ui.setWrapUpState(false);
    ui.setStartConversationState(false);
    // The general "we are staying in this conversation after all" transition.
    const keep = back.mode === engine.MODE.PRE_CLOSING_CLOSING || back.mode === engine.MODE.REPAIR_OF_SELF;
    ui.showEngineState(keep ? engine.restorePhase({ phase: back.phase, mode: back.mode })
        : engine.resumeConversation());
    currentStatic = back.static;
    // An empty panel is put back as an empty panel, not as an empty "offer" (CR-021).
    if (back.cards && back.cards.length) showPalette(back.cards, back.kind);
    else clearPalette();
    ui.setStatus(back.status || '');
}

function overlayClearLatch() {
    if (!paletteOverlay) return;
    paletteOverlay = null;
    ui.setWrapUpState(false);
    ui.setStartConversationState(false);
}

// A window of `cap` cards starting at `offset`, wrapping so the footprint stays
// full even when the list isn't a whole number of pages.
function pageWindow(list, offset, cap) {
    const arr = list || [];
    if (arr.length <= cap) return arr.slice();
    const out = [];
    for (let i = 0; i < cap; i++) out.push(arr[(offset + i) % arr.length]);
    return out;
}

/* ── The deliberation clock (Ken, August 16 2026) ────────────────────────────
 *
 * From the moment the cards appear to the moment the user does ANYTHING. That span
 * is the only part of the partner's wait that belongs to the person rather than the
 * machine, and it is what makes reading load measurable at all — the existing wait
 * figure runs from the partner stopping and has the recognizer and the AI mixed into
 * it, so a slow model and a heavy reading task look identical in it.
 *
 * ⚠ THE CLOCK STOPS ON THE FIRST ACTION OF ANY KIND, not on a card tap (Ken). Tapping
 * an Express button, opening "In my own words", pressing a Command Bar button and
 * asking for different options all end the deliberation just as a card tap does. A
 * clock that only stopped on a card tap would systematically miss the turns where the
 * reading was heaviest — the ones where the user gave up and typed instead — and so
 * would report reading load as easier than it is, in exactly the cases that matter.
 *
 * One-shot per palette: only the FIRST action counts, so a user who taps a card and
 * then presses something else does not record two spans for one reading.
 */
let cardsShownAt = 0;
let decideTaken = false;

// Cards became visible. `kind` is 'ai' for generated suggestions, or the static set's
// name (opener / windDown / closing) — worth separating, because reading four
// generated sentences is a different task from reading four of your own goodbyes.
function noteCardsShown(cards, kind) {
    const list = cards || [];
    cardsShownAt = Date.now();
    decideTaken = false;
    let words = 0;
    for (const c of list) {
        if (c && typeof c.text === 'string') words += (c.text.trim().match(/\S+/g) || []).length;
    }
    metrics.paletteShown({ kind, cards: list.length, words });
}

// Stop the clock and report it, once. Returns the span in milliseconds, or null when
// no cards were showing or the span has already been taken for this palette.
function noteUserAction(kind, selectedIndex = null) {
    // ⚠ THE OUTCOME IS RECORDED HERE BECAUSE THIS IS ALREADY THE ONE PLACE EVERY
    // USER ACTION REPORTS ITSELF - eleven callers, each naming what it was. Writing
    // it at those eleven sites instead would mean the twelfth, added later, silently
    // records a rejected set with no reason attached, which is most of its value.
    //
    // Guarded by the same decideTaken flag as the clock: one outcome per set, and
    // whichever action came first is the one that ended it.
    if (cardsShownAt && !decideTaken) {
        storage.finalizeOffer({ outcome: kind, selectedIndex, shownMs: shownSpanMs() });
    }
    if (!cardsShownAt || decideTaken) return null;
    decideTaken = true;
    const ms = Date.now() - cardsShownAt;
    // A span over ten minutes is someone who walked away and came back, not a
    // reading time; recording it would wreck the median it feeds.
    if (ms < 0 || ms > 10 * 60 * 1000) return null;
    metrics.event(metrics.EV.DECIDE, { kind, ms });
    return ms;
}

// Show generated cards. Every path that puts AI suggestions in the response
// footprint goes through here so the clock and the offer count cannot drift apart —
// there are six such paths, and instrumenting them one at a time is how one gets
// missed.
/* Clearing the panel back to the empty reserved outlines.
 *
 * ⚠ IT GOES THROUGH HERE SO shownCards CANNOT GO STALE. That record is what the Wrap up
 * and Start conversation cancels put back, and calling ui.clearResponseOptions()
 * directly left it holding whatever was last SHOWN - so cancelling out of the openers
 * restored a palette from an earlier turn instead of the empty panel the user had been
 * looking at. Every path that empties the panel has to say so.
 */
function clearPalette() {
    // Emptied rather than replaced - the conversation ended, or the cards-per-category
    // setting changed under them. Recorded as its own outcome so it is not confused
    // with a set the other person talked over.
    if (storage.hasPendingOffer()) {
        storage.finalizeOffer({ outcome: 'cleared', shownMs: shownSpanMs() });
    }
    ui.clearResponseOptions();
    shownCards = { cards: [], kind: 'none' };
    // No cards, so no reading clock: the next action must not be timed from cards that
    // are gone (CR-132). After the finalize above, which still needs the span.
    cardsShownAt = 0;
    decideTaken = false;
    // No static set is on screen any more, so New N must not page one back (CR-029).
    // The per-kind offsets stay: paging continues where it left off within a conversation.
    currentStatic = { kind: null, full: [] };
    // A newer set held for a switch user belongs to a turn that is now over.
    switchAccess.dropHeldOptions();
    refreshLayoutMode();   // whether the drag handles belong on screen may have changed (CR-238)
}

/* The error box has replaced the cards (a request failed). The records must say so,
 * or the next action is filed against cards that are gone and Wrap up's cancel puts
 * them back over the error box (CR-021). */
function notePaletteReplacedByError() {
    if (storage.hasPendingOffer()) {
        storage.finalizeOffer({ outcome: 'error', shownMs: shownSpanMs() });
        metrics.paletteAbandoned('generation failed');
    }
    shownCards = { cards: [], kind: 'none' };
    cardsShownAt = 0;
    decideTaken = false;
}

function showPalette(cards, kind = 'ai') {
    ui.showResponses(cards, handleResponseSelected);
    // The one choke point every palette passes through, so remembering it here is the
    // only way to know what was on screen without every caller reporting it. Used by
    // the Wrap up toggle to put back exactly what it covered.
    shownCards = { cards, kind };
    // Just listening times each set from when it appeared, whatever brought it (a
    // pause, New 4, Reframe, a Context tap), so none is replaced before it can be read.
    if (justListening) jlShownAt = Date.now();
    // ⚠ ANY palette that is not the wind-down statements ends the wrap-up, so the latch
    // is cleared HERE rather than at each of the paths that can do it - speaking a
    // wind-down (which moves on to the goodbyes), the other person talking again, a
    // reframe, a regenerate. Clearing it at the call sites means the one path nobody
    // thought of leaves the button lit with nothing behind it. The cancel press clears
    // the backout itself BEFORE calling this, so restoring cannot re-trip it.
    if (kind !== 'windDown' && kind !== 'opener') overlayClearLatch();
    // ⚠ THE SET BEING REPLACED IS FINALIZED FIRST, and this is the case that made
    // recording offers worth building: a reprompt replaces a set with NO user action
    // at all, so nothing else in the app is in a position to say it happened. On one
    // real tester's twenty minutes that was 47% of every set she was ever shown.
    // Done here rather than at the call sites because there are eight of them and
    // instrumenting eight is how one gets missed.
    if (storage.hasPendingOffer()) {
        storage.finalizeOffer({ outcome: 'superseded', shownMs: shownSpanMs() });
    }
    // Only an AI set has a reading of what the other person was doing; the openers,
    // wind-downs and goodbyes are ours and were not written in answer to anything.
    const cls = kind === 'ai' ? engine.getSnapshot().lastClassification : null;
    storage.logOffer({ kind, options: cards, partnerAction: (cls && cls.partner_action) || null });
    noteCardsShown(cards, kind);
    switchAccess.optionsArrived();
}

// How long the set now going away had been on screen. Null when the clock was never
// started, and capped for the same reason noteUserAction caps: a span of hours is
// somebody who walked away, and recording it would wreck any median built on it.
function shownSpanMs() {
    if (!cardsShownAt) return null;
    const ms = Date.now() - cardsShownAt;
    return (ms < 0 || ms > 10 * 60 * 1000) ? null : ms;
}

// Render a predefined static palette (opener/windDown/closing), optionally
// advancing to the next page first (the Wind down re-press / New N "dip").
// `pin` holds entries that must ALWAYS be on screen: they take the last cells and
// are excluded from paging, so the paged window shrinks to fit around them. Used
// for the decline-the-closing card, which is useless if a page turn hides it.
function renderStaticPalette(kind, full, statusMsg, { advance = false, pin = [] } = {}) {
    const cap = conversationPaletteCap();
    const window = Math.max(1, cap - pin.length);
    if (advance && full.length > window) {
        staticOffsets[kind] = (staticOffsets[kind] + window) % full.length;
    }
    currentStatic = { kind, full: full || [], pin };
    const cards = [...pageWindow(currentStatic.full, staticOffsets[kind], window), ...pin];
    showPalette(cards, kind);
    if (statusMsg) ui.setStatus(statusMsg);
    // Openers or goodbyes on screen are a conversation in progress, so the layout's
    // drag handles leave; they were left showing over the buttons, where a tap on one
    // did nothing (CR-238).
    refreshLayoutMode();
}

// The "Actually, before you go —" card, offered when the PARTNER starts closing.
// Selecting it speaks the phrase and takes the floor like any other response, so
// the user holds the conversation open and can then say the thing itself.
//
// The wording is one of a LIST the user owns (Ken, August 29 2026). Only one is ever
// on screen, because the card is PINNED to a cell and the whole point of pinning it
// is that a page turn cannot take it away — so "New N" turns the goodbyes AND moves
// this card to the next wording, which is how every version stays reachable without
// the palette ever changing shape.
function declineClosingCard({ advance = false } = {}) {
    const text = fillText(advance ? controlPhrases.nextPhrase('declineClosing')
                                  : controlPhrases.pickPhrase('declineClosing'));
    if (!text) return [];
    return [{ slot: engine.SLOT.CLOSING_DECLINE, text, hint: text, priority: 2, latency: 'instant' }];
}

function resetStaticPaging() {
    staticOffsets.opener = 0;
    staticOffsets.windDown = 0;
    staticOffsets.closing = 0;
    currentStatic = { kind: null, full: [], pin: [] };
    overlayClearLatch();
    pendingNewConversation = false;
}

// Show a non-paged conversation palette (the Reframe-to-steer STATEMENT cards,
// which the LLM already returns capped). Clears the static-paging cursor so the
// "New N" button doesn't try to page an LLM result.
function showConversationPalette(palette, statusMsg) {
    currentStatic = { kind: null, full: [] };
    showPalette((palette || []).slice(0, conversationPaletteCap()));
    if (statusMsg) ui.setStatus(statusMsg);
}

// Start conversation — terminate the current one (clear window + cards), then
// open a fresh conversation in INITIATING mode with the openers.
/* Start conversation — put the openers up. A toggle, like Wrap up.
 *
 * ⚠ IT NO LONGER ENDS THE CURRENT CONVERSATION WHEN PRESSED. THE ENDING IS DEFERRED
 * TO THE MOMENT AN OPENER IS CHOSEN (Ken, August 26 2026), and without that this
 * button could not honestly be a toggle. Pressing it used to run the full teardown at
 * once: stop listening, commit whatever the other person had half-said, throw away the
 * speech buffer, clear the conversation from the screen, reset Partner and Feeling,
 * close the saved conversation file, reset the engine. Putting the cards back
 * afterwards would have shown a palette belonging to a conversation that no longer
 * existed - the screen looking recovered while the record underneath had already been
 * ended. That is a worse failure than the dead end it was meant to fix.
 *
 * So: press once, the openers appear and NOTHING else happens. Press again, the
 * previous cards return and nothing has changed. Choose an opener and only then is the
 * old conversation closed and the new one begun (see handleResponseSelected).
 *
 * Ken's reason for preferring this to simply disabling the button mid-conversation:
 * starting a new conversation part-way through a session is a legitimate thing to want
 * - you finish with one person and turn to another - so the fix must not remove it.
 */
function handleInitiate() {
    noteUserAction('start conversation');
    placeholders.stop();
    if (paletteOverlay && paletteOverlay.which === 'opener') {
        metrics.event(metrics.EV.COMMAND_BAR, { button: 'start conversation cancel' });
        overlayCancel();
        return;
    }
    metrics.event(metrics.EV.COMMAND_BAR, { button: 'start conversation' });
    // Nothing here ends anything, but a generation still in flight must not land on
    // top of the openers.
    generationToken++;
    overlayEnter('opener');
    // Is there actually a conversation to close when an opener is chosen? Openers on
    // screen are not one, and neither is Practice Mode on its own.
    pendingNewConversation = conversationHistory.length > 0 || isListening
        || !!currentPartnerText || !!heardPartnerText();
    // If a Partner is active, personalize the openers with their name ("Hi Tim,
    // have you got a minute?" instead of "Hey, got a minute?").
    const snap = engine.initiate({ partnerName: fillInValues().name });
    ui.showEngineState(snap);
    renderStaticPalette('opener', snap.palette, 'Pick an opener');
}

// Push the user's edited openers / wind-downs / closings into the engine (Hold on /
// Pardon? are read straight from the model at tap time). Called after load/sync and
// on every edit via the editor's onChange.
function applyControlPhrases() {
    const p = controlPhrases.getPhrases();
    // Drop blank rows (the editor allows a transient empty row) so no empty card
    // reaches the palette; setConversationPhrases ignores a fully-empty list and
    // keeps the defaults.
    const clean = (a) => (a || []).map((s) => s.trim()).filter(Boolean);

    // The active partner's own phrases go FIRST, then the global list (Ken, August
    // 7 2026: add rather than replace). So adding one starter for one person costs
    // nothing and loses nothing — page 1 of the palette is theirs, and paging
    // reaches the global set, since static palettes have paginated since v0.5.93.
    // Deduped case-insensitively so a phrase in both lists does not show twice.
    const mine = (activePartner && activePartner.personId)
        ? relationships.partnerPhrases(activePartner.personId)
        : { openers: [], windDowns: [], closings: [] };
    const merge = (theirs, global) => {
        const out = [];
        const seen = new Set();
        for (const s of [...clean(theirs), ...clean(global)]) {
            const k = s.toLowerCase();
            if (seen.has(k)) continue;
            seen.add(k);
            out.push(s);
        }
        return out;
    };

    engine.setConversationPhrases({
        // A practice scenario's own opening lines come first of all: they are about
        // this particular conversation, which neither list below can be.
        openers: merge([...practiceOpeners, ...clean(mine.openers)], p.openers),
        windDowns: merge(mine.windDowns, p.windDowns),
        closings: merge(mine.closings, p.closings),
        // The "let me try that again" repair card. Not merged with a partner's own
        // phrases the way the openers are -- there is nothing partner-specific about
        // admitting a turn came out wrong.
        retry: p.retry,
    });
}

// A persistent-control action spoke something AS the user - today "Repeat what I
// said" and "Ask them to repeat". Both carry content the conversation turns on: one
// is the user's own words again, the other a repair the partner answers. So they are
// recorded in the transcript + log (Ken). Not a palette pick, so index -1.
//
// "Hold on" used to come through here and no longer does (Ken, August 27 2026): it
// draws from the placeholder pool, and the app's own placeholders have never been
// recorded.
function logSpokenUserTurn(text, partnerRaw = newPartnerWords(heardPartnerText())) {
    if (!text) return;
    // A live partner turn must sit BEFORE this user turn in both the pane and the
    // transcript (Ken — they mirror). Write the partner's heard text to the
    // transcript (a no-op/overwrite if a pause already wrote it — it does NOT
    // finalize the turn, which the partner still holds), and promote it into the
    // pane history, before appending this user turn.
    if (partnerRaw) storage.logPartnerInterim({ rawTranscript: partnerRaw, partner: partnerStamp() });
    flushLivePartnerToHistory(partnerRaw);
    conversationHistory.push({ role: 'user', text });
    ui.renderConversation(conversationHistory);
    // 'control' -- these are OUR phrases (Hold on / Ask them to repeat / the user's
    // own last words re-spoken), never the user's own composition.
    storage.logUserResponse({ selectedText: text, spokenText: spokenFormFor(text), ttsUsed: tts.lastVoiceUsed(), selectedIndex: -1, allOptions: [], source: 'control' });
    // The user has said something, so whatever the other person says next is a new
    // turn with its own holding phrases ("Maximum per turn", Ken, November 13 2026).
    // A reply ends the turn through commitExchange instead; Hold on never comes here.
    placeholders.endTurn();
}

// Say again — re-speak the user's last utterance verbatim. Instant, no LLM.
async function handleSayAgain() {
    noteUserAction('say again');
    metrics.event(metrics.EV.COMMAND_BAR, { button: 'say again' });
    const text = engine.getLastUserUtterance();
    if (!text) { ui.setStatus('Nothing to repeat yet'); return; }
    // Abort placeholders instantly AND stop an in-flight generation from restarting
    // one (Ken) — without discarding the partner turn's response options.
    abortPlaceholders();
    ui.setStatus('Speaking...');
    if (!(await speakUserStatement(text))) return;
    logSpokenUserTurn(text);          // append to the transcript AFTER speaking (Ken)
    ui.setStatus(isListening ? 'Listening...' : 'Ready');
}

// Hold on — manually fire a floor-holding statement. Instant.
async function handleHoldOn() {
    noteUserAction('hold on');
    metrics.event(metrics.EV.COMMAND_BAR, { button: 'hold on' });
    abortPlaceholders();   // instant abort + no in-flight generation restart (options kept)
    // ⚠ THIS IS A PLACEHOLDER THE USER FIRES THEMSELVES, drawn from the same list the
    // app speaks from by itself and obeying the same no-repeat rule (Ken, comment 76).
    // It used to say one fixed phrase of its own, edited in a different place from the
    // automatic ones - two lists of holding phrases, maintained separately, saying the
    // same kind of thing. One list, edited on the Placeholders tab, is the whole point.
    //
    // Falls back to the old fixed phrase only if every pool has been emptied, because
    // the one outcome that is never acceptable is that the user pressed a button and
    // nothing was said.
    const text = placeholders.phraseOnDemand() || fillText(controlPhrases.getPhrases().holdOn);
    ui.setStatus('Speaking...');
    // ⚠ NOT RECORDED AS A TURN, and this follows from the phrase pool being shared
    // (Ken, August 27 2026). The ladder's own placeholders have never been written to
    // the conversation, so once "Hold on" started drawing from the SAME pool, logging
    // it meant the identical sentence appeared in the record when the user pressed a
    // button and vanished when the app said it by itself - a distinction the record
    // cannot support and nobody reading it back would want.
    //
    // What it buys, beyond consistency: a floor-holder carries no content, so keeping
    // it out of `conversationHistory` also keeps it out of the AI's context, where it
    // read as the user having already answered. "Say again" is unaffected either way -
    // it re-speaks the last utterance from the ENGINE, which this never set.
    //
    // Hence `announce: true`: with no transcript entry, the now-playing line is the
    // only place this speech is visible, and nothing the app says in the user's voice
    // may be invisible.
    if (!(await speakUserStatement(text, { announce: true }))) return;
    ui.setStatus(isListening ? 'Listening...' : 'Ready');
}

// "Ask them to repeat" (formerly "Pardon?") — the "I didn't catch what the partner
// said" control. The user shouldn't have to reason about sequence-stack mechanics,
// so this one action does what the misheard-partner case needs: it (1) asks the
// partner to repeat, and (2) pushes a repair sequence so the partner's re-speak
// resolves correctly against the original question. engine.pardon() dedups, so
// tapping it again before the re-speak doesn't stack a second repair.
//
// It does NOT throw away the partner's transcript (Ken, July 12 2026 — reverses the
// v0.5.32 "drop the last statement" behavior): what the partner already said is KEPT
// as its own committed turn. But their RE-SPEAK is a SEPARATE new turn AFTER our
// pardon statement — NOT appended to the earlier one (Ken, July 13 2026, refines the
// v0.5.87 "appends to it" behavior, which mis-merged two partner statements and put
// the re-speak before the pardon). The AI still sees everything as ordered turns.
async function handlePardon() {
    noteUserAction('ask them to repeat');
    metrics.event(metrics.EV.COMMAND_BAR, { button: 'ask them to repeat' });
    metrics.paletteAbandoned('pardon');
    // AT REST (Ken, October 9 2026): nothing heard and nothing said yet. The phrase is
    // still spoken - the other person may have spoken before Listen was on, which the
    // app cannot know - but it is not recorded and starts no conversation, so a stray
    // tap costs only the spoken phrase.
    if (!heardPartnerText() && conversationHistory.length === 0) {
        ui.setStatus('Speaking...');
        if (!(await speakUserStatement(fillText(controlPhrases.pickPhrase('pardon'))))) return;
        ui.setStatus(isListening ? 'Listening...' : 'Ready');
        return;
    }
    placeholders.stop();
    generationToken++;            // invalidate any in-flight generation on the garbled capture
    const snap = engine.pardon(); // push REPAIR* (dedups); floor → partner
    // Show what the partner already said, then commit it (via logSpokenUserTurn) and
    // speak the pardon.
    const kept = heardPartnerText();
    currentPartnerText = kept;
    ui.showEngineState(snap);
    updatePartnerLive(kept);
    clearPalette();
    // One of the user's own "ask them to repeat" phrases, never the same one twice
    // running (Settings → Commands).
    const text = fillText(controlPhrases.pickPhrase('pardon'));
    ui.setStatus('Speaking...');
    if (!(await speakUserStatement(text))) return;
    logSpokenUserTurn(text);          // commits the partner's kept turn, then the pardon after it
    // Finalize the partner's kept turn and RESET capture so their re-speak becomes a
    // fresh turn after this pardon — not appended to the earlier one.
    finalizePendingPartnerTurn();
    stt.resetTranscript();
    currentPartnerText = '';
    currentPartnerUncertain = null;
    pendingPartnerHistoryIdx = -1;
    filedPartnerText = '';
    ui.setTranscriptState('idle');
    ui.setStatus(isListening ? 'Listening...' : 'Ready');
}

// "Show me different options" — the user finds the offered palette not quite
// right and wants a fresh set for the SAME partner turn. Re-runs generation with
// the rejected options passed as `avoid`, then refreshes ONLY the palette
// (engine.refreshPalette) — the sequence stack / mode / floor are unchanged, so
// we deliberately do NOT re-ingest the classification (that would push a
// duplicate FPP). Whole-palette regenerate (not per-response) — see CLAUDE.md to-do.
async function handleRegenerate() {
    noteUserAction('regenerate');
    metrics.event(metrics.EV.REGENERATE, { kind: currentStatic.kind || 'ai' });
    // If a predefined static palette is showing (openers / wind-downs / closings),
    // "New N" dips to the next page of that set rather than calling the AI (Ken,
    // July 2026). Only pages when more cards are defined than fit; otherwise no-op.
    if (currentStatic.kind) {
        // The pinned card (the decline-the-closing one) stays in its cell across the
        // page turn — but it moves on to the next wording, since "New N" is the ask
        // for different words and this card is otherwise stuck on one phrase.
        const pin = (currentStatic.pin || []).length ? declineClosingCard({ advance: true })
                                                     : [];
        renderStaticPalette(currentStatic.kind, currentStatic.full, null,
            { advance: true, pin });
        return;
    }
    // During a "What?" the cards are the four ways to repeat; "different options"
    // means different wordings of those, not replies to "What?" (CR-040).
    if (engine.getMode() === engine.MODE.REPAIR_OF_SELF) {
        prefetchRepairOptions(++generationToken);
        return;
    }
    if (currentPartnerText && currentPartnerText !== lastIngestedPartnerText) {
        generateOptions(currentPartnerText);   // the newest words were never classified (CR-079)
        return;
    }
    // At a talk: four different answers to the same question, which still works after
    // one answer has been spoken (the question is kept in talkQuestion).
    if (activeTalk() && talkQuestion && lastPalette.length) {
        ui.setStatus('Getting different answers...');
        const prior = lastPalette.map((m) => m.text).filter(Boolean);
        if (await generateTalkAnswers(talkQuestion, { reason: 'regenerate', avoid: prior })) return;
    }
    // Considering a choice while the partner is still explaining another one: different
    // ways to say THAT, as "New N" means when their question is the latest thing said.
    if (!currentPartnerText && activeSteer.focusChoice && engine.openChoices().length) {
        await handleChoiceChip({ label: activeSteer.focusChoice },
            { avoid: lastPalette.map((m) => m.text).filter(Boolean) });
        return;
    }
    // Nothing from the other person to answer: the user has the floor. "New N" asks for
    // things they could say next (Ken, November 17 2026). It used to do nothing at all
    // here, with nothing on screen to say why, so a user who wanted to keep a
    // conversation going pressed it five times and gave up. With statements already up
    // (these, or ones steered from "In my own words", CR-134) it asks for a different set
    // in the same direction.
    if (!currentPartnerText) {
        if (tour) return;   // the button tour never calls the AI (practice-tour.js)
        const onScreen = activeSteer.lead !== null && lastPalette.length
            ? lastPalette.map((m) => m.text).filter(Boolean) : [];
        if (activeSteer.lead === null) activeSteer.lead = '';   // '' = no direction typed
        await suggestStatements({ reason: 'regenerate', avoid: onScreen });
        return;
    }
    if (!lastPalette.length) return;
    const token = ++generationToken;
    // The holding phrase is NOT touched (Ken, October 9 2026): asking for other options
    // says nothing aloud, and the floor still needs holding while the user waits.
    ui.setPaletteBusy(true);   // the cards showing may be replaced — say so (Ken)
    ui.setStatus('Getting different options...');

    const prior = lastPalette.map((m) => m.text).filter(Boolean);
    llm.setWorldviewBlock(worldview.buildBlock());
    llm.setExtraNames(worldview.extraNames());
    llm.setRelationshipsBlock(relationships.buildBlock());
    // Omit the place they are standing in — buildHereBlock already carries it, with
    // the framing that fits being present rather than the "places I go" framing.
    llm.setPlacesBlock(places.buildBlock(activePlace && activePlace.placeId));
    llm.setSituationBlock(buildSituationBlock());
    llm.setVoiceBlock(voiceBlockText());
    const history = requestHistory(currentPartnerText);

    try {
        // Carry this turn's steering through — otherwise "New N" silently discards
        // the choice the user tapped (or the guidance they typed) and comes back
        // with the unsteered palette.
        const result = await llm.generateResponses(history, engine.buildRequestContext(), { reason: 'regenerate',
            avoid: prior,
            perCategory: storage.loadResponsesPerCategory(),
            focusChoice: activeSteer.focusChoice || undefined,
            steer: activeSteer.steer || undefined,
        });
        if (token !== generationToken) return; // superseded
        const snap = engine.refreshPalette(result.responses);
        ui.showEngineState(snap);
        lastPalette = snap.palette;
        showPalette(snap.palette);
        ui.setStatus(activeSteer.focusChoice
            ? `More about "${activeSteer.focusChoice}"`
            : 'Select a response');
    } catch (err) {
        if (token !== generationToken) return;
        storage.logError('regenerate', err.message);
        notePaletteReplacedByError();
        ui.showResponseError(`Couldn't get new options: ${err.message}`, handleRegenerate);
        ui.setStatus(`Error: ${err.message}`);
    }
}

// Statements for the user to say on their own turn, when nothing from the other person
// is waiting to be answered. Uses the direction typed in "In my own words" when there
// was one (activeSteer.lead), otherwise just what would keep things going.
async function suggestStatements({ reason, avoid = [] }) {
    const direction = activeSteer.lead || '';
    const token = ++generationToken;
    ui.setPaletteBusy(true);   // the cards showing may be replaced - say so (Ken)
    ui.setStatus(direction ? 'Getting different statements...' : 'Finding things you could say...');
    llm.setWorldviewBlock(worldview.buildBlock());
    llm.setExtraNames(worldview.extraNames());
    llm.setRelationshipsBlock(relationships.buildBlock());
    llm.setPlacesBlock(places.buildBlock(activePlace && activePlace.placeId));
    llm.setSituationBlock(buildSituationBlock());
    llm.setVoiceBlock(voiceBlockText());
    try {
        const result = await llm.generateStatements(direction, conversationHistory,
            engine.buildRequestContext(), conversationPaletteCap(), { avoid, reason });
        if (token !== generationToken) return;
        const snap = engine.refreshPalette(result.responses);
        ui.showEngineState(snap);
        lastPalette = snap.palette;
        showConversationPalette(snap.palette, direction ? 'Pick a statement to steer things'
                                                        : 'Pick something to say');
    } catch (err) {
        if (token !== generationToken) return;
        storage.logError('regenerateLead', err.message);
        notePaletteReplacedByError();
        ui.showResponseError(`Couldn't get new statements: ${err.message}`, handleRegenerate);
        ui.setStatus(`Error: ${err.message}`);
    }
}

// "Reframe" — the second verb on the "In your own words" composer (Ken, June 21
// 2026). Instead of speaking the box text verbatim (Speak), hand it to the AI as
// steering/context and regenerate the suggested responses around it for the SAME
// partner turn. A *guided* regenerate: same engine.refreshPalette seam as
// handleRegenerate (stack / mode / floor untouched — we do NOT re-ingest the
// classification, which would push a duplicate FPP). One-shot: the steer applies
// to this regeneration only and the box is CLEARED on success, so an empty box
// reliably means "nothing pending" (a lingering value would read as a persistent
// steer — that sticky/conversation-goal version is deferred to the Goals
// subsystem). Guarded to an active partner turn with a palette, like regenerate.
// Drop this turn's steering. Called wherever the partner turn being steered ends
// or is replaced, so a steer can never leak into the next turn's options.
function clearTurnSteering() {
    activeSteer = { focusChoice: null, steer: null, lead: null };
}

// Set (or clear) the alternatives showing as Express Panel choice chips. Cheap
// no-op when nothing changed, since it re-renders the whole panel.
function setOfferedChoices(options) {
    const next = Array.isArray(options) ? options.filter(Boolean) : [];
    if (next.length === offeredChoices.length && next.every((o, i) => o === offeredChoices[i])) return;
    offeredChoices = next;
    if (next.length) resetExpressPaging();   // choices arriving put a paged panel back (CR-031)
    renderExpressPanel();
}

// Show the buttons for whatever the user still owes an answer to, or none. The engine
// decides what is owed (engine.js, "A QUESTION STAYS OPEN WHILE THE USER ASKS ABOUT IT").
function showOwedChoices() {
    setOfferedChoices(engine.openChoices());
    setOfferedRange(engine.openRange());
}

// Whether the choice buttons mean anything right now: a partner turn is waiting to be
// answered, or an earlier one is still owed while they explain something.
function choicesAreLive() {
    return !!currentPartnerText || !!engine.openChoices().length || !!engine.openRange();
}

// Set (or clear) the number the partner asked for. Same no-op-when-unchanged shape as
// the choices above, since it also re-renders the whole panel.
function setOfferedRange(range) {
    const same = (!range && !offeredRange)
        || (range && offeredRange && range.min === offeredRange.min && range.max === offeredRange.max);
    if (same) return;
    offeredRange = range || null;
    if (range) resetExpressPaging();   // as for choices (CR-031)
    renderExpressPanel();
}

// The number button's label lives in conversation-logic.js so the whole path from a
// model response to the words on the button can be exercised in one test.

// The user tapped the number button: open "In my own words" with the keyboard already
// on its number page. Deliberately NOT automatic on the partner's question — the
// keyboard covers the panel, and most people answer a scale in words. The button is
// there for the user who wants to be exact.
function handleRangeChip() {
    composerForNumber = true;
    openComposer({ page: 'symbols' });
}

// The user tapped a choice chip: they've decided on one of the partner's
// alternatives and want the responses built around it: three that choose it and one
// that asks about it (Ken, December 2 2026). This is a guided
// regenerate — the SAME seam Reframe uses (refreshPalette leaves the sequence
// stack, mode and floor untouched, so no duplicate FPP), with the picked
// alternative as the steer. The chips stay up: a second thought is one tap away.
//
// It also works while the partner is still explaining an earlier choice: the question
// they asked is what is being answered, so the request ends at that question.
async function handleChoiceChip(chip, { avoid = [] } = {}) {
    if (engine.getMode() === engine.MODE.REPAIR_OF_SELF) return;   // CR-040
    if (!currentPartnerText && speakingUserStatement) return;   // the answer is being spoken
    noteUserAction('choice chip');
    metrics.event(metrics.EV.CHOICE_CHIP);
    const pick = chip && chip.label;
    if (!pick || !choicesAreLive()) return;

    const token = ++generationToken;
    ui.setPaletteBusy(true);   // the cards showing may be replaced — say so (Ken)
    // The holding phrase is NOT touched (Ken, October 9 2026): a choice button says
    // nothing aloud, so the floor still needs holding while the new options arrive.
    activeSteer.focusChoice = pick;   // "New N" must keep answering with this choice
    renderExpressPanel();             // ...and the chip shows as chosen from this moment
    llm.setWorldviewBlock(worldview.buildBlock());
    llm.setExtraNames(worldview.extraNames());
    llm.setRelationshipsBlock(relationships.buildBlock());
    // Omit the place they are standing in — buildHereBlock already carries it, with
    // the framing that fits being present rather than the "places I go" framing.
    llm.setPlacesBlock(places.buildBlock(activePlace && activePlace.placeId));
    llm.setSituationBlock(buildSituationBlock());
    llm.setVoiceBlock(voiceBlockText());

    ui.setStatus(`Building responses around "${pick}"...`);
    const history = currentPartnerText
        ? requestHistory(currentPartnerText)
        : convLogic.historyToLastPartnerTurn(conversationHistory);
    if (!history.length) { ui.setPaletteBusy(false); return; }
    try {
        const result = await llm.generateResponses(history, engine.buildRequestContext(), { reason: 'choice chip',
            avoid,
            focusChoice: pick,
            steer: activeSteer.steer || undefined,   // a chip and a Reframe compose (CR-063)
            perCategory: storage.loadResponsesPerCategory(),
        });
        if (token !== generationToken) return;   // superseded (newer turn, or another chip)
        const snap = engine.refreshPalette(result.responses);
        ui.showEngineState(snap);
        lastPalette = snap.palette;
        currentStatic = { kind: null, full: [] };  // AI responses — New N regenerates, not pages
        showPalette(snap.palette);
        ui.setStatus(`Choose "${pick}", ask about it, or tap another choice`);
    } catch (err) {
        if (token !== generationToken) return;
        storage.logError('choiceChip', err.message, { partner: (currentPartnerText || '').slice(0, 200) });
        notePaletteReplacedByError();
        ui.showResponseError(`Couldn't build responses for "${pick}": ${err.message}`, () => handleChoiceChip(chip));
        ui.setStatus(`Error: ${err.message}`);
    }
}

async function handleReframe() {
    noteUserAction('reframe');
    metrics.event(metrics.EV.REFRAME);
    keyboard.acceptPendingGhost(); // fold a showing word-prediction ghost into the text first
    const steer = ui.getComposerText();
    // ⚠ THE WORDS THE USER TYPED TO STEER, not merely that they steered. This is the
    // user's own prose and it is the one thing in the file that says what they wanted
    // said when none of the cards said it - which makes it both the best voice evidence
    // the app collects and the sharpest statement of what the suggestions missed.
    // Recorded here rather than in either branch below, so reworking the cards and
    // leading with statements are both covered by one line.
    if (steer && steer.trim()) storage.logEvent('reframe', { text: steer.trim() });
    // Clicking any of the three buttons dismisses the modal (Ken). Capture the
    // steer first, then close.
    ui.clearComposer();
    closeComposer();
    // Reframe with an empty box is a cancel in all but name, so it behaves like one.
    if (!steer) { showHeldForComposer(); return; }

    /* ⚠ THE RACE, and it is decided by INTENT rather than by which answer arrives
     * last (Ken raised it, August 21 2026): the partner spoke again while the user was
     * typing, so a reprompt is in flight or already held, and now the user asks for a
     * reframe. Two answers are coming for the same turn.
     *
     * THE REFRAME WINS, always, and the reprompt is dropped. Three reasons:
     *   1. The user ASKED for it. A reframe is an explicit instruction about what they
     *      want to get across; a reprompt is the app refreshing on its own. Every other
     *      place in this app already resolves that the same way - a card tap, an
     *      Express phrase and opening the composer all supersede work in flight.
     *   2. NOTHING IS LOST BY DROPPING IT. Both are built from the same conversation
     *      history and the same `currentPartnerText`; the reframe adds the steer on
     *      top. So the reframe's context is a superset, never a different view - and
     *      if a newer checkpoint landed in between, the reframe is built on the newer
     *      text as well.
     *   3. ⚠ IF ARRIVAL ORDER DECIDED IT, a slow reframe could be silently overwritten
     *      by an automatic refresh landing after it. To the user that looks exactly
     *      like Reframe not working, and they would have no way to tell why. Deciding
     *      by intent makes the outcome the same however the timing falls.
     *
     * The in-flight case is already handled by the token bump below; this drops one
     * that had finished and was waiting for the cancel path. */
    // The held refresh's CHOICE buttons are still this turn's: Reframe wins over its
    // cards, not over what the partner offered (CR-135).
    if (heldForComposer) {
        setOfferedChoices(heldForComposer.offered || []);
        setOfferedRange(heldForComposer.range || null);
    }
    dropHeldForComposer();

    // A steer is the user saying the suggestion was wrong and how. Recorded so a
    // correction they keep having to repeat can become a standing preference
    // (Sounds Like Me, Phase 2). Gated on the per-conversation privacy choice: "Don't
    // save this conversation" has to mean this too, or the one thing the user typed
    // outlives the conversation they asked not to keep. Practice is left out: the
    // partner there is the AI in a role-play, and a request made to it is about the
    // scenario (October 6 2026). Who the user was talking to is kept with it, so About
    // Me can offer to keep the request for that person.
    if (storage.isConversationSaving() && !practiceMode) {
        voiceProfile.recordSteer(steer, {
            personId: (activePartner && activePartner.personId) || null,
            label: activePartner ? partnerLabel(activePartner) : null,
        });
    }

    const token = ++generationToken;
    // The holding phrase is NOT touched (Ken, October 9 2026): Reframe says nothing
    // aloud, so the floor still needs holding while the new options arrive.
    ui.setPaletteBusy(true);   // the cards showing may be replaced — say so (Ken)
    llm.setWorldviewBlock(worldview.buildBlock());
    llm.setExtraNames(worldview.extraNames());
    llm.setRelationshipsBlock(relationships.buildBlock());
    // Omit the place they are standing in — buildHereBlock already carries it, with
    // the framing that fits being present rather than the "places I go" framing.
    llm.setPlacesBlock(places.buildBlock(activePlace && activePlace.placeId));
    llm.setSituationBlock(buildSituationBlock());
    llm.setVoiceBlock(voiceBlockText());

    // Two modes on the one button, chosen by whether a partner turn is on the floor:
    //  • Partner turn active → rework the SUGGESTED RESPONSES around the steer (a
    //    guided regenerate — reply to the partner, taking the input into account).
    //  • No partner turn (the user just responded / holds the floor) → the user
    //    wants to LEAD: generate STATEMENTS that take the conversation where they
    //    want to go (Ken), not replies to a partner.
    // At a talk: the four answers again, shaped by what the user typed.
    if (activeTalk() && talkQuestion && lastPalette.length) {
        ui.setStatus('Reworking the answers with your input...');
        if (await generateTalkAnswers(talkQuestion, { token, reason: 'reframe', steer })) return;
    }

    if (currentPartnerText && lastPalette.length) {
        ui.setStatus('Reworking options with your input...');
        // Remember it for this turn so "New N" reworks the options with the same
        // guidance instead of discarding it (Ken). Still one-shot ACROSS turns —
        // it dies with the partner turn, and the box is cleared either way.
        activeSteer.steer = steer;
        const history = requestHistory(currentPartnerText);
        try {
            const result = await llm.generateResponses(history, engine.buildRequestContext(), { reason: 'reframe', steer, focusChoice: activeSteer.focusChoice || undefined, perCategory: storage.loadResponsesPerCategory() });
            if (token !== generationToken) return; // superseded
            const snap = engine.refreshPalette(result.responses);
            ui.showEngineState(snap);
            lastPalette = snap.palette;
            currentStatic = { kind: null, full: [] };  // AI responses — New N regenerates, not pages (CR-029)
            showPalette(snap.palette);
            ui.setStatus('Select a response');
        } catch (err) {
            if (token !== generationToken) return;
            storage.logError('reframe', err.message);
            notePaletteReplacedByError();
            ui.showResponseError(`Couldn't rework the options: ${err.message}`);
            ui.setStatus(`Error: ${err.message}`);
        }
        return;
    }

    // Lead mode: the user holds the floor and wants to steer.
    ui.setStatus('Finding statements to steer the conversation...');
    activeSteer.lead = steer;   // so "New N" can ask for different statements (CR-134)
    try {
        const result = await llm.generateStatements(steer, conversationHistory, engine.buildRequestContext(), conversationPaletteCap());
        if (token !== generationToken) return; // superseded
        const snap = engine.refreshPalette(result.responses);
        ui.showEngineState(snap);
        lastPalette = snap.palette;
        showConversationPalette(snap.palette, 'Pick a statement to steer things');
    } catch (err) {
        if (token !== generationToken) return;
        storage.logError('reframeLead', err.message);
        notePaletteReplacedByError();
        ui.showResponseError(`Couldn't get statements: ${err.message}`);
        ui.setStatus(`Error: ${err.message}`);
    }
}

// Wrap up — enter PRE-CLOSING and offer the WIND-DOWN statements (intent to end, not
// a goodbye). Selecting one auto-offers the closings.
//
// ⚠ IT IS A TOGGLE, AND THAT IS A SAFETY FIX RATHER THAN A CONVENIENCE (Ken, August 26
// 2026). Before this there was NO WAY BACK. The three exits were: speak a wind-down
// (which sabotages the conversation you were trying to stay in), End conversation
// (worse), or turn the microphone on and hope the other person says something — and in
// manual mode the mic is already off after you answered, so there may be nothing to
// hear. Ken: "If you accidently tap it (maybe you were trying tap a button on either
// side), it is impossible to cancel out of it." A stray tap on a keyguard-backed row of
// buttons is exactly the input this population produces, which is why the double-tap
// safeguard exists at all.
//
// The second press restores WHAT WAS ON SCREEN, not a recomputed guess — see
// shownCards, recorded at the single choke point every palette passes through.
//
// ⚠ PAGING MOVED TO "New N", which already pages a static palette. One button cannot
// both enter a mode and cycle it AND cancel it; the previous arrangement had the same
// press meaning "show me different goodbyes", so there was no press left over to mean
// "I did not mean to do this". Nothing is spoken by either press.
function handleWindDown() {
    noteUserAction('wrap up');
    placeholders.stop();
    if (paletteOverlay && paletteOverlay.which === 'wrapUp') {
        metrics.event(metrics.EV.COMMAND_BAR, { button: 'wrap up cancel' });
        overlayCancel();
        return;
    }
    metrics.event(metrics.EV.COMMAND_BAR, { button: 'wrap up' });
    // ⚠ WHAT CANCELLING CANNOT UNDO, stated so it is not mistaken for a bug: this
    // invalidates any generation still in flight, so if the other person had spoken and
    // suggestions were on their way, cancelling restores the cards that WERE showing
    // rather than the ones that would have arrived. Restoring what the user was looking
    // at is the promise; resurrecting an abandoned request is not.
    generationToken++;
    overlayEnter('wrapUp');
    const snap = engine.windDown();
    ui.showEngineState(snap);
    renderStaticPalette('windDown', snap.palette, 'Signal you\'d like to wrap up');
}

// End conversation — hard terminate (Ken, June 18 2026). Tears everything down
// and returns the engine to STANDBY: stop the placeholder ladder, cancel any speech,
// stop listening, invalidate in-flight generation, commit the partner's pending
// (uncommitted) turn to the log if they spoke without a reply (Ken, July 12 2026),
// clear the palette/transcript, and reset the engine (empty stack, floor OPEN). No
// danger-confirm card — it's the "hang up" control, and the conversation history is
// already logged exchange-by-exchange — but it always takes a second tap ("Press
// again"), for every user (tap-guard rule in initApp, Ken, November 13 2026).
async function handleEndConversation() {
    const wasPractice = practiceMode;
    // Exit Practice Mode BEFORE teardown so the paths (resumeOrIdle, stamps) revert
    // to real-conversation behavior.
    practiceMode = false;
    practiceScenario = null;
    practiceOpeners = [];
    // The session is over, so the tour is too — this is the ONLY place it is cleared
    // (see the note in terminateConversation for why it cannot be done there).
    tour = null;
    ui.setCoachLine(null);
    applyListenAvailability();   // back to a real conversation — Listen follows capture again
    await terminateConversation();
    // The practice partner's turn lit Listen without opening any source, so a paid
    // source has nothing to report on stopping and the button stayed lit (CR-030).
    if (wasPractice) { isListening = false; ui.setListenButtonState(false); }
    // Ending a conversation clears the situation influencers — the next person /
    // mood shouldn't inherit this conversation's Partner & Feeling selections.
    // (Done here, NOT in the shared terminateConversation, because Start
    // conversation reuses that and still needs the active Partner to personalize
    // its openers.)
    clearInfluencers();
    if (wasPractice) {
        // Practice is entered from Settings → Practice, so leaving it drops straight
        // back to the standard conversation screen (Ken, July 2026) — the mic-backed
        // conversation is ready to go, no start screen in between.
        ui.setStatus('Practice ended — back to a normal conversation');
        // The tour's last step IS this button, so its closing message can only be
        // said now: everything above has just cancelled speech and cleared the coach
        // line, which would have destroyed it had it been said at press time.
        if (tourFinishPending) announceTourFinished();
    } else {
        ui.setStatus('Conversation ended — tap Start conversation or Listen to begin again');
    }
}

// Clear the active Partner / Feeling toggles and refresh the panel so their
// selected rings drop.
//
// PLACE DELIBERATELY PERSISTS across End conversation (Ken, August 3 2026) — the
// v0.5.31 rule the other two follow does NOT extend to it, because the thing that
// rule is about does not apply. Partner and Feeling are properties OF the
// conversation: it ends, and the next person and mood are genuinely unknown. Where
// you are is a property of the ROOM, and ending a conversation does not move you —
// a café visit or a clinic waiting room is several conversations in one place, and
// clearing it would charge a re-tap for every one of them. Cleared only by tapping
// the place again, or by tapping a different one.
function clearInfluencers() {
    activePartner = null;
    activeFeeling = null;
    // Just listening ends with the conversation, like a partner. Set directly rather
    // than through setJustListening: the render below covers the panel, and logging an
    // event here would start a conversation record for one that has just ended.
    justListening = false;
    placeholders.setQuiet(false);
    resetJustListeningTiming();
    // Taking questions ends with the conversation (Ken, December 20 2026): a Q&A is one
    // conversation, just a structured one. Set directly, for the same reason as above.
    takingQuestions = false;
    // THE TOPIC STAYS ON, like a place (Ken, December 20 2026, reversing November 9).
    // It was cleared so a forgotten topic could not turn small talk into paragraph
    // answers; that now belongs to Taking questions, cleared just above. After a talk,
    // people come up to the speaker and the conversation is often still about it.
    // EVERY goal goes, whichever list it came from. A conversation goal is a property
    // OF the conversation by definition, so it cannot outlive it - which is also why
    // the general list is the only one of the three that survives a change of partner
    // or place: it belongs to this conversation rather than to who or where.
    activeGoals.clear();
    renderExpressPanel();
    // Drop the cleared partner's own starters and closings back out of the engine,
    // or the next conversation opens with the last person's phrases still on page 1.
    applyControlPhrases();
}

// The user is TAKING THE FLOOR with their own words — shared by the composer's
// Speak and by an Express Panel phrase. It behaves like selecting a response: terminates
// the partner's open turn (engine.selectResponse pops the partner FPP), stops
// recording, commits the exchange to history, and resumes listening iff
// auto-resume is armed. `historyText` is what's logged/displayed; `spokenText`
// is what TTS says (an Express Panel phrase may carry a distinct pronunciation form).
async function speakAsUserTurn(historyText, spokenText = historyText, source = 'composed') {
    wakeListeningAudio();   // inside the tap, before anything waits
    await preemptSound();   // a playing clip stops, and is recorded, first (CR-064)
    // Saying it their own way ends the deliberation just as a card tap does, and this
    // is the case worth catching: cards were on offer and the user went elsewhere.
    // Recorded as abandonment WITH its reading time, which is the pair that separates
    // "the suggestions missed" from "they had their own thing to say".
    noteUserAction(source === 'express' ? 'express' : 'composer');
    metrics.paletteAbandoned(source === 'express' ? 'express phrase' : 'own words');
    metrics.event(source === 'express' ? metrics.EV.EXPRESS_PHRASE : metrics.EV.COMPOSER_SPOKEN);
    placeholders.stop();
    generationToken++;            // invalidate any in-flight generation on the partner turn
    ui.setPaletteBusy(false);     // ...and stop saying the cards may change (Ken)
    // Does this statement OPEN the conversation? Captured BEFORE commitExchange
    // appends to the history below. Deliberately not storage.getConversationId(),
    // which stays null for the whole of a "Don't save this conversation" session and
    // would report every turn as an opening one.
    const opensConversation = conversationHistory.length === 0;
    // Capture the partner's speech BEFORE stopping the mic, so interrupting them
    // mid-utterance (an instant Express phrase / composed statement) still records
    // what they'd said up to the interruption (Ken).
    const raw = heardPartnerText();
    if (!practiceMode) stt.stopListening();   // no microphone in practice (CR-136)
    else { isListening = false; ui.setListenButtonState(false); }
    // Speaking IS a floor change, so the partner turn just captured is consumed.
    // stopListening() keeps the buffer, and with auto-resume off nothing else empties
    // it - so the next Listen tap took the "paused mid-turn" branch and glued their
    // old words onto whatever they said next (CR-003). Same as handleResponseSelected.
    if (!practiceMode) stt.resetTranscript();
    currentPartnerText = '';

    ui.setStatus('Speaking...');
    // At a talk the answers stay on screen until Listen is tapped (Ken, November 8 2026),
    // and a PAUSED answer must stay to be continued after a correction said here.
    const keepAnswers = activeTalk() && lastPalette.some((m) => qs.isAnswerSlot(m.slot));
    if (!keepAnswers) clearPalette();   // any AI palette shown is now stale
    if (!(await speakUserStatement(spokenText, { display: historyText }))) return;

    // Append to the transcript AFTER speaking (Ken); now-playing stays suppressed
    // during the speech, so there's no pre-text preview.
    engine.selectResponse({ text: historyText });
    ui.showEngineState(engine.getSnapshot());
    // Interruption: the partner's heard text is recorded verbatim, like every turn.
    // `source` reaches the record: without it every typed sentence and Express tap was
    // saved as 'control', so the voice harvest never learned from them (CR-005).
    await commitExchange(raw, historyText, -1, { spokenText, source });

    // The user has spoken and a reply is coming, so the mic has to be open to catch
    // it. Opening a conversation this way is the same act as selecting an opener, so
    // it arms the session exactly as that path does — see
    // conversation-logic.captureAfterUserSpeaks. (Ken, August 7 2026.)
    if (opensConversation) {
        manualListenArmed = true;
        noteConversationStarted();
    }
    const capture = convLogic.captureAfterUserSpeaks({
        opensConversation,
        armed: manualListenArmed,
        autoResume: autoResumeOn(),
    });
    // Practice Mode has no mic — "capturing" there means cueing the AI partner, and
    // practiceResumeOrIdle already gates that on the same setting, so route through
    // resumeOrIdle rather than calling startFreshListening (which would open a real
    // mic in a practice session).
    if (capture && !practiceMode) startFreshListening();
    else resumeOrIdle();
}

// --- "In my own words" modal (Rule 8) ---

// Open the modal: show the input box overlay over the reserved response
// footprint (base UI not blurred) and bring up the keyboard in the dock region.
function openComposer(opts = {}) {
    storage.logEvent('composer opened');
    // Opening the box stops the clock even if nothing is ever said from it — the user
    // has finished reading and decided against the cards at this moment, not at the
    // moment they finish typing, which can be a minute later.
    noteUserAction('composer');
    metrics.event(metrics.EV.COMPOSER_OPENED);
    // ⚠ THE REQUEST IS NO LONGER ABANDONED HERE (Ken, August 21 2026). It used to be
    // (`generationToken++`), which fixed the two things that actually go wrong — a
    // new set landing under the box, and a placeholder speaking while the user is
    // mid-sentence — by throwing the work away. On a cancel that left them looking
    // at cards older than what the partner had by then said, with the better set
    // paid for and gone.
    //
    // So the two problems are now solved directly: the render WAITS (composerOpen,
    // read in generateOptions), and the placeholder ladder is silenced through its
    // own mechanism rather than as a side effect of cancelling the generation.
    composerOpen = true;
    // ⚠ THE LADDER IS DELIBERATELY LEFT RUNNING (Ken, August 25 2026). abortPlaceholders()
    // was called here, which killed it outright the moment the box opened — and opening
    // the box is not an act of speaking or deciding, it is the user still choosing. The
    // three other callers of abortPlaceholders are Say again, Hold on and a choice chip,
    // every one of which is the user having ACTED; this one was the odd one out. Reading
    // the cards holds the floor with a phrase, and so does typing.
    ui.setPaletteBusy(false);
    ui.clearComposer();
    if (opts.text) ui.setComposerText(opts.text);
    ui.showComposerOverlay();
    // Summon the keyboard explicitly rather than relying on the textarea's
    // focusin side effect — that event can be swallowed (e.g. after an Express
    // phrase auto-resumes listening, or when the field already holds focus), so
    // the composer could open with no keyboard. showFor() is a no-op in physical
    // mode. (Ken, July 2026.)
    keyboard.showFor(document.getElementById('composerInput'), { page: opts.page });
    // Answering a number question: Enter speaks it, because a line break inside a
    // one-line answer means nothing and the Enter key is right beside the digits.
    // Scoped to this one surface and cleared in closeComposer.
    keyboard.setEnterAction(composerForNumber ? handleSpeakComposed : null);
    ui.setStatus(composerForNumber ? 'Type the number, then Enter' : 'Type your own words');
}

// Close the modal (Speak / Reframe / Cancel all do this): dismiss the input box
// AND the keyboard. The keyboard is dismissed explicitly — blurring the textarea
// alone won't reliably hide it, because Speak/Reframe/Cancel are "keep-open"
// controls (so their tap doesn't trip the focusout-hide before the handler runs).
function closeComposer() {
    composerOpen = false;
    composerForNumber = false;
    keyboard.setEnterAction(null);   // never leave Enter claimed past this surface
    ui.hideComposerOverlay();
    keyboard.hideKeyboard();
}

// Speak: say the composed text, take the floor + commit, then dismiss the modal.
async function handleSpeakComposed() {
    keyboard.acceptPendingGhost(); // fold a showing word-prediction ghost into the text first
    const text = ui.getComposerText();
    if (!text) { closeComposer(); return; }
    ui.clearComposer();
    closeComposer();
    // Speaking ends the turn, so anything a reprompt produced while they typed is
    // about to be irrelevant (Ken).
    dropHeldForComposer();
    await speakAsUserTurn(text);
}

/* A Command Bar button was pressed while "In my own words" was open (Ken, August 27
 * 2026). The box is dismissed exactly as Cancel dismisses it - nothing typed is
 * spoken, nothing is reframed - and the cards that were on the Response Panel come
 * back; then the button gets on with its own job.
 *
 * ⚠ THE BUTTON STILL RUNS. Swallowing the press would make every one of these a dead
 * tap that has to be made twice, which for Settings and End conversation means the
 * control appears broken at the moment it is most wanted. What "no action" rules out
 * is the COMPOSER acting, not the button.
 *
 * ⚠ RESTORE FIRST, THEN ACT, and the order is load-bearing rather than tidy: Wrap up
 * and Start conversation photograph whatever is on the Response Panel so their cancel
 * can put it back, so a set held during composition has to be showing before they
 * look. Dismissing afterwards would photograph the composer's empty footprint and the
 * backout would return to nothing.
 *
 * TWO BUTTONS ARE EXEMPT and are wired straight through: "Hold on" speaks a
 * floor-holding phrase - the very thing you want while you are still typing - and
 * "Don't save this conversation" is a toggle that touches neither the floor nor the
 * cards. Both leave the box open with the typing intact.
 */
function whileComposerClosed(handler) {
    return (...args) => {
        if (composerOpen) handleCancelComposed();
        return handler(...args);
    };
}

// Cancel: discard the box and dismiss the modal (no speech).
function handleCancelComposed() {
    // Opened and then thought better of it. Worth its own count: a composer opened
    // and abandoned is a user who could not say what they meant either way.
    metrics.event(metrics.EV.COMPOSER_CANCELLED);
    // ⚠ WITH THE TEXT THEY ABANDONED (Ken, September 10 2026: *"If we capture opening
    // the composer we should capture canceling and the reframe text"*). The words are
    // the point rather than the count: this is the user's OWN prose, which is the
    // scarcest and most valuable voice evidence in the app, and an abandoned attempt
    // says what they were trying to say when the cards could not say it.
    storage.logEvent('composer canceled', { text: ui.getComposerText() || '' });
    ui.clearComposer();
    closeComposer();
    // Nothing was said and the partner's turn is still live, so if the partner spoke
    // again while they were typing, those are the cards that belong on screen now.
    showHeldForComposer();
}

// --- Express Panel (base UI quick-speak + influencers, Rule 9) ---

// The Express Panel mirrors the SELECTED keyboard layout (so one keyguard
// overlays both): grab the layout rows for whichever dock is chosen and hand
// them to the renderer along with the item list. Re-called when the items, tap
// settings, dock, or layout changes.
function expressLayoutRows() {
    const dock = storage.loadKeyboardDock();
    const id = dock === 'side' ? storage.loadSideLayout() : storage.loadBottomLayout();
    return (LAYOUTS[id] && LAYOUTS[id].rows) || [];
}

// Is a conversation under way? Recovered from git in September 2026 - the note that
// stood here said to, and the draggable borders are the future feature it anticipated.
// It first gated tap-to-define (Ken, August 7 2026) and went dead when editing moved
// into Settings; it now gates dragging a border, for exactly the same reason. The
// predicate is the CONVERSATION, not the moment: a control that works at some points
// within a conversation and not others is less predictable than one simply unavailable
// for the duration, and predictability is worth more than reach here.
//
// Every term is cleared by terminateConversation(), which is what makes it go false
// again.
/*
 * A new version has taken over (CR-092). Reloading straight away would wipe a
 * conversation mid-sentence - an update check can land at any time, and a tablet left
 * running all day gets one from the browser itself. So the reload waits until nothing
 * is under way: no conversation, no composer, no open panel. It checks again every few
 * seconds, and at the end of every conversation.
 */
let updateWaitTimer = null;
function reloadForUpdateIfIdle() {
    // Also used when the audio could not be brought back without one (recoverStoppedAudio).
    if (!window.__aacUpdateReady && !audioNeedsReload) return;
    const busy = conversationInProgress() || composerOpen || !!document.querySelector('dialog[open]');
    if (!busy) { window.location.reload(); return; }
    if (!updateWaitTimer) updateWaitTimer = setInterval(reloadForUpdateIfIdle, 5000);
}
window.__aacReloadIfIdle = reloadForUpdateIfIdle;

function conversationInProgress() {
    return reviewUI.isActive()
        || practiceMode
        || isListening
        || stt.isOpening()
        // The user's statement is still being SPOKEN. Its turn reaches the history
        // only after the speech finishes, so an opening Express phrase left a window -
        // about as long as the utterance - where a conversation had visibly begun and
        // every term below was still false. (Found in verification, August 15 2026.)
        || speakingUserStatement
        || conversationHistory.length > 0
        || !!currentPartnerText
        || lastPalette.length > 0
        || !!currentStatic.kind;
}

// True while the panel is hosted inside the open Settings dialog (Express tab).
let expressPanelInSettings = false;

// Move the panel into, or back out of, the open Settings dialog. On the Express
// tab the user is looking straight at the panel they are editing, so it must be
// tappable; everywhere else it goes back to the dock.
function hostExpressPanel(inSettings) {
    resetExpressPaging();
    expressPanelInSettings = !!inSettings;
    // Hide-on-blur belongs to the Express tab ONLY. Set here because every tab switch
    // and every close path passes through this function; it used to be switched on
    // by the Express tab and left on by About Me and every close (CR-035).
    keyboard.setHideOnBlur(!!inSettings);
    ui.setExpressPanelHost(inSettings ? document.getElementById('settingsDialog') : null);
    // The single choke point for "the panel is no longer being edited": every path
    // that leaves the Express tab or closes Settings comes through here with false,
    // which is exactly the two clearing conditions Ken asked for. Clearing at the
    // individual close sites would have meant finding all six of them, and missing
    // one would strand a highlight on a cell nobody is editing.
    if (!inSettings) { expressEditor.stopPreview(); expressEditor.clearPicked(); }
    // Re-render even when there was no pick to clear: the cells' tap behaviour
    // differs between the two hosts (a tap here edits, in the dock it speaks), and
    // that is decided when the handler is bound. Without this the panel keeps the
    // handlers it was last drawn with, so a double-tap user arriving on the Express
    // tab still has to double-tap to select a phrase.
    renderExpressPanel();
}

/**
 * The user tapped an undefined cell IN SETTINGS: open the editor on THAT cell.
 *
 * Ken's reason for tap-to-define is that it makes position and content one
 * operation instead of two — the button is created where it will live, rather than
 * typed into a list and then walked up the order with the ↑ button. So the index of
 * the tapped cell is the whole point, and holding it open is what the 'empty' item
 * type exists for (see express-items.js): every cell before the tapped one gets an
 * empty placeholder, so the new button lands in the cell that was actually tapped.
 *
 * ONLY IN SETTINGS (Ken, August 15 2026). This SUPERSEDES the August 7 2026 rule,
 * which allowed it from the dock between conversations and blocked it only while a
 * conversation was under way. The conversation screen is the surface a non-speaking
 * user drives a live conversation from, a filled cell SPEAKS on tap, and this
 * population taps imprecisely — so a neighbouring cell that instead throws open a
 * full-screen editor is the wrong thing to have there at all, not merely at the
 * wrong moment. "You edit your buttons in Settings" is also a simpler thing to learn
 * than a rule about when the same tap does something different.
 */
function handleDefineCell(index) {
    // Belt and braces: outside Settings the cell is rendered with no handler at all,
    // so this cannot normally be reached.
    if (!expressPanelInSettings) return;

    // Which band owns this cell decides what defining it means, so the editor opens
    // on the right list rather than always on the phrases.
    const composed = composedPanel();
    const band = composed.bands[index];
    if (!band) return;

    const dialog = document.getElementById('settingsDialog');
    if (!dialog.open) openSettings();
    const tab = document.querySelector('#settingsTabs .settings-tab[data-tab="express"]');
    if (tab) activateSettingsTab(tab, false);   // renders the editor and hosts the panel
    // Which cell was tapped is the point (CR-065): the Always band takes the phrase in
    // that very position (first page only), and Flex goes to the situation on screen.
    const pos = composed.paging ? undefined
        : composed.bands.slice(0, index).filter((b) => b === band).length;
    expressEditor.addToBand(band, {
        fromCell: true,
        pos: band === 'always' ? pos : undefined,
        situation: {
            partnerId: activePartner ? (activePartner.personId || null) : null,
            placeId: activePlace ? (activePlace.placeId || null) : null,
        },
    });
}

// A tap on a DEFINED button while the panel is live in Settings edits it rather
// than acting on it. Speaking from the Settings panel would be audible to anyone in
// the room and is not a conversational turn; toggling a partner or place from an
// editing surface would change conversation state the user cannot see. Editing is
// what they are there for, and it is the half of "edit in place" that makes the
// panel a view of itself. Returns true when it handled the tap.
function editedInSettings(item) {
    if (!expressPanelInSettings) return false;
    expressEditor.focusItem(item && item.id);
    return true;
}

/**
 * Lay the user's three bands out over the cells of the chosen keyboard layout.
 *
 * The renderer still receives ONE ordered list — bands change what goes in a cell,
 * never where the cells are — plus a parallel list saying which band each cell is in,
 * which is all it needs to pick the background. The grid is untouched, so a keyguard
 * cut for this layout still fits whatever the band sizes are.
 */
/**
 * What to CALL the person a partner button stands for.
 *
 * Answered from About Me every time rather than from a copy kept on the button, so a
 * name changed there is right everywhere at once (Ken, August 25 2026 - he removed the
 * second box that used to ask for it here). The stored `name` is the fallback for a
 * button whose person is not in the graph: an old free-typed one, or somebody since
 * removed, where a blank button would be worse than a stale word.
 */
function partnerLabel(item) {
    if (!item) return '';
    return relationships.displayName(item.personId, item.nickname || item.name);
}

// The values the fill-ins take right now (fill-ins.js, Ken, October 9 2026): the
// person selected, as the user calls them.
function fillInValues() {
    // A group (an audience) has no name to greet: "Hi {name}" becomes "Hi".
    return { name: partnerIsGroup() ? '' : partnerLabel(activePartner) };
}

// Is the partner switched on a group, such as an audience, rather than one person?
function partnerIsGroup() {
    const id = activePartner && activePartner.personId;
    const p = id ? relationships.getPerson(id) : null;
    return !!(p && p.group);
}
function fillText(text) { return fillIns.fillIn(text, fillInValues()); }

/**
 * THE CONVERSATION GOALS ON OFFER RIGHT NOW - three ranked sources, most specific
 * first, exactly as the Flex band's phrases are filled (Ken, September 10 2026:
 * "build the goal layer").
 *
 *   1. THIS PERSON   what the user wants from knowing them, from About Me -> People
 *   2. THIS PLACE    what they come here to do, from My Places
 *   3. ANYONE        the general list, from About Me -> Goals
 *
 * ⚠ WHY THE PERSON AND THE PLACE SUPPLY DIFFERENT GOALS RATHER THAN COMPETING (Ken +
 * Claude, August 5 2026, and it is the point that makes three sources coherent rather
 * than redundant). Talking to your sister, the goal comes from her and the setting is
 * incidental. At a pharmacy the other person is often a stranger you will never see
 * again, and the goal comes from what the place is FOR. The place decides the goal
 * precisely when it decides the partner's ROLE rather than their IDENTITY - which is
 * this project's own founding distinction, transactional against interactional talk.
 * So the pharmacist you happen to know contributes BOTH: their goals and the
 * pharmacy's, in that order. A "person outranks place" precedence rule is the obvious
 * first answer and is wrong for exactly that case.
 *
 * ⚠ AND THE THIRD SOURCE IS THE ONE THAT CANNOT BE INFERRED, which is why it exists
 * at all: what the user came to THIS conversation to do. Without it a goal button
 * could only appear for somebody already in About Me, leaving the transactional half
 * of their life - the half this app was built to widen - with no way to say what the
 * exchange is for.
 *
 * Read fresh on every render rather than copied onto the panel, so a goal added,
 * reordered or removed in About Me is right on the panel at once. A goal in two lists
 * is shown ONCE, at its best position, and keeps the MORE SPECIFIC source: the panel
 * is short of positions, and a goal lit as this person's should expire with them.
 */
function goalButtons(partner = activePartner, place = activePlace) {
    const out = [];
    const seen = new Set();
    const take = (list, source) => {
        for (const item of goalItems(list)) {
            if (seen.has(item.id)) continue;
            seen.add(item.id);
            out.push({ ...item, source });
        }
    };
    // A free-typed partner button has no personId, so it has no edge to keep a goal
    // on - it contributes nothing rather than falling back to somebody else's list.
    if (partner && partner.personId) {
        take(relationships.getPartnerProfile(partner.personId).goals, 'partner');
    }
    if (place && place.placeId) {
        const here = places.getPlace(place.placeId);
        take(here && here.goals, 'place');
    }
    take(relationships.getGeneralGoals(), 'general');
    return out;
}

/**
 * Drop the goals that belonged to a source the user has just changed.
 *
 * Called on a partner or place change rather than clearing everything, because a
 * general goal was never about who or where - taking it away because the user
 * corrected which place they are at would discard the one goal they set deliberately
 * for this conversation.
 */
function dropGoalsFrom(source) {
    for (const [key, from] of [...activeGoals]) if (from === source) activeGoals.delete(key);
}

/*
 * WHICH BAND THE MORE BUTTON HAS PAGED, AND HOW FAR (Ken, September 14 2026).
 * { band, page } or null. Page 0 is the panel as it normally is, so null and page 0
 * mean the same thing. It is not saved anywhere: a fresh launch starts on the first set.
 *
 * WHAT PUTS IT BACK: tapping Close, and tapping ANY other button in the app except
 * "Hold on" (Ken). Choices arriving from the partner put it back too, because they
 * cover the Context band's More button. Opening or closing Settings does as well, so
 * the set being edited and the set used in conversation cannot leak into each other.
 */
let expressPaging = null;

/* A lit partner, place or feeling holds the button it came from. When that button is
 * edited or deleted in Settings, swap in the edited one or switch the influencer off -
 * otherwise the AI went on being told the old person or place, and a deleted place
 * (which survives End conversation) could never be switched off at all (CR-032).
 * The practice partner has no button and is left alone. */
function reconcileInfluencers() {
    const items = expressPanel.allItems();
    const find = (a) => (a ? items.find((x) => x && x.id === a.id) || null : null);
    if (activePartner && !String(activePartner.id || '').startsWith('practice:')) {
        const now = find(activePartner);
        if (!now) { activePartner = null; dropGoalsFrom('partner'); applyControlPhrases(); }
        else if (now !== activePartner) {
            const moved = now.personId !== activePartner.personId;
            activePartner = now;
            if (moved) { dropGoalsFrom('partner'); applyControlPhrases(); }
        }
    }
    if (activePlace) {
        const now = find(activePlace);
        if (!now) { activePlace = null; dropGoalsFrom('place'); }
        else { if (now.placeId !== activePlace.placeId) dropGoalsFrom('place'); activePlace = now; }
    }
    if (activeFeeling) activeFeeling = find(activeFeeling);
    if (activeTopic) activeTopic = find(activeTopic);
    syncTopicDocs().catch(() => { /* next request tries again */ });
}

// An Always-band button leaves the panel on whatever page it is showing (Ken, October 6
// 2026). Other buttons still put it back.
function isAlwaysItem(item) {
    const always = expressPanel.getModel().always || [];
    return !!item && always.some((x) => x && x.id === item.id);
}

function resetExpressPaging() {
    if (!expressPaging) return false;
    expressPaging = null;
    return true;
}

function handleExpressMore(m) {
    if (!m) return;
    if (m.label === 'Close') expressPaging = null;
    else if (expressPaging && expressPaging.band === m.band) expressPaging = { band: m.band, page: expressPaging.page + 1 };
    else expressPaging = { band: m.band, page: 1 };
    renderExpressPanel();
}

// `ctx` replaces the live partner, place, feeling and goals - Conversation Review draws
// the panel as the user now says it should have been, without touching the live state.
function composedPanel(ctx = null) {
    const partner = ctx ? ctx.partner : activePartner;
    const place = ctx ? ctx.place : activePlace;
    const feeling = ctx ? ctx.feeling : activeFeeling;
    const goalKeys = ctx ? (ctx.goalIds || []) : [...activeGoals.keys()];
    const composed = expressBands.composePanel(expressLayoutRows(), expressPanel.getModel(), {
        partnerId: partner ? (partner.personId || partner.id) : null,
        placeId: place ? (place.placeId || place.id) : null,
        topicId: !ctx && activeTopic ? (activeTopic.topicId || null) : null,
        goals: goalButtons(partner, place),
        // Switched-on buttons go to the front of their band so they are always in view,
        // and back to their own place when switched off (Ken, September 14 2026).
        litIds: [
            partner && partner.id,
            place && place.id,
            !ctx && activeTopic && activeTopic.id,
            feeling && feeling.id,
            !ctx && justListening && listeningButtonId(),
            !ctx && takingQuestions && takingQuestionsButtonId(),
            ...goalKeys,
        ].filter(Boolean),
        paging: expressPaging ? { ...expressPaging, scope: storage.loadExpressMoreScope() } : null,
    });
    // Keep the request in step with what could actually be shown - a band that shrank or
    // a list that got shorter must not leave a page nothing can draw.
    if (expressPaging) {
        expressPaging = composed.paging ? { band: composed.paging.band, page: composed.paging.page } : null;
    }
    // Resolve each partner button's face HERE, on the way to the renderer, because the
    // renderer is deliberately ignorant of the relationship graph and must stay so.
    // This is also what carries the answer to the toggle handler, since the item the
    // user taps is one of these.
    // A place's name is resolved the same way (CR-248): it was stored when the button
    // was made, so renaming the place in My Places never reached the button, the
    // status line or the saved conversation. The stored name stays the fallback for a
    // place since deleted.
    composed.items = composed.items.map((item) => (item && item.type === 'partner'
        ? { ...item, label: partnerLabel(item) }
        : item && item.type === 'place'
            ? { ...item, name: placeLabel(item) }
            : item && item.type === 'topic'
                ? { ...item, name: topicLabel(item) }
                : item));
    return composed;
}

function rowsMode() {
    return expressPanel.getModel().sizes.shape === expressBands.SHAPE.ROWS;
}

/**
 * Put the band numbers back on screen and say what they came out as. The number the
 * user types is a request; what the panel can actually give them depends on the grid,
 * so the status line reports the answer rather than leaving them to count buttons.
 */
function reflectBandSizes() {
    const sizes = expressPanel.getModel().sizes;
    const rows = rowsMode();
    const ctxIn = document.getElementById('bandContextInput');
    const flexIn = document.getElementById('bandFlexInput');
    const shapeSel = document.getElementById('bandShapeSelect');
    const markSel = document.getElementById('contextMarkSelect');
    if (!ctxIn || !flexIn || !shapeSel || !markSel) return;
    ctxIn.value = rows ? sizes.contextRows : sizes.context;
    ctxIn.min = rows ? 1 : expressBands.CONTEXT_FLOOR;
    flexIn.value = rows ? sizes.flexRows : sizes.flex;
    shapeSel.value = sizes.shape;
    markSel.value = storage.loadContextMark();
    const composed = composedPanel();
    const unit = rows ? 'rows' : 'buttons';
    const bits = [
        `Always ${composed.counts.always}, Context ${composed.counts.context}, Flex ${composed.counts.flex} buttons (set in ${unit}).`,
    ];
    if (composed.unreachable.always) {
        bits.push(`${composed.unreachable.always} Always phrase(s) have nowhere to go and are not showing.`);
    }
    if (composed.unreachable.context) {
        bits.push(`${composed.unreachable.context} Context button(s) do not fit.`);
    }
    if (composed.unreachable.goals) {
        // The shipped default has no Flex band at all, so this is what a user sees
        // the first time they record a goal - which is the honest answer rather than
        // growing the band for them (Ken, September 10 2026: leave it as is).
        bits.push(`${composed.unreachable.goals} goal button(s) have no room in the Flex band.`);
    }
    for (const [band, name] of [['always', 'Always'], ['context', 'Context'], ['flex', 'Flex']]) {
        const n = composed.behindMore[band];
        if (n) bits.push(`${n} ${name} button(s) are reached with the More button.`);
    }
    const scopeSel = document.getElementById('moreScopeSelect');
    if (scopeSel) scopeSel.value = storage.loadExpressMoreScope();
    const status = document.getElementById('bandSizeStatus');
    if (status) status.textContent = bits.join(' ');
}

function renderExpressPanel() {
    // While a conversation is being reviewed the panel MARKS rather than speaks, and
    // review decides what is lit. Every path that redraws the panel comes through here,
    // so none of them can put the live panel back under a review by accident.
    if (reviewUI.isActive()) { reviewUI.refreshPanel(); return; }
    drawExpressPanel(null);
}

// The Express Panel as Conversation Review draws it: the same cells, with taps routed
// to review's handlers and nothing spoken. Returns what was drawn, so review can tell
// which band a tapped phrase sat in.
function drawReviewPanel(r) {
    applyButtonSizing();
    const ctx = { partner: r.partner, place: r.place, feeling: r.feeling, goalIds: r.goalIds };
    // A button the turn is about must be ON SCREEN, even when it sits behind More (Ken,
    // October 1 2026): "you tapped Thank you" with Thank you on another page tells the
    // user nothing. `reveal` lists the ids in order of preference.
    if (Array.isArray(r.reveal)) revealOnPanel(ctx, r.reveal.filter((t) => t && (t.id || t.text)));
    const composed = composedPanel(ctx);
    primeExpressAudio(composed.items);
    ui.renderExpressPanel(expressLayoutRows(), composed.items, {
        moreCells: composed.more,
        onMore: (m) => { if (r.onMore) r.onMore(m); handleExpressMore(m); },
        playingAudioId: null,
        onPlayAudio: r.onAudio,
        bands: composed.bands,
        choiceSlots: composed.choiceSlots,
        categories: expressItems.CATEGORIES,
        influencerColors: expressItems.INFLUENCER_COLORS,
        choiceChips: [],
        choiceColor: expressItems.CHOICE_COLOR,
        activeChoice: null,
        activePartnerId: r.partner ? r.partner.id : null,
        activeGoalIds: r.goalIds || [],
        onToggleGoal: r.onToggleGoal,
        activeFeelingId: r.feeling ? r.feeling.id : null,
        activePlaceId: r.place ? r.place.id : null,
        onSpeak: r.onPhrase,
        onTogglePartner: r.onTogglePartner,
        onToggleFeeling: r.onToggleFeeling,
        onTogglePlace: r.onTogglePlace,
        onInMyOwnWords: r.onInMyOwnWords,
        onDefineCell: null,
        pickedId: null,
        contextMark: storage.loadContextMark(),
        reviewMarks: r.reviewMarks,
    });
    return composed;
}

// Turn to the page that shows the first of `targets` that can be shown. Each target is
// { id, text }: a phrase is found by its id, or by its words when the same phrase appears
// in more than one list. Leaves the page as it was when none of them can be found -
// which is the case for a button deleted since the conversation (Ken, October 1 2026).
function revealOnPanel(ctx, targets) {
    const norm = (t) => String(t || '').trim().toLowerCase();
    const shows = (c, t) => c.items.some((it) => it && (it.id === t.id || (t.text && norm(it.text) === norm(t.text))));
    const before = expressPaging;
    for (const id of targets) {
        if (shows(composedPanel(ctx), id)) return;
        for (const band of Object.values(expressBands.BAND)) {
            for (let page = 1; page < 100; page++) {
                expressPaging = { band, page };
                const c = composedPanel(ctx);
                if (!c.paging || c.paging.band !== band || c.paging.page !== page) break;
                if (shows(c, id)) return;
            }
        }
        expressPaging = before;
    }
}

function drawExpressPanel() {
    applyButtonSizing();   // the active layout may have changed → refresh --kbd-rows/--kbd-cols
    // The partner's choices cover the Context band's More button, so a paged panel goes
    // back to its first set the moment they arrive (Ken, September 14 2026) - in
    // setOfferedChoices / setOfferedRange. Here only a page that would sit UNDER the
    // choices is refused; resetting every page on every draw made the Always and Flex
    // bands' More a dead tap while choices were showing (CR-031).
    if (choicesAreLive() && (offeredChoices.length || offeredRange) && expressPaging
        && (expressPaging.band === expressBands.BAND.CONTEXT || storage.loadExpressMoreScope() === 'panel')) {
        resetExpressPaging();
    }
    // At a talk, the "What do you mean by...?" buttons lie over the end of the Flex band.
    const composed = expressBands.overlayFlexEnd(composedPanel(), clarifyButtons());
    primeExpressAudio(composed.items);
    ui.renderExpressPanel(expressLayoutRows(), composed.items, {
        fillText: expressPanelInSettings ? undefined : (t) => fillText(t),
        moreCells: composed.more,
        onMore: handleExpressMore,
        playingAudioId: audioPlayer ? audioPlayer.item.id : null,
        onPlayAudio: handlePlayAudioItem,
        // One background color per band, so which band a button is in is readable at a
        // glance without reading the button (Ken, August 22 2026). This replaces the
        // per-phrase color the user used to pick: color now carries a meaning.
        bands: composed.bands,
        choiceSlots: composed.choiceSlots,
        categories: expressItems.CATEGORIES,
        influencerColors: expressItems.INFLUENCER_COLORS,
        // The alternatives the partner just offered. They take the LAST cells of the
        // panel while the closed set is on the table (Ken, August 22 2026) — see
        // chipStartIndex. Nothing is reserved for them: at rest those cells hold
        // whatever they normally hold, and the chips cover them for one turn.
        // Gated on their question still being open (choicesAreLive): a chip steers a
        // response TO it, so once it's answered the chips must not linger. Belt and
        // braces with the explicit clears at each turn boundary — any path that
        // ends a turn without clearing still can't leave a dead chip on screen.
        // Capped so a long list can't push most of the phrase panel off the end.
        choiceChips: (choicesAreLive()
            ? offeredChoices.slice(0, storage.loadChoiceChipMax()).map((label) => ({ label }))
                // The number button rides the same mechanism and the same promise —
                // it does not speak. Only ever one, and never alongside choices,
                // because the model is told to set one or the other, not both.
                .concat(offeredRange ? [{ label: convLogic.rangeLabel(offeredRange), range: true }] : [])
            : []),
        choiceColor: expressItems.CHOICE_COLOR,
        onChoiceChip: (chip) => (chip && chip.range ? handleRangeChip() : handleChoiceChip(chip)),
        // Derived at render time from the live steering, so the selected chip is
        // correct on every path — the chip tap, a "New N" that re-sends it, and the
        // turn boundaries where clearTurnSteering drops it.
        activeChoice: activeSteer.focusChoice,
        activePartnerId: activePartner ? activePartner.id : null,
        // Which goals are in force. Derived from the live set on every render, so a
        // lit button cannot disagree with what is actually being sent to the AI -
        // the same reasoning as activeChoice above.
        activeGoalIds: [...activeGoals.keys()],
        onToggleGoal: handleToggleGoal,
        activeFeelingId: activeFeeling ? activeFeeling.id : null,
        activePlaceId: activePlace ? activePlace.id : null,
        activeTopicId: activeTopic ? activeTopic.id : null,
        justListening,
        onToggleListening: handleToggleListening,
        takingQuestions,
        onToggleQuestions: handleToggleQuestions,
        onSpeak: handleSpeakExpressItem,
        onTogglePartner: handleTogglePartner,
        onToggleFeeling: handleToggleFeeling,
        onTogglePlace: handleTogglePlace,
        onToggleTopic: handleToggleTopic,
        onInMyOwnWords: openComposer,
        // Wired only in Settings, which is the only place buttons are edited (Ken).
        // Safe to decide at render time now that hostExpressPanel always re-renders:
        // the panel cannot change host without this being re-evaluated.
        onDefineCell: expressPanelInSettings ? handleDefineCell : null,
        // Only meaningful while the panel is hosted in Settings; elsewhere the editor
        // has cleared it, so this is null and no cell is marked.
        pickedId: expressEditor.getPickedId(),
        // How the three kinds of Context button are told apart inside their shared
        // background. Four candidates ship as a setting because there is no best
        // answer - only the person looking at the panel every day can settle it.
        contextMark: storage.loadContextMark(),
    });
}

// Build the per-turn SITUATION text for generation from the active influencers:
// who the user is talking with (Partner) and how they feel (Feeling). Empty when
// neither is active. The relationships block + nickname rule handle a Partner who
// is also a known person; this just adds "you're talking with them right now".
/**
 * How the user SOUNDS, for the system prompt (Sounds Like Me, Phase 0).
 *
 * Composed here rather than inside voice.js because half of it comes from the
 * Express Panel, and ONLY the items the user actually wrote may be used: seeding it
 * from our shipped defaults would tell the model that this person's characteristic
 * vocabulary is "Yes", "No" and "Thank you". That is what the provenance field on
 * each item is for — see express-items.js.
 */
function voiceBlockText() {
    const idiom = expressPanel.userAuthoredItems()
        .filter((it) => it.type === 'phrase' && it.text)
        .map((it) => it.text);
    return voiceProfile.buildBlock(idiom);
}

function buildSituationBlock() {
    const lines = [];
    // Practice Mode: the response-generation call goes through the normal path and
    // otherwise has NO idea it's a role-play — so ground it in the scenario, or it
    // suggests responses that don't fit the setting (e.g. root beer at a coffee
    // shop). The partner-authoring call already gets the full persona; this grounds
    // the USER's suggested responses to the same setting.
    if (practiceMode && practiceScenario) {
        lines.push(`This is a PRACTICE role-play. The situation is: ${practiceScenario.title} (${practiceScenario.register}). Keep every suggested response realistic and appropriate to THIS setting — only refer to things that would actually make sense here.`);
        // The user's own details and the partner's mood, from a scenario they made their
        // own. Empty for a plain built-in, so those behave exactly as before.
        const mine = practiceLibrary.buildUserSideBlock(practiceScenario);
        if (mine) lines.push(mine);
    }
    // WHO the user is talking to — the stand-in for the Phase-2 face/voice
    // recognition we do not have yet. Like the place button this is situational
    // awareness, NOT framing: it names the person being spoken TO, and must not be
    // read as "the user wants to talk about this person" (that is what Reframe is
    // for). Ken, August 5 2026.
    if (activePartner) {
        const label = partnerLabel(activePartner);
        if (label && partnerIsGroup()) {
            // An audience (Ken, November 9 2026): spoken to as a group, never addressed
            // by the entry's name as though it were one person.
            lines.push(`The user is speaking to a group: ${label}. It is who is listening, not a topic to raise. Speak to them as a group, and never address them by that name as if it were one person.`);
        } else if (label) lines.push(`You are currently talking with ${label} — ${label} is the person being spoken TO, not a topic to raise. When you address or refer to them, use "${label}".`);
        // How the user speaks WITH this particular person (Phase 3). Only for a
        // partner who is a real node in the graph — a free-typed Express Panel
        // partner has no edge to carry a profile — and only when they have one, so
        // an unedited person adds nothing.
        if (activePartner.personId) {
            const how = relationships.buildPartnerBlock(activePartner.personId, label);
            if (how) lines.push(how);
            // Instructions that stand for this person only: kept for them in About Me,
            // or asked for repeatedly only with them. Here rather than in the voice
            // block because that block is cached and the same for every partner
            // (October 6 2026).
            // Their own rewrites from Conversation Review, with this person only.
            const rewrites = voiceProfile.buildReviewBlock(label, voiceProfile.reviewPairsFor(activePartner.personId));
            if (rewrites) lines.push(rewrites);
            const mine = voiceProfile.instructionsFor(activePartner.personId);
            if (mine.length) {
                lines.push(`When talking with ${label || 'this person'}, this user has asked you to keep to these instructions: ${mine.join('; ')}`);
            }
        }
    }
    // WHAT THE USER IS AIMING FOR in this exchange - the goals they have switched on
    // for this person, in their own order of importance (Ken, September 10 2026).
    //
    // ⚠ THIS IS NOT A DUPLICATE OF THE STANDING GOALS in buildPartnerBlock, and the
    // difference is the whole point of the buttons. That block says what the user
    // wants from the relationship over TIME; this says which of those they are
    // pursuing RIGHT NOW, so a person with four recorded goals is not asking the AI
    // to weigh all four in every exchange.
    //
    // ⚠ AND THE GUARD IS REPEATED HERE ON PURPOSE, not left to the standing block.
    // A goal is a reason to choose warmer or plainer wording and a catastrophe read
    // as a subject to raise: "repair things between us" turned into an opening line
    // is the failure this sentence exists to prevent. The standing block carries its
    // own copy for its own text; neither is redundant.
    const goalsNow = goalButtons().filter((g) => activeGoals.has(g.id));
    if (goalsNow.length) {
        const list = goalsNow.length === 1
            ? goalsNow[0].text
            : goalsNow.map((g, i) => `(${i + 1}) ${g.text}`).join(' ');
        const many = goalsNow.length > 1;
        lines.push(`Right now the user is trying to ${many
            ? `achieve these things in this conversation, most important first: ${list}. Let the earlier ones win where they pull against a later one.`
            : `achieve this in this conversation: ${list}.`} Let ${many ? 'them' : 'it'} shape WHICH of several possible responses you suggest and how they are worded - ${many ? 'none of them is' : 'it is not'} a topic to raise, so never state ${many ? 'any of them' : 'it'} and never suggest a response that is ABOUT ${many ? 'one of them' : 'it'} unless the partner raises it first.`);
    }
    // JUST LISTENING (Ken, December 7 2026): the user is overhearing, not being spoken
    // to, so nothing is owed. Offer ways to JOIN IN rather than answers.
    if (justListening) {
        lines.push('The user is NOT being spoken to: they are overhearing other people talk with each other and may want to join in. What you see as the partner\'s turn may mix several speakers. Do not answer questions that were asked of someone else. Keep the four kinds of reply, but make every one a natural way for the user to join in about what is being discussed: a short comment, a reaction, a different view, or a question to the group. Keep each one short, a few words to one sentence: the user is one voice among several and a longer reply would interrupt.');
    }
    if (activeFeeling && activeFeeling.text) {
        lines.push(`The user is currently feeling ${activeFeeling.text.toLowerCase()}. Let this color the tone of the suggested responses, while keeping them authentic to the user.`);
    }
    // WHERE the user is — the GPS-free situational-awareness signal (Ken, August 3
    // 2026). Resolved from the places model by id so the facts are always current;
    // an item whose place has since been deleted falls back to naming the place, so
    // the setting is still conveyed even when the details are gone.
    if (activePlace) {
        const here = activePlace.placeId ? places.buildHereBlock(activePlace.placeId) : '';
        if (here) lines.push(here);
        else if (activePlace.name) lines.push(`The user is at ${activePlace.name} right now. Keep the suggested responses appropriate to being there.`);
    }
    return lines.join(' ');
}

// Situation STAMP for the conversation log (distinct from the generation block
// above): a compact snapshot of the active influencers at the moment of a turn,
// written onto every logged turn for Phase-3 review. `partner` keeps the stable
// personId (when the Partner is a known person) so the log can join back to the
// relationship graph, plus the display label; `feeling` keeps id + text. Each is
// null when its toggle is off.
function partnerStamp() {
    // In Practice Mode the "partner" is the AI playing a scenario — flag every turn
    // so the saved conversation is reviewable but clearly distinguishable from a real
    // one (Ken: saved, flagged as practice).
    if (practiceMode && practiceScenario) {
        return { id: null, label: `Practice: ${practiceScenario.title}` };
    }
    if (!activePartner) return null;
    return {
        id: activePartner.personId || null,
        label: partnerLabel(activePartner),
    };
}
function feelingStamp() {
    if (!activeFeeling || !activeFeeling.text) return null;
    return { id: activeFeeling.id || null, text: activeFeeling.text };
}
/**
 * WHAT THE USER WAS AIMING FOR on this turn - which goals were switched on, in the
 * order they reached the AI, each with where it came from.
 *
 * ⚠ THIS WAS MISSING AND IT MADE A REAL QUESTION UNANSWERABLE (Ken, September 10
 * 2026, on a conversation where a goal he had switched on before starting never
 * appeared in the suggestions: *"I thought you could see when goals were introduced
 * in the conversation transcript..."*). He was right to expect it. Every turn stamped
 * who, how the user felt and where they were, and **the one influencer the user can
 * change several times in one exchange was the one not recorded** - so from the file
 * there was no way to tell whether a goal was in force when a set of cards was
 * written, which is the first thing anybody asks when a goal appears not to have
 * worked. Partner, feeling and place each got a stamp when they were built; goals
 * shipped without one, and nothing noticed because nothing reads these fields yet.
 *
 * `null` when none are on, exactly like the other three, so a turn with no goals
 * costs nothing. Purely ADDITIVE - no existing reader of a conversation file changes.
 */
/* The situation as it stands, for the context entries in the conversation file. Built
 * from the same four stamps a turn uses, so the two can never disagree about what was
 * selected - which is the whole reason a turn's stamps were factored out as functions. */
function contextSnapshot() {
    return {
        partner: partnerStamp(),
        feeling: feelingStamp(),
        place: placeStamp(),
        topic: topicStamp(),
        goals: goalStamp(),
    };
}

function goalStamp() {
    const on = goalButtons().filter((g) => activeGoals.has(g.id));
    if (!on.length) return null;
    // `text` is what actually reached the model, which is the thing a review needs;
    // `id` joins back to the twelve, or is the text key for one the user typed; and
    // `source` is which of the three lists it came from, so a goal that vanished at
    // a partner change can be told from one the user switched off.
    // Where it was switched on from, not where its button happens to come from now (CR-137).
    return on.map((g) => ({ id: g.id, text: g.text, source: activeGoals.get(g.id) || g.source || 'general' }));
}
// Where the turn happened. Keeps the stable placeId (when the Express item points at
// a recorded place) so a reviewed conversation can join back to My Places, plus the
// display label for the case where the place has since been deleted.
function placeLabel(item) {
    const p = item && item.placeId ? places.getPlace(item.placeId) : null;
    return (p && p.name) || (item && item.name) || '';
}

function topicLabel(item) {
    const t = item && item.topicId ? topics.getTopic(item.topicId) : null;
    return (t && t.name) || (item && item.name) || '';
}

function topicStamp() {
    if (!activeTopic) return null;
    const label = (topicLabel(activeTopic) || '').trim();
    if (!label && !activeTopic.topicId) return null;
    return { id: activeTopic.topicId || null, label };
}

function placeStamp() {
    if (!activePlace) return null;
    const label = (activePlace.name || '').trim();
    if (!label && !activePlace.placeId) return null;
    return { id: activePlace.placeId || null, label };
}

/* A Context-band value was SET mid-conversation, so re-ask with it (Ken, September
 * 10 2026: "if the conversation is in progress and the user taps a person or place, a
 * second round-trip is initiated").
 *
 * WHY THIS EXISTS: until now all three toggles only took effect at the NEXT
 * generation, which in practice means the next time the other person pauses. So a
 * user who realized mid-turn that they had never said who they were talking to
 * tapped them and the four cards in front of them were still the ones written for
 * nobody in particular. Nothing said so, and the only way to pick up the new value
 * was to know that "New N" would.
 *
 * SETTING ONLY, NEVER CLEARING, and that is a decision rather than a shortcut.
 * Clearing a value says "stop taking this into account", which is not a request for
 * new suggestions, and paying for a round trip because the user turned something OFF
 * would be the one case where a tap costs money for nothing they asked for.
 *
 * NO `avoid`, WHICH IS THE OPPOSITE OF WHAT "New N" PASSES. Regenerate means "give me
 * different words", so it lists the current cards to steer away from. This means
 * "reconsider with this in mind", and the best answer may well be the same sentence -
 * telling the model to avoid it would force a worse one for no reason.
 *
 * IT CARRIES THE TURN'S STEERING. Without that, telling the app where you are would
 * silently discard the choice chip you tapped or the guidance you typed - the exact
 * defect recorded for "New N" in v0.5.98, arriving by a new route.
 *
 * AND IT DELIBERATELY DOES NOT TOUCH THE PLACEHOLDER LADDER, unlike regenerate.
 * Placeholders are gated by partner silence and terminated by USER SPEECH, and a
 * context tap says nothing: the other person is still waiting, and this round trip is
 * four to eight seconds of exactly the silence the ladder exists to fill. Nothing here
 * arms a new one either, so leaving it alone is a true no-op - the ladder already
 * running simply continues.
 */
async function refreshForContextChange() {
    // A static palette (openers, wind-downs, goodbyes) is not AI-generated, so
    // replacing it with response cards would answer a question nobody asked - the
    // user is mid-wind-down and would suddenly be offered replies.
    if (currentStatic.kind) return false;
    // Switching a talk place on with a question on screen answers it as a talk.
    if (activeTalk() && (currentPartnerText || talkQuestion) && engine.getMode() !== engine.MODE.REPAIR_OF_SELF) {
        const q = currentPartnerText || talkQuestion;
        if (await generateTalkAnswers(q, { reason: 'context change', ingest: q !== lastIngestedPartnerText })) return true;
    }
    if (currentPartnerText && currentPartnerText !== lastIngestedPartnerText) {
        generateOptions(currentPartnerText);   // picks up the new context too
        return true;
    }
    // Things to say on the user's own turn are showing ("New N" with nothing to
    // answer, or Reframe's statements): ask again with the new context.
    if (!currentPartnerText && activeSteer.lead !== null && lastPalette.length && !tour) {
        await suggestStatements({ reason: 'context change' });
        return true;
    }
    if (!currentPartnerText || !lastPalette.length) return false;
    // The repair cards answer "What?", not the partner's situation; and bumping the
    // token here would throw away the repair wording still on its way (CR-040).
    if (engine.getMode() === engine.MODE.REPAIR_OF_SELF) return false;

    const token = ++generationToken;
    const startedAt = Date.now();
    ui.setPaletteBusy(true);   // the cards showing may be replaced - say so (Ken)
    llm.setWorldviewBlock(worldview.buildBlock());
    llm.setExtraNames(worldview.extraNames());
    llm.setRelationshipsBlock(relationships.buildBlock());
    // Omit the place they are standing in - buildHereBlock already carries it, with
    // the framing that fits being present rather than the "places I go" framing.
    llm.setPlacesBlock(places.buildBlock(activePlace && activePlace.placeId));
    llm.setSituationBlock(buildSituationBlock());
    llm.setVoiceBlock(voiceBlockText());
    const history = requestHistory(currentPartnerText);
    try {
        const result = await llm.generateResponses(history, engine.buildRequestContext(), { reason: 'context change',
            perCategory: storage.loadResponsesPerCategory(),
            focusChoice: activeSteer.focusChoice || undefined,
            steer: activeSteer.steer || undefined,
        });
        if (token !== generationToken) {
            // BILLED AND DISCARDED, and this is the number that answers "how do you
            // know when they have finished choosing" (Ken, September 10 2026). The
            // answer is that you cannot, so this path does not try: it asks on every
            // tap and the newest answer wins, exactly as every silence checkpoint has
            // since July 10 2026. Setting three values in a run therefore throws two
            // round trips away - counted here rather than guessed at, so if it turns
            // out to happen it is a measured cost and not a hunch.
            metrics.event(metrics.EV.GENERATION_SUPERSEDED, { ms: Date.now() - startedAt });
            return true;
        }
        metrics.event(metrics.EV.GENERATION, { ms: Date.now() - startedAt });
        const snap = engine.refreshPalette(result.responses);
        ui.showEngineState(snap);
        lastPalette = snap.palette;
        showPalette(snap.palette);
        ui.setStatus('Select a response');
    } catch (err) {
        if (token !== generationToken) return true;
        metrics.event(failureEvent(err), { reason: isRateLimit(err) ? 'rate_limit' : 'error' });
        storage.logError('contextRefresh', err.message);
        // No error card: the cards already showing are still perfectly usable, they
        // simply have not taken the new value into account. Replacing them with an
        // error would take the suggestions away to report a refresh that failed.
        ui.setPaletteBusy(false);
        ui.setStatus('Select a response');
    }
    return true;
}

// Partner toggle: one active at a time. Tapping the active one turns it off;
// tapping another switches. Re-renders the panel to reflect the selection. The
// effect is applied at conversation open (personalized openers) and each turn
// (situation block) — no immediate generation needed here.
async function handleTogglePartner(item) {
    if (editedInSettings(item)) return;
    activePartner = (activePartner && activePartner.id === item.id) ? null : item;
    // A goal taken from THIS person's list belongs to them, so switching or clearing
    // the partner drops it. A general goal survives: it was never about who the user
    // is talking to.
    dropGoalsFrom('partner');
    renderExpressPanel();
    // Re-merge their own starters and closings into the engine's static palettes.
    // Switching partner has to re-run this in both directions — selecting one adds
    // their phrases, clearing one has to take them back out again.
    applyControlPhrases();
    // The openers already on screen were built for the previous partner (or none), so
    // they are rebuilt with this person's own openers and name (CR-237). Only the
    // cards: the Start-conversation backout keeps what it captured.
    if (currentStatic.kind === 'opener') {
        const snap = engine.initiate({ partnerName: fillInValues().name });
        ui.showEngineState(snap);
        renderStaticPalette('opener', snap.palette, 'Pick an opener');
    }
    storage.logContext('partner');
    ui.setStatus(activePartner ? `Talking with ${partnerLabel(activePartner)}` : 'Partner cleared');
    await noteContextSet('partner', !!activePartner);
}

// Feeling toggle: one active at a time, same on/off/switch behavior.
async function handleToggleFeeling(item) {
    if (editedInSettings(item)) return;
    activeFeeling = (activeFeeling && activeFeeling.id === item.id) ? null : item;
    renderExpressPanel();
    storage.logContext('feeling');
    ui.setStatus(activeFeeling ? `Feeling ${activeFeeling.text.toLowerCase()}` : 'Feeling cleared');
    await noteContextSet('feeling', !!activeFeeling);
}

/**
 * Goal toggle. UNLIKE the other three, several can be on at once, so this is a set
 * rather than a single value and tapping one never turns another off.
 *
 * It does NOT speak - the button is a reframer - so it is single-tap whatever the
 * tap-mode setting says, and a mis-tap costs a round trip rather than a sentence
 * said aloud that cannot be taken back.
 *
 * Switching one ON re-asks the AI with it in mind; switching one off does not,
 * which is the same rule the Context band follows and for the same reason: "stop
 * taking this into account" is not a request for new suggestions, and paying for a
 * round trip because the user turned something OFF is the one case where a tap
 * would cost money for nothing they asked for.
 */
async function handleToggleGoal(item) {
    // ⚠ IN SETTINGS A GOAL BUTTON DOES NOTHING, and that is deliberately NOT the
    // editedInSettings path the other three take. Those select the tapped button for
    // editing, which works because they ARE items in the panel's own lists. A goal is
    // not: it comes from About Me, and its position comes from the order the goals
    // are in there. Routing it through editedInSettings marked the cell as "being
    // edited" while no editor row existed for it - a ring on a button nobody can
    // edit, which says the wrong thing rather than nothing.
    if (expressPanelInSettings) return;
    const on = !activeGoals.has(item.id);
    if (on) activeGoals.set(item.id, item.source || 'general');
    else activeGoals.delete(item.id);
    renderExpressPanel();
    storage.logContext('goal');
    ui.setStatus(on ? `Aiming for: ${item.text}` : `No longer aiming for: ${item.text}`);
    await noteContextSet('goal', on);
}

// Place toggle: one active at a time, same on/off/switch behavior.
async function handleTogglePlace(item) {
    if (editedInSettings(item)) return;
    activePlace = (activePlace && activePlace.id === item.id) ? null : item;
    // Same rule as the partner's, for the same reason: "pick up my prescription"
    // stops being the goal the moment the user says they are somewhere else.
    dropGoalsFrom('place');
    renderExpressPanel();
    storage.logContext('place');
    ui.setStatus(activePlace ? `At ${activePlace.name}` : 'Place cleared');
    await noteContextSet('place', !!activePlace);
}

// One place all three toggles end, so the "set, not cleared" rule and the counting
// cannot drift apart between them - three copies of a condition is how one of them
// ends up saying something different by accident.
// A TOPIC button (November 9 2026): switches its documents on or off. With "Taking
// questions" on it answers questions; otherwise it lends its documents to the options.
async function handleToggleTopic(item) {
    if (editedInSettings(item)) return;
    activeTopic = (activeTopic && activeTopic.id === item.id) ? null : item;
    talkSaid = [];   // what was said on one topic is not "already said" on another
    talkUnclear = [];
    talkClarify = null;
    renderExpressPanel();
    storage.logContext('topic');
    await syncTopicDocs();
    ui.setStatus(activeTopic
        ? (activeTalk() ? `Taking questions on ${activeTopic.name || 'this topic'}` : `Using ${activeTopic.name || 'this topic'}`)
        : 'Topic cleared');
    if (activeTopic) { await noteContextSet('topic', true); return; }
    // SWITCHING A TOPIC OFF ASKS AGAIN, unlike a partner, place or goal (Ken, November 26
    // 2026). The options on screen, or still on their way, were built from its documents,
    // and switching it off is a request to stop using them. Asking again also throws away
    // a set still being prepared.
    metrics.event(metrics.EV.CONTEXT_SET, { kind: 'topic' });
    if (await refreshForContextChange()) metrics.event(metrics.EV.CONTEXT_REFRESH, { kind: 'topic' });
}

async function noteContextSet(kind, wasSet) {
    metrics.event(metrics.EV.CONTEXT_SET, { kind });
    if (!wasSet) return;
    // A SECOND EVENT, not a field on the first: only the event NAME reaches the
    // weekly totals, so a `refreshed: true` field would be dropped and the ratio
    // could never be read. See the note beside CONTEXT_REFRESH in metrics.js.
    if (await refreshForContextChange()) metrics.event(metrics.EV.CONTEXT_REFRESH, { kind });
}

// Body classes that place the dock area (Express Panel / keyboard) on the
// chosen edge with the keyboard's real-estate, and the response options
// arrangement. Kept in sync with both settings.
function applyConversationDockClasses() {
    const dock = storage.loadKeyboardDock();
    const side = dock === 'side';
    const right = storage.loadSideDockPosition() === 'right';
    document.body.classList.toggle('conv-bottom', !side);
    document.body.classList.toggle('conv-side', side);
    document.body.classList.toggle('conv-side-right', side && right);
    document.body.classList.toggle('conv-side-left', side && !right);
    // How the response options are arranged is its own setting (Ken, October 8 2026),
    // no longer read off the keyboard position.
    const opts = storage.loadOptionsArrangement(dock);
    for (const v of storage.OPTIONS_ARRANGEMENTS) document.body.classList.toggle('opts-' + v, opts === v);
}

// --- Conversation layout solver (Ken, June 30 2026) -------------------------
// Three unitless sliders drive the conversation layout: BUTTON SIZE (default
// middle — slide right to GROW buttons in their unconstrained direction, left
// to SHRINK them and fill with gap), GAP SIZE, and MINIMUM GAP (a hard floor on
// the gap; precedence over button size). The % budget (v0.5.46/0.5.48) is the
// slider's MIDDLE; growth/shrink perturb it. This is past CSS clamp(), so JS
// computes the region sizes + effective gap into CSS vars on init/resize/change.
// FIRST CUT scope (Ken): the SIDE dock (the bottom dock still uses the fixed %
// default; its solver is the next step). Under-specified bits (freed-space
// split, exact shrink curve, calibration of the slider's right end to the true
// max-growth point) are reasonable choices here, to react to.
const GAP_MAX_REM = 1.4;          // the OLD spacing slider: 0-100 -> 0..1.4rem (see buttonGapCssPx)
// Set by applyButtonSizing: spacing slider id -> the CSS px it sets, for the
// millimetre readings (see applyScreenScale). Declared up here so it exists before
// anything can call applyButtonSizing.
let spacingCssPx = {};
const DOCKSEP_MAX_REM = 4.0;      // keyboard-separation slider 0–100 → 0..4rem
// Screen-edge-margin slider 0–100 → 0..3rem. Smaller ceiling than the others on
// purpose: this one is subtracted from BOTH sides of BOTH axes, so at 3rem it
// already costs ~6rem of width and height, and it exists to clear a case lip —
// a few millimetres of plastic — not to reframe the layout.
const APP_MARGIN_MAX_REM = 3.0;
const TRANSCRIPTSEP_MAX_REM = 4.0; // transcript-separation slider 0–100 → 0..4rem
const MIN_BTN_REM = 2.0;          // smallest still-recognizable button (icon + border)
const MIN_TRANSCRIPT_REM = 3.0;   // transcript floor (~2 lines)

const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
const lerp = (pos, lo, hi) => lo + (Math.max(0, Math.min(100, pos)) / 100) * (hi - lo);

// THE LAYOUT VIEWPORT, never window.innerWidth/innerHeight (Ken, July 31 2026).
// The regions are sized as a fraction of the screen, so they must be measured
// against the screen — and on Safari (iPad included) window.innerWidth/Height
// report the VISUAL viewport, which shrinks when the page is pinch-zoomed. The
// solver bakes its result into --conv-dock-w as a px value, so one run while
// zoomed permanently shrinks the dock: it only recomputes on resize or a settings
// change, so un-zooming does not put it back and the layout stays wrong until the
// app is restarted. That is the "Express Panel kept shrinking while I worked in
// Settings" report. documentElement.clientWidth/Height is the layout viewport and
// is unaffected by zoom; where there is no zoom the two agree exactly, so this is
// a no-op on desktop.
const layoutVW = () => document.documentElement.clientWidth || window.innerWidth;
const layoutVH = () => document.documentElement.clientHeight || window.innerHeight;

// How far the page is pinch-zoomed. 1 = not zoomed. Anything else means the
// on-screen geometry no longer matches what getBoundingClientRect reports, which
// matters for the keyguard measurements. Absent API → assume 1 and do not block.
const zoomScale = () => (window.visualViewport && window.visualViewport.scale) || 1;

// Block pinch-to-zoom (Ken, July 31 2026: "pinch/zoom should be disabled for this
// app"). The viewport meta CANNOT do this on iOS — Safari has ignored
// user-scalable=no since iOS 10 on accessibility grounds — so the only mechanism
// that works there is preventDefault on Safari's own non-standard gesture events.
// They do not exist in Chrome/Edge, where the meta tag is honoured instead, so
// this listens for both and each platform is covered by the half that applies.
// Double-tap zoom is handled separately by `touch-action: manipulation` in CSS.
//
// Why the app refuses a gesture the user made deliberately: the keyguard's holes
// are cut in plastic and cannot zoom with the screen, so any zoom puts every
// control out from under its hole. Text and button sizes are user settings here,
// which serves the same need without breaking the overlay.
function blockZoomGestures() {
    // Safari: pinch. Passive listeners cannot preventDefault, so say so explicitly
    // — these are exactly the events browsers default to passive.
    for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
        document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
    }
    // Chromium on a touchscreen (a Surface is one too): two-finger pinch arrives as
    // a multi-touch touchmove. Single-touch is untouched, so scrolling and every
    // button still behave normally.
    document.addEventListener('touchmove', (e) => {
        if (e.touches && e.touches.length > 1) e.preventDefault();
    }, { passive: false });
}

// How many panel buttons the active layout has room for is now asked of
// express-bands.positionPlan, which needs it for the band arithmetic anyway. The old
// expressCellCount() wrapper had no callers left once the editor stopped mapping one
// flat list onto the cells, so it is gone rather than left to rot.

function activeLayoutGrid() {
    const rows = expressLayoutRows();
    const r = rows.length || 1;
    let c = 1;
    for (const row of rows) {
        const span = row.reduce((sum, cell) => sum + (cell.span || 1), 0);
        if (span > c) c = span;
    }
    return { rows: r, cols: c };
}

// The conversation layout: where the four regions' borders sit, written as CSS vars.
//
// The borders are DRAGGED (conv-layout.js holds the rule); this turns the stored
// fractions into pixels, applies the floors, and hands the result to the stylesheet.
// Everything else here is the surrounds - the screen edge margin, the gap and the
// keyboard's grid - which are settings rather than borders.
//
// WARNING: "Button size" USED TO LIVE HERE AND IS GONE (Ken, September 2026). It was
// two unrelated controls on one slider: right of centre it moved the keyboard's border
// and the transcript's, which is precisely what dragging them now does; left of centre
// it moved no border at all and merely widened the gaps, which is what Button spacing
// does - measured, at its lowest setting it produced the identical gap to Button
// spacing at its highest. One half a duplicate, the other half superseded, and leaving
// it would have meant two controls writing the same numbers.
function applyButtonSizing() {
    const root = document.documentElement.style;
    const rem = remPx();

    // Screen edge margin: how far the whole app is held off the physical screen
    // edges so a keyguard has material to sit on inside a tight case opening
    // (Ken, Aug 2 2026). EVERY region below is then budgeted against the REDUCED
    // viewport - that is the load-bearing part. The dock's extent comes from these
    // numbers, so computing it from the full viewport and merely insetting it in
    // CSS would push it back over the margin instead of shrinking it into the
    // space that is left.
    const appMargin = lerp(storage.loadAppMarginPos(), 0, APP_MARGIN_MAX_REM) * rem;
    root.setProperty('--app-margin', appMargin.toFixed(2) + 'px');
    const VW = layoutVW() - 2 * appMargin, VH = layoutVH() - 2 * appMargin;

    // ONE number for every gap in the app, including the one around the outside.
    // "Minimum spacing" used to floor this and was removed - see
    // storage.migrateBundle for how an existing value is carried forward.
    const gap = buttonGapCssPx(rem);
    // Until spacing is chosen in millimeters the slider shows the gap in use: 2 mm, or
    // an old slider value whose size in millimeters depends on the screen and window.
    const gapSlider = document.getElementById('buttonGapSlider');
    if (gapSlider && storage.loadButtonGapMm() == null) gapSlider.value = String(buttonGapSliderMm(rem));

    const dock = storage.loadKeyboardDock() === 'side' ? 'side' : 'bottom';
    const ctx = layoutContext(dock, VW, VH, rem, gap);
    // normalize() only bites when something that is NOT a drag changed the sums - a
    // different screen, or eight cards instead of four. A drag has already stopped
    // itself at the limits, so this is a no-op on that path.
    const stored = convLayout.normalize(storage.loadConvLayout(dock), ctx);
    const r = convLayout.solve(stored, ctx);

    root.setProperty('--conv-command-h', Math.round(r.command * VH) + 'px');
    root.setProperty('--conv-response-h', Math.round(r.response * VH) + 'px');
    root.setProperty('--conv-transcript-floor', Math.round(MIN_TRANSCRIPT_REM * rem) + 'px');
    if (dock === 'side') root.setProperty('--conv-dock-w', Math.round(r.dock * VW) + 'px');
    else root.setProperty('--conv-dock-h', Math.round(r.dock * VH) + 'px');

    root.setProperty('--grid-gap', gap.toFixed(2) + 'px');
    // The handles follow the borders they sit on - see positionLayoutHandles.
    positionLayoutHandles();
    // Keyboard separation: the gap between the dock and the rest of the UI. It does
    // NOT touch the dock's footprint, so it moves no keyguard hole.
    const dockSep = lerp(storage.loadDockSepPos(), 0, DOCKSEP_MAX_REM) * rem;
    root.setProperty('--dock-sep', dockSep.toFixed(2) + 'px');
    // Transcript separation: shortens the transcript to open a gap above the command
    // bar, again without moving the command bar or the dock.
    const transcriptSep = lerp(storage.loadTranscriptSepPos(), 0, TRANSCRIPTSEP_MAX_REM) * rem;
    root.setProperty('--transcript-sep', transcriptSep.toFixed(2) + 'px');
    // The exact distances just set, for the readings under the four spacing sliders.
    // Taken from here rather than recomputed, so the reading is the number in use.
    spacingCssPx = {
        buttonGapSlider: gap,
        appMarginSlider: appMargin,
        dockSepSlider: dockSep,
        transcriptSepSlider: transcriptSep,
    };
    applyScreenScale();
    const { rows, cols } = activeLayoutGrid();
    root.setProperty('--kbd-rows', String(rows));
    root.setProperty('--kbd-cols', String(cols));
    // Every one of the numbers above can change how tall a button or a card is, and
    // text is trimmed to the lines that fit INSIDE it - so re-fit here rather than
    // only when each surface re-renders. This is also the path a window resize
    // takes, which re-renders none of them.
    ui.fitPanelText();
    ui.fitCardsAndCommands();
    // The borders have just moved, so the strips that drag them must move too. Guarded
    // because this runs during start-up before the function below is reachable.
    if (typeof refreshLayoutMode === 'function') refreshLayoutMode();
}

// Everything conv-layout needs to know about the screen right now. One place, so the
// solver, the drag stop and the normalizer cannot disagree about the budget.
function layoutContext(dock, VW, VH, rem, gap) {
    return {
        dock,
        width: VW,
        height: VH,
        rem,
        gap,
        cards: storage.loadResponsesPerCategory() === 2 ? 8 : 4,
        options: storage.loadOptionsArrangement(dock),
    };
}

// --- Dragging the borders ----------------------------------------------------
// No handles, and NO ELEMENTS AT ALL. Ken's reasoning for no handle: it is only there
// to say which borders move, and somebody who has deliberately unlocked the layout
// already expects the major borders to move - on a mouse the cursor says so, and on a
// touch screen there is nothing to aim at anyway, because the whole length of a border
// is live.
//
// ⚠ AND HAVING NO ELEMENTS IS WHAT MAKES THE GATE SAFE, WHICH IS A STRONGER REASON.
// A first version laid an invisible strip over each border. Those strips sit above
// everything, so they swallow taps - and they only knew a conversation had started if
// something remembered to rebuild them, which meant chasing every place conversation
// state changes and being silently wrong at the one that got missed. Deciding at the
// moment of the gesture cannot go stale: the pointer lands on the real region, and the
// drag is claimed only if the layout is unlocked, no conversation is under way, and
// the point is actually on a border.
const GRIP_PX = 20;   // how close to a border counts as grabbing it

function layoutDraggable() {
    return storage.loadLayoutUnlocked() && !realConversationInProgress();
}

// Whether a press may be taken as a border grab. Not while any dialog is open: the
// conversation screen is still laid out behind Settings, so a tap on a Settings
// control lying over a border line was swallowed and resized the hidden screen,
// moving keyguard holes unseen (CR-033). Kept separate from layoutDraggable so the
// unlocked look survives Settings closing on any path.
function layoutGrabbable() {
    return layoutDraggable() && !document.querySelector('dialog[open]');
}

/**
 * A conversation has begun. The three places that can start one all say so through
 * here, and metrics.conversationStarted is idempotent, so none of them has to know
 * whether another got there first.
 *
 * ⚠ TALKING TO SOMEONE RE-LOCKS THE LAYOUT, and that is the point of having a hook
 * here at all. Unlocking is something you DO to adjust the screen, not a state to
 * leave the app in - the borders are dead during a real conversation anyway, so
 * leaving the switch on only means it is still on tomorrow, when nobody is thinking
 * about it and a stray drag is exactly what the lock exists to stop.
 *
 * Practice deliberately does NOT re-lock: that is where the adjusting is done, and
 * re-locking after every rehearsal would make the one useful place to judge a layout
 * cost a trip to Settings each time.
 */
function noteConversationStarted() {
    metrics.conversationStarted({ practice: practiceMode });
    relockLayoutForConversation();
}
// Split out so an opener can re-lock the moment it starts being SAID (CR-078): the
// conversation exists from then, even if End cuts the opener off before it finishes.
function relockLayoutForConversation() {
    if (practiceMode || !storage.loadLayoutUnlocked()) return;
    storage.saveLayoutUnlocked(false);
    refreshLayoutMode();
    const toggle = document.getElementById('layoutUnlockToggle');
    if (toggle) toggle.checked = false;
}

/**
 * A conversation with a real person, as opposed to a rehearsal.
 *
 * ⚠ PRACTICE MODE IS DELIBERATELY NOT ONE (Ken, September 2026, correcting the first
 * cut). Dragging a border was blocked during a practice conversation as well, which
 * got it backwards: Practice Mode is the BEST place to judge a layout, not a place to
 * be protected from doing so. There is realistic text in the transcript and on the
 * cards, nobody is waiting, nothing is at stake, and no keyguard is fitted - and a
 * layout that looks fine on an empty screen is exactly the one that turns out wrong
 * once three turns of real speech are in it.
 *
 * That was the argument for dragging the real screen rather than a mock in the first
 * place, so blocking it in rehearsal gave most of it away.
 *
 * The gate that remains is the one worth having: a partner is actually waiting, so a
 * border must not move under the user mid-exchange.
 */
function realConversationInProgress() {
    return !practiceMode && conversationInProgress();
}

// Keep the "you can drag things" colouring in step. Cosmetic only - the gate above is
// what actually decides - so a stale class costs nothing but a line in the wrong place.
function refreshLayoutMode() {
    document.body.classList.toggle('layout-unlocked', layoutDraggable());
    positionLayoutHandles();
}

// Which border, if any, is under this point. Returns null for everything else, which
// is the common case and is why this is cheap enough to run on every pointerdown.
function borderUnder(x, y) {
    if (!layoutGrabbable()) return null;
    const dock = storage.loadKeyboardDock() === 'side' ? 'side' : 'bottom';
    const r = {
        transcript: boxOf('#transcriptSection'),
        command: boxOf('#listenControls'),
        response: boxOf('#responsesSection'),
        dock: boxOf('#dockArea'),
    };
    if (!r.transcript || !r.command || !r.response || !r.dock) return null;

    for (const border of convLayout.borders(dock)) {
        if (border.axis === 'x') {
            // The keyboard's own edge - whichever side it is on.
            const edge = storage.loadSideDockPosition() === 'left' ? r.dock.right : r.dock.left;
            if (Math.abs(x - edge) <= GRIP_PX / 2 && y >= r.dock.top && y <= r.dock.bottom) return border;
            continue;
        }
        // A horizontal border sits at the TOP of the region it resizes, and runs only
        // across the COLUMN it divides - it stops at the keyboard, because past that
        // there is no such border.
        const below = border.resizes === 'command' ? r.command
            : border.resizes === 'response' ? r.response : r.dock;
        const span = dock === 'side' ? r.command : r.dock;
        if (Math.abs(y - below.top) <= GRIP_PX / 2 && x >= span.left && x <= span.right) return border;
    }
    return null;
}

/* ── The three layout handles ────────────────────────────────────────────────
 *
 * Ken, September 9 2026, after trying to adjust the layout on a small touch screen:
 * "it was impossible to grab the divider at the bottom of the command bar with a
 * finger without invoking a button." Measured: the grab zone is 20 CSS px, about 5mm -
 * half a fingertip, and a fifth of the minimum touch target Apple and Google publish.
 *
 * ⚠ AND WIDENING IT WOULD HAVE MOVED THE FAILURE RATHER THAN FIXING IT. The buttons
 * stay live while the layout is unlocked, so the app serves two gestures on the same
 * pixels; a fatter invisible zone would start eating presses meant for buttons. A
 * circle solves both halves at once - it is a target in its own right, so it can be
 * finger-sized without stealing anything from the button beside it.
 *
 * Where each circle goes is computed from the SAME measurements borderUnder() uses, so
 * the visible handle and the invisible grab zone can never drift apart.
 */
function handleEls() {
    return {
        command: document.getElementById('layoutHandleCommand'),
        response: document.getElementById('layoutHandleResponse'),
        dock: document.getElementById('layoutHandleDock'),
    };
}

/* Centre points for the three borders, keyed by the region each resizes - or null when
 * the screen is not laid out yet. Mirrors borderUnder(): a horizontal border sits at
 * the TOP of the region it resizes and runs across the column it divides; the dock's
 * own edge is whichever side the dock is on. */
function borderCentres() {
    const dock = storage.loadKeyboardDock() === 'side' ? 'side' : 'bottom';
    const r = {
        transcript: boxOf('#transcriptSection'),
        command: boxOf('#listenControls'),
        response: boxOf('#responsesSection'),
        dock: boxOf('#dockArea'),
    };
    if (!r.transcript || !r.command || !r.response || !r.dock) return null;

    const out = {};
    for (const border of convLayout.borders(dock)) {
        if (border.axis === 'x') {
            const edge = storage.loadSideDockPosition() === 'left' ? r.dock.right : r.dock.left;
            // Centred along the border's LENGTH, which for the dock edge is its height.
            out[border.resizes] = { x: edge, y: (r.dock.top + r.dock.bottom) / 2 };
            continue;
        }
        const below = border.resizes === 'command' ? r.command
            : border.resizes === 'response' ? r.response : r.dock;
        const span = dock === 'side' ? r.command : r.dock;
        out[border.resizes] = { x: (span.left + span.right) / 2, y: below.top };
    }
    return out;
}

/* Put each circle on its border. Called from applyButtonSizing (so it follows a
 * resize, a settings change and every step of a drag) and from refreshLayoutMode. */
function positionLayoutHandles() {
    const els = handleEls();
    if (!els.command || !els.response || !els.dock) return;
    if (!layoutDraggable()) return;      // hidden by CSS; nothing to place
    const centres = borderCentres();
    if (!centres) return;
    for (const key of ['command', 'response', 'dock']) {
        const c = centres[key];
        const el = els[key];
        if (!c || !el) continue;
        // left/top are the CENTRE: the element's negative margin takes back half its
        // own size, so this needs no knowledge of how big 10mm turns out to be.
        el.style.left = Math.round(c.x) + 'px';
        el.style.top = Math.round(c.y) + 'px';
    }
}

/* A press on a circle starts a drag of its border. Separate from onLayoutPointerDown,
 * which finds a border by PROXIMITY - here the element already says which one. */
function onHandlePointerDown(e) {
    if (e.button != null && e.button !== 0) return;
    if (!layoutGrabbable()) return;
    const el = e.currentTarget;
    const dock = storage.loadKeyboardDock() === 'side' ? 'side' : 'bottom';
    const key = el.id === 'layoutHandleCommand' ? 'command'
        : el.id === 'layoutHandleResponse' ? 'response' : 'dock';
    const border = convLayout.borders(dock).find((b) => b.resizes === key);
    if (!border) return;

    layoutDrag = { border: border.id, resizes: border.resizes };
    document.body.classList.add('layout-dragging');
    // ⚠ THE GRABBED CIRCLE RISES ABOVE THE OTHERS (Ken). Two borders can sit closer
    // together than 10mm - a thin command bar puts two within a few millimetres - and
    // the circles then overlap. Without this the user can be dragging one while looking
    // at another, which reads as the handle not working.
    for (const other of Object.values(handleEls())) other && other.classList.remove('dragging');
    el.classList.add('dragging');
    e.preventDefault();
    e.stopPropagation();
    window.addEventListener('pointermove', onLayoutDrag);
    window.addEventListener('pointerup', endLayoutDrag);
    window.addEventListener('pointercancel', endLayoutDrag);
    window.addEventListener('blur', endLayoutDrag);   // the release may never arrive (CR-301)
}

function wireLayoutHandles() {
    for (const el of Object.values(handleEls())) {
        // ⚠ NOT capture-phase and NOT on document: the circle IS the target, so the
        // press reaches it directly. body.layout-dragging kills pointer events on
        // everything while a drag runs, which is why the handle needs no guard of its
        // own against the card underneath.
        if (el) el.addEventListener('pointerdown', onHandlePointerDown);
    }
}

function boxOf(sel) {
    const n = document.querySelector(sel);
    if (!n) return null;
    const b = n.getBoundingClientRect();
    return (b.width || b.height) ? b : null;
}

let layoutDrag = null;

// Capture phase, so the border wins over whatever is drawn there - a response card
// reaches almost to its own top edge, and while the layout is unlocked the border is
// the thing the user means.
function onLayoutPointerDown(e) {
    if (e.button != null && e.button !== 0) return;
    // ⚠ A HANDLE OWNS ITS OWN PRESS. This listener is capture-phase ON DOCUMENT, so it
    // runs BEFORE the circle's own listener and its stopPropagation would keep that
    // listener from ever firing - which silently cost the z-order raise while the drag
    // itself appeared to work, because a press in the middle of a circle is also within
    // the old proximity zone. Found by driving it in the browser; no test would have
    // seen it, since the border moved correctly either way.
    if (e.target && e.target.classList && e.target.classList.contains('layout-handle')) return;
    const border = borderUnder(e.clientX, e.clientY);
    if (!border) return;
    layoutDrag = { border: border.id, resizes: border.resizes };
    document.body.classList.add('layout-dragging');
    e.preventDefault();
    e.stopPropagation();
    window.addEventListener('pointermove', onLayoutDrag);
    window.addEventListener('pointerup', endLayoutDrag);
    window.addEventListener('pointercancel', endLayoutDrag);
    window.addEventListener('blur', endLayoutDrag);   // the release may never arrive (CR-301)
}

// The cursor is the only affordance a mouse user gets, and it is enough: it changes
// the moment the pointer crosses a border. Touch gets nothing and needs nothing.
function onLayoutHover(e) {
    if (layoutDrag) return;
    const border = borderUnder(e.clientX, e.clientY);
    document.body.style.cursor = border ? (border.axis === 'x' ? 'col-resize' : 'row-resize') : '';
}

function onLayoutDrag(e) {
    if (!layoutDrag) return;
    // A mouse with no button held is not dragging: the release went somewhere the
    // page never heard (another window, outside the browser), and without this every
    // button stayed unresponsive while moving the mouse went on resizing (CR-301).
    // Touch reports a pressed button while down, so it is not affected.
    if (e.pointerType === 'mouse' && e.buttons === 0) { endLayoutDrag(); return; }
    const rem = remPx();
    const appMargin = lerp(storage.loadAppMarginPos(), 0, APP_MARGIN_MAX_REM) * rem;
    const VW = layoutVW() - 2 * appMargin, VH = layoutVH() - 2 * appMargin;
    const dock = storage.loadKeyboardDock() === 'side' ? 'side' : 'bottom';
    const gap = buttonGapCssPx(rem);
    const ctx = layoutContext(dock, VW, VH, rem, gap);

    // The layout AS SHOWN: the display normalizes the stored layout to fit this
    // screen, and dragging from the raw one made other borders jump (CR-034).
    const stored = convLayout.normalize(storage.loadConvLayout(dock), ctx);
    const solved = convLayout.solve(stored, ctx);
    // Where the pointer is, as a fraction of the SAME budget the solver uses - so the
    // screen edge margin comes off both and the border lands under the finger.
    const axis = layoutDrag.border === 'dockMain' ? 'x' : 'y';
    const fraction = axis === 'x'
        ? clamp01((e.clientX - appMargin) / VW)
        : clamp01((e.clientY - appMargin) / VH);
    // A side keyboard ON THE LEFT grows the other way: its border is measured from the
    // left edge, so the fraction has to be read from that side or the keyboard shrinks
    // as the user drags it wider.
    const flipped = axis === 'x' && storage.loadSideDockPosition() === 'left';
    const value = convLayout.valueForDrag(
        layoutDrag.border, flipped ? 1 - fraction : fraction, solved, ctx);
    if (value == null) return;

    const next = convLayout.setRegion(stored, layoutDrag.resizes, value, ctx);
    next.last = layoutDrag.resizes;   // normalize trims this one LAST
    storage.saveConvLayout(dock, next);
    applyButtonSizing();
}

function clamp01(n) { return Math.max(0, Math.min(1, n)); }

function endLayoutDrag() {
    layoutDrag = null;
    document.body.classList.remove('layout-dragging');
    for (const el of Object.values(handleEls())) el && el.classList.remove('dragging');
    document.body.style.cursor = '';
    window.removeEventListener('pointermove', onLayoutDrag);
    window.removeEventListener('pointerup', endLayoutDrag);
    window.removeEventListener('pointercancel', endLayoutDrag);
    window.removeEventListener('blur', endLayoutDrag);
}

// Apply the user-set text-size scales as CSS multipliers on each surface's base
// font-size. 1 = the design default. A response card counts as TWO surfaces: the
// full response and the AI's short label are sized apart, because a card can show
// both at once and which one should carry the reading is the user's choice.
function applyFontScales() {
    const root = document.documentElement.style;
    root.setProperty('--transcript-font-scale', String(storage.loadTranscriptFontScale()));
    root.setProperty('--composer-font-scale', String(storage.loadComposerFontScale()));
    root.setProperty('--express-font-scale', String(storage.loadExpressFontScale()));
    root.setProperty('--response-font-scale', String(storage.loadResponseFontScale()));
    root.setProperty('--hint-font-scale', String(storage.loadHintFontScale()));
    root.setProperty('--settings-font-scale', String(storage.loadSettingsFontScale()));
}

// --- Millimetres for the spacing settings (Ken, November 27 2026) ---------------
// Every spacing setting sets one exact distance in CSS pixels; a keyguard is made in
// millimetres. The app learns the size of a pixel from the tablet the user picks (the
// keyguard designer's own list) or from a credit-card measurement. See screen-measure.js.

const CARD_CHOICE = '__card';    // the "my tablet isn't listed" entry in the list

/* This screen in device pixels: snapped to a known screen size where the browser's
 * rounding leaves it a pixel or two out (screen-measure.screenSize). `exact` says
 * whether the figure is certain. */
function screenDevicePx() {
    const s = screenMeasure.screenSize(window.screen?.width, window.screen?.height,
        window.devicePixelRatio || 1);
    return { w: s.long, h: s.short, exact: s.exact };
}

/** Millimetres per CSS pixel on this screen, or null when not known. */
function currentMmPerCssPx() {
    return screenMeasure.mmPerCssPx(storage.loadScreenScale(),
        window.devicePixelRatio || 1, screenDevicePx());
}

// The gap between buttons, in CSS pixels. The setting is in millimeters, 0 to 5 (Ken,
// December 1 2026), and 2 mm when none has been chosen (storage.GAP_DEFAULT_MM): real
// millimeters when the tablet is known (Keyguard Design > Your tablet), otherwise the
// browser's own idea of a millimeter, which on an iPad or a Surface comes out about a
// quarter small. A value saved before then (buttonGapPos, a slider position on a 0 to
// 1.4rem scale) still draws exactly the gap it drew - see storage.loadButtonGapMm.
const CSS_MM_PER_PX = 25.4 / 96;
const mmPerPxForGap = () => currentMmPerCssPx() || CSS_MM_PER_PX;
function buttonGapCssPx(rem) {
    const mm = storage.loadButtonGapMm();
    if (mm != null) return mm / mmPerPxForGap();
    if (storage.isButtonGapDefault()) return storage.GAP_DEFAULT_MM / mmPerPxForGap();
    return lerp(storage.loadButtonGapPos(), 0, GAP_MAX_REM) * rem;
}
// Where the slider sits, in millimeters, for the gap in use. An old value beyond 5 mm
// shows at the end of the slider and keeps its own size until the slider is moved.
function buttonGapSliderMm(rem) {
    const mm = storage.loadButtonGapMm();
    if (mm != null) return mm;
    const shown = buttonGapCssPx(rem) * mmPerPxForGap();
    return Math.min(storage.GAP_MAX_MM, Math.round(shown * 10) / 10);
}

/* Update the four readings and the size of the layout-border circles. Cheap; called
 * from applyButtonSizing, which already runs on every change that could move a gap. */
function applyScreenScale() {
    const scale = currentMmPerCssPx();
    const dpr = window.devicePixelRatio || 1;
    for (const el of document.querySelectorAll('.spacing-distance')) {
        const px = spacingCssPx[el.dataset.distanceFor];
        el.textContent = px == null ? '' : screenMeasure.describeDistance(px, dpr, scale);
    }
    // The border circles are meant to be 10 mm, finger-sized. The CSS "10mm" is not a
    // real millimetre (a quarter small on an iPad or a Surface), so once the real pixel
    // size is known, use it.
    const root = document.documentElement.style;
    if (scale) root.setProperty('--handle-d', (10 / scale).toFixed(1) + 'px');
    else root.removeProperty('--handle-d');
    reflectKeyguardDesignButton();
}

function setTabletStatus(text) {
    const el = document.getElementById('tabletStatus');
    if (!el) return;
    el.textContent = text || '';
    el.hidden = !text;
}

function reflectScreenScale() {
    const choice = storage.loadScreenScale();
    const select = document.getElementById('tabletSelect');
    const card = document.getElementById('cardMeasure');
    const dpr = window.devicePixelRatio || 1;
    const showCard = select && select.value === CARD_CHOICE;
    if (card) card.hidden = !showCard;
    if (choice?.kind === 'tablet') {
        const t = screenMeasure.findTablet(choice.name);
        const here = screenDevicePx();
        const m = screenMeasure.matchTablet(t, here);
        const about = here.exact ? '' : 'about ';
        if (!t) setTabletStatus('');
        else if (m.ok) setTabletStatus(`This screen matches: ${t.long} × ${t.short} pixels.`);
        else setTabletStatus(`This screen is ${about}${m.long} × ${m.short} pixels, but the ${t.name} is `
            + `${t.long} × ${t.short}. Check the model, or choose "My tablet isn't listed" to measure the screen.`);
    } else if (choice?.kind === 'card') {
        setTabletStatus(screenMeasure.mmPerCssPx(choice, dpr)
            ? 'Measured with a card.'
            : 'The display size setting has changed since the screen was measured. Measure it again.');
    } else {
        setTabletStatus(showCard ? 'Not measured yet.' : '');
    }
    // The default gap is 2 real millimetres, so knowing the tablet can change it; that
    // re-lays out the screen, and applyButtonSizing ends in applyScreenScale.
    if (storage.loadButtonGapMm() != null || storage.isButtonGapDefault()) applyButtonSizing();
    else applyScreenScale();
}

function setCardBar(px) {
    const bar = document.getElementById('cardBar');
    if (bar) bar.style.width = Math.round(px) + 'px';
}

function wireScreenScale() {
    const select = document.getElementById('tabletSelect');
    const slider = document.getElementById('cardSlider');
    const saveBtn = document.getElementById('saveCardBtn');
    if (!select || !slider || !saveBtn) return;
    if (!select.options.length) {
        const add = (value, label) => {
            const o = document.createElement('option');
            o.value = value; o.textContent = label;
            select.appendChild(o);
        };
        add('', 'Not chosen');
        for (const t of screenMeasure.TABLETS) add(t.name, t.name);
        add(CARD_CHOICE, "My tablet isn't listed (measure the screen)");
    }
    const choice = storage.loadScreenScale();
    select.value = choice?.kind === 'tablet' && screenMeasure.findTablet(choice.name) ? choice.name
        : choice?.kind === 'card' ? CARD_CHOICE : '';
    // Start the bar at the last measurement, or at the CSS idea of a card, which is
    // a sensible first guess on any screen.
    const startPx = choice?.kind === 'card' && choice.mmPerCssPx > 0
        ? screenMeasure.CARD_SHORT_MM / choice.mmPerCssPx
        : screenMeasure.CARD_SHORT_MM * 96 / 25.4;
    slider.value = String(Math.round(startPx));
    setCardBar(Number(slider.value));

    select.onchange = () => {
        if (select.value === CARD_CHOICE) {
            // Nothing is kept until Save; a tablet picked earlier no longer applies.
            if (storage.loadScreenScale()?.kind !== 'card') storage.saveScreenScale(null);
        } else if (select.value) {
            storage.saveScreenScale({ kind: 'tablet', name: select.value });
        } else {
            storage.saveScreenScale(null);
        }
        reflectScreenScale();
    };
    slider.oninput = () => setCardBar(Number(slider.value));
    saveBtn.onclick = () => {
        storage.saveScreenScale(screenMeasure.cardChoice(Number(slider.value), window.devicePixelRatio || 1));
        reflectScreenScale();
    };
    reflectScreenScale();
}

// The − / + buttons flanking each size slider nudge it by a small fixed step
// (Ken: the slider "grows uncontrollably quickly" when dragged right — the
// steppers give precise control). They dispatch the slider's own 'input' event so
// the existing persist/apply/clamp handlers run unchanged.
function initSliderSteppers() {
    const content = document.getElementById('settingsContent');
    if (!content) return;
    content.addEventListener('click', (e) => {
        const step = e.target.closest('.slider-step');
        if (!step) return;
        const slider = document.getElementById(step.dataset.target);
        if (!slider) return;
        // ⚠ THE CONTROL'S OWN RANGE, NOT A HARDCODED 0-100. These steppers were written
        // for the sizing sliders, which all run 0-100, and are now also used by the band
        // number boxes, whose ranges are different (the Context band cannot go below its
        // floor). Reading min/max off the element keeps the number on screen inside the
        // range the model will actually accept.
        const lo = slider.min === '' ? 0 : Number(slider.min);
        const hi = slider.max === '' ? 100 : Number(slider.max);
        const next = Math.max(lo, Math.min(hi, Number(slider.value) + Number(step.dataset.step)));
        slider.value = String(next);
        // ⚠ BOTH EVENTS. The steppers only ever fired 'input', which is what a slider
        // listens for - but a number box listens for 'change', because committing on
        // every keystroke would re-render the editor while somebody is still typing.
        // So the band boxes' + and - buttons moved the number on screen and committed
        // NOTHING: Ken set the Context band to three rows, watched the box say 3, and
        // saw one row on the panel. Nothing else here listens for 'change', so this
        // cannot double-fire an existing control.
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        slider.dispatchEvent(new Event('change', { bubbles: true }));
    });
}

// An Express Panel phrase was activated (single tap, or confirmed double tap). It
// is the user speaking, so it behaves like a selected response: spoken AND
// committed to history (Ken — "anything spoken is part of the conversation").
// Routed through the shared speak-as-a-turn path.
async function handleSpeakExpressItem(phrase) {
    if (phrase && phrase.clarify) return handleClarify(phrase);
    if (editedInSettings(phrase)) return;
    // A phrase with no words can never speak or take the floor (CR-041).
    if (!String(phrase.text || '').trim() && !String(phrase.speak || '').trim()) return;
    // In double-tap mode the general "any tap goes back" rule deliberately lets the
    // arming tap through, so the phrase that actually speaks puts the panel back here.
    if (!isAlwaysItem(phrase) && resetExpressPaging()) renderExpressPanel();
    await speakAsUserTurn(fillText(phrase.text), fillText(phrase.speak || phrase.text), 'express');
}

// --- Sound buttons (Ken, September 14 2026) ------------------------------------
/*
 * A tap plays the clip and MUTES THE MICROPHONE; a second tap stops it and the
 * microphone comes back as it was. Holding phrases stay quiet while it plays, and the
 * conversation record and the AI are told what was played.
 *
 * ⚠ A REAL MUTE, NOT "THE APP IS TALKING". While the app speaks, the microphone stays
 * on and only ignores what it hears, so the other person can talk over a placeholder.
 * That cannot work for a recording: the app ignores its own speech by matching the
 * words it knows it said, and it has no words for a song or somebody else's voice, so
 * the clip would be written down as the other person talking and answered by the AI.
 *
 * ⚠ THE CLIP IS LOADED BEFORE THE TAP, NOT DURING IT. An iPad only lets a page start
 * sound while it still counts a tap as recent, and waiting for the file to be read
 * first can spend that. So every sound on the panel is read into memory when the
 * panel is drawn, and the tap plays it at once.
 */
const audioUrls = new Map();   // stored clip name -> object URL, or null while loading
let audioPlayer = null;        // { item, el, finish(stopped) } while a clip plays
let audioTurnDone = null;      // the playing clip's turn, settled once it is recorded

/* Something else is taking the floor or opening the microphone while a clip plays.
 * Stop the clip and WAIT for its turn to be recorded first, so the order is right
 * (partner, sound, then what came next), the partner's words are recorded once, and
 * the microphone never opens while the recording is still audible (CR-064). The
 * clip's own turn then leaves listening to whatever preempted it. */
async function preemptSound() {
    if (!audioPlayer) return;
    audioPlayer.preempted = true;
    const turn = audioTurnDone;
    stopExpressAudio();
    if (turn) { try { await turn; } catch { /* recorded or not, carry on */ } }
}

function primeExpressAudio(items) {
    // Let go of clips no longer on the panel (CR-218): each stored clip name is new,
    // so a replaced or deleted sound used to stay in memory for the whole session -
    // up to 10 MB each. The clip that is playing is never let go of; a clip shown
    // again later is simply read again.
    const live = new Set((items || []).filter((i) => i && i.type === 'audio' && i.file).map((i) => i.file));
    for (const [name, url] of audioUrls) {
        if (live.has(name) || (audioPlayer && audioPlayer.item.file === name)) continue;
        if (url) URL.revokeObjectURL(url);
        audioUrls.delete(name);
    }
    for (const item of items || []) {
        if (!item || item.type !== 'audio' || !item.file || audioUrls.has(item.file)) continue;
        audioUrls.set(item.file, null);
        storage.readAudioFile(item.file)
            .then((blob) => {
                if (!blob) { if (!audioUrls.get(item.file)) audioUrls.delete(item.file); return; }
                // A tap while this was loading may already have made a URL; keep that one.
                if (audioUrls.get(item.file)) return;
                audioUrls.set(item.file, URL.createObjectURL(blob));
            })
            .catch(() => audioUrls.delete(item.file));
    }
}

// `abort` is for the conversation ending under the clip: it stops the sound AND drops
// the turn, so a half-played clip is never recorded into a conversation that is over.
function stopExpressAudio({ abort = false } = {}) {
    if (!audioPlayer) return;
    if (abort) audioPlayer.aborted = true;
    try { audioPlayer.el.pause(); } catch { /* already stopped */ }
    audioPlayer.finish(true);
}

function handlePlayAudioItem(item) {
    if (editedInSettings(item)) return;
    // The second tap on the playing button stops it; the listening comes back in
    // playAudioTurn, where the first tap is still waiting for the clip to end.
    if (audioPlayer && audioPlayer.item.id === item.id) { stopExpressAudio(); return; }
    // Switching to a different sound (CR-080): the first one's turn is still
    // recorded, but it hands its listening state to this one rather than turning the
    // microphone back on under it, and it takes the partner's words with it.
    let inherit = null;
    if (audioPlayer) {
        audioPlayer.replaced = true;
        inherit = { wasListening: !!audioPlayer.wasListening };
        stopExpressAudio();
    }
    if (!item.file) return;
    if (!isAlwaysItem(item)) resetExpressPaging();
    const turn = playAudioTurn(item, inherit);
    audioTurnDone = turn;
    turn.finally(() => { if (audioTurnDone === turn) audioTurnDone = null; });
}

// Plays the clip. Resolves { played, stopped }. Nothing in here may wait before
// play() is called, or an iPad refuses to start the sound.
async function playClip(item, opts = {}) {
    let url = audioUrls.get(item.file);
    if (!url) {
        const blob = await storage.readAudioFile(item.file);
        if (!blob) return { played: false, why: 'the sound file is missing from the data folder' };
        url = URL.createObjectURL(blob);
        audioUrls.set(item.file, url);
    }
    const el = new Audio(url);
    let finish = () => {};
    const ended = new Promise((resolve) => { finish = resolve; });
    el.onended = () => finish(false);
    el.onerror = () => finish(true);
    // Only state that still belongs to THIS clip is cleared afterwards (CR-080): a
    // second sound can start before this one's ending has run, and clearing the
    // shared record then would leave the new sound unstoppable and unmarked.
    const mine = { item, el, finish, wasListening: !!opts.wasListening };
    audioPlayer = mine;
    speakingUserStatement = true;   // holding phrases wait, as they do for speech
    renderExpressPanel();           // the button shows as playing
    try {
        await el.play();
    } catch (err) {
        if (audioPlayer === mine) { audioPlayer = null; speakingUserStatement = false; }
        renderExpressPanel();
        return { played: false, why: (err && err.message) || String(err) };
    }
    const stopped = await ended;
    if (audioPlayer === mine) { audioPlayer = null; speakingUserStatement = false; }
    renderExpressPanel();
    return { played: true, stopped: !!stopped, aborted: !!mine.aborted,
             preempted: !!mine.preempted, replaced: !!mine.replaced };
}

async function playAudioTurn(item, inherit = null) {
    // Everything up to play() is immediate - see playClip.
    // A sound that replaced another takes over its listening state, and the partner's
    // words already went with the first sound's turn (CR-080).
    const wasListening = inherit ? inherit.wasListening : isListening;
    const opensConversation = !inherit && conversationHistory.length === 0;
    const raw = inherit ? '' : heardPartnerText();
    stt.stopListening();   // the mute
    // The decision is the TAP, not the end of the sound (CR-138): stop the reading
    // clock and anything still on its way now. None of this waits, so the sound still
    // starts inside the tap, as an iPad requires.
    noteUserAction('express');
    metrics.paletteAbandoned('express sound');
    metrics.event(metrics.EV.EXPRESS_PHRASE);
    placeholders.stop();
    generationToken++;
    ui.setPaletteBusy(false);
    const result = await playClip(item, { wasListening });
    if (!result.played) {
        storage.logError('express-audio', `A sound button could not play: ${result.why}`);
        if (wasListening && !practiceMode) resumePartnerCapture();
        return;
    }
    if (result.aborted) return;   // the conversation ended under it - see stopExpressAudio

    // It played, so the user has taken the floor exactly as a spoken phrase does -
    // and the partner turn captured above is consumed (CR-003). Not before the
    // played check: a clip that failed resumes the SAME turn and must keep it.
    if (!practiceMode) stt.resetTranscript();
    // It played, so the user has taken the floor exactly as a spoken phrase does
    // (the bookkeeping for the tap was done before the sound started).
    currentPartnerText = '';
    clearPalette();

    const text = expressAudio.transcriptText(item);
    engine.selectResponse({ text });
    ui.showEngineState(engine.getSnapshot());
    await commitExchange(raw, text, -1, {
        audio: { file: item.file, label: item.label || '', kind: item.kind || 'sound', stopped: result.stopped },
    });

    if (opensConversation) {
        manualListenArmed = true;
        noteConversationStarted();
    }
    // Stopped by something that is taking the floor itself: that path decides about
    // listening, so two paths do not both restart it (CR-064).
    if (result.preempted) return;
    // Replaced by another sound, which now owns the listening (CR-080).
    if (result.replaced) return;
    if (practiceMode) { resumeOrIdle(); return; }
    // The unmute: listening comes back as it was before the sound.
    if (wasListening) { startFreshListening(); return; }
    const capture = convLogic.captureAfterUserSpeaks({
        opensConversation,
        armed: manualListenArmed,
        autoResume: autoResumeOn(),
    });
    if (capture) startFreshListening();
    else resumeOrIdle();
}

// --- Settings dialog ---

// --- Keyguard Design: emit a "Screen Openings.txt" describing each control on
// the main conversation screen, in DEVICE (screenshot) pixels — a physical
// keyguard is cut in real pixels, so everything is CSS px × devicePixelRatio.
// Each opening's Y has the window title-bar height added so it lines up with a
// full-screen screenshot (the page viewport sits below the title bar). X needs
// no offset on a maximized window (content left edge = screen left edge).

// Collect the main-UI controls, in reading order, as { name, el } pairs. Only
// laid-out (visible) elements are included.
function collectMainControls() {
    const out = [];
    const add = (el, name) => {
        if (!el) return;
        if (el.getClientRects().length === 0) return; // skip hidden / unlaid-out
        out.push({ el, name });
    };

    // Transcript (the conversation log box).
    add(document.getElementById('transcript'), 'Transcript');

    // Command Bar — the icon buttons (each keeps an accessible name).
    document.querySelectorAll('#listenControls button').forEach((b) =>
        add(b, b.getAttribute('aria-label') || b.textContent.trim() || b.id));

    // Response footprint — the four fixed cells (empty at rest, populated in a
    // conversation; either way four), then the regenerate button.
    let rN = 0;
    document.querySelectorAll('#responseOptions > .response-card-empty, #responseOptions > .response-cell')
        .forEach((c) => { rN += 1; add(c, `Response option ${rN}`); });
    const regen = document.getElementById('regenerateBtn');
    add(regen, regen ? (regen.getAttribute('aria-label') || regen.textContent.trim()) : null);

    // Express Panel buttons (phrases / partners / feelings / "In my own words").
    document.querySelectorAll('#epGrid .ep-btn').forEach((b) =>
        add(b, b.textContent.trim() || b.getAttribute('aria-label') || 'Express button'));

    return out;
}

// Measure every opening on the conversation screen, in screen pixels, for the
// keyguard design file (saveKeyguardDesign).
// The caller checks the zoom first: a zoomed page measures wrong.
function measureScreenOpenings() {
    // The bar above the app is WORKED OUT, not typed (Ken, November 27 2026): the
    // screen's height in the current orientation less the app's height. That is right
    // when the app fills the screen or nothing sits below it - the only way a keyguard
    // design works, and what the instructions say. In real fullscreen it comes out 0 by
    // itself. A taskbar below the app would be counted as if it were above it.
    const dpr = window.devicePixelRatio || 1;
    const titleBar = keyguardDesign.titleBarPx(screenDevicePxSize(), isLandscapeNow(),
        Math.round(layoutVH() * dpr));
    const px = (n) => Math.round(n * dpr); // CSS px → device/screenshot px

    const controls = collectMainControls();
    const lines = controls.map(({ el, name }) => {
        const r = el.getBoundingClientRect();
        const radCss = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
        const h = px(r.height);
        const w = px(r.width);
        const rad = px(radCss);
        const x = px(r.left + r.width / 2);
        const y = px(r.top + r.height / 2) + titleBar; // add title bar to Y
        // [ "name", "r", height, width, radius, xCenter, yCenter, 0, "C", "T", 0, 0, [], [] ],
        return `[ ${JSON.stringify(name)}, "r", ${h}, ${w}, ${rad}, ${x}, ${y}, 0, "C", "T", 0, 0, [], [] ],`;
    });

    const text = lines.join('\n') + '\n';

    return { lines, text, titleBar, dpr };
}

// --- Save keyguard design (Ken, November 27 2026; keyguard-design.js) -----------------
// One file the Volksswitch keyguard designer opens directly: the tablet, the
// orientation and every opening on the conversation screen, starting from Ken's
// default designer settings. It replaces the Screen Openings file and the Conversant
// layout file, both of which needed carrying into the designer by hand.

function isLandscapeNow() {
    return layoutVW() >= layoutVH();
}

// This screen in device pixels, { long, short }, snapped to a known size where the
// browser's rounding leaves it a pixel or two out.
function screenDevicePxSize() {
    const s = screenDevicePx();
    return { long: s.w, short: s.h };
}

// Can a design be saved right now? A tablet is chosen and matches this screen, or
// the screen has been measured at the present display scaling. Same test as the
// millimetre readings use, so the button and the readings never disagree.
function keyguardDesignReady() {
    return !!currentMmPerCssPx();
}

function reflectKeyguardDesignButton() {
    const btn = document.getElementById('saveKeyguardDesignBtn');
    if (btn) btn.disabled = !keyguardDesignReady();
}

async function saveKeyguardDesign() {
    const title = 'Save keyguard design';
    if (!keyguardDesignReady()) return;
    // A zoomed page measures every opening wrong, and the error only shows once the
    // plastic is cut. Zoom is blocked, but browser and system zoom are out of reach.
    if (Math.abs(zoomScale() - 1) > 0.01) {
        await showNotice({ title, buttonLabel: 'OK',
            body: 'The screen is zoomed, so the measurements would be wrong. Reset the zoom to 100% and try again.' });
        return;
    }
    const dpr = window.devicePixelRatio || 1;
    const { lines } = measureScreenOpenings();
    let design;
    try {
        design = keyguardDesign.buildDesign({
            choice: storage.loadScreenScale(),
            landscape: isLandscapeNow(),
            openings: lines,
            screen: screenDevicePxSize(),
            mmPerPx: currentMmPerCssPx() / dpr,
        });
    } catch (err) {
        await showNotice({ title, buttonLabel: 'OK', body: err.message || String(err) });
        return;
    }
    // On a computer with a data folder it is written there; anywhere else (a tablet,
    // whose data folder is private to the browser) it is offered as a download.
    const toFolder = storage.hasVisibleDataFolder();
    try {
        let where;
        if (toFolder) {
            await storage.writeFile(design.fileName, design.json);
            where = `"${design.fileName}" is in your data folder.`;
        } else {
            dataTransfer.downloadText(design.fileName, design.json, 'application/json');
            where = platform.isIOS()
                ? `Choose "Save to Files" in the sheet that appears.`
                : 'Your browser will save or share the file.';
        }
        await showNotice({ title, buttonLabel: 'OK',
            body: `${where} It opens in the Volksswitch keyguard designer, or attach it to an email to the person making your keyguard.` });
    } catch (err) {
        storage.logError('keyguard design save', err.message || String(err));
        await showNotice({ title, buttonLabel: 'OK',
            body: `Could not save the file: ${err.message || 'unknown error'}` });
    }
}

function initSettingsTabs() {
    const tablist = document.getElementById('settingsTabs');
    const tabs = Array.from(tablist.querySelectorAll('.settings-tab'));
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-orientation', 'vertical');   // the tabs stack in a column
    tabs.forEach(tab => {
        tab.setAttribute('role', 'tab');
        const on = tab.classList.contains('active');
        tab.tabIndex = on ? 0 : -1;            // roving tabindex: one Tab stop for the strip
        tab.setAttribute('aria-selected', String(on));
        // Tie each tab to its panel, so a screen reader can say which panel it is and
        // jump into it (CR-109).
        const name = tab.dataset.tab;
        tab.id = tab.id || `settingsTab-${name}`;
        const panel = document.querySelector(`#settingsContent .tab-panel[data-tab="${name}"]`);
        if (panel) {
            panel.id = panel.id || `settingsPanel-${name}`;
            panel.setAttribute('role', 'tabpanel');
            panel.setAttribute('aria-labelledby', tab.id);
            tab.setAttribute('aria-controls', panel.id);
        }
        tab.addEventListener('click', () => activateSettingsTab(tab, false));
    });
    // Up/Down arrows move BETWEEN tabs (Ken, July 2026 — the tabs stack in a
    // vertical column, so up/down is the natural axis). The strip is a single Tab
    // stop (roving tabindex), so a physical-keyboard user doesn't have to Tab
    // through every tab AND its content to reach another tab — they Tab to the
    // strip once, arrow to the tab they want, then Tab on into the panel content.
    tablist.addEventListener('keydown', (e) => {
        const i = tabs.indexOf(document.activeElement);
        if (i < 0) return;
        let j = -1;
        if (e.key === 'ArrowDown') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        else return;
        e.preventDefault();
        activateSettingsTab(tabs[j], true);   // move focus + switch the tab
    });
}

// Select a Settings tab: show its panel, update the roving tabindex + aria state,
// optionally move focus to it (arrow-key navigation), and run its side effects.
// "Use the whole screen" (Ken, August 3 2026). ONE mechanism for every platform,
// capability-gated rather than forked, per the standing platform rule: the standard
// Fullscreen API with WebKit's prefixed spelling behind it. Where neither exists the
// call is a no-op and the app looks exactly as it did before.
//
// WHY THE API RATHER THAN THE MANIFEST. `display: "fullscreen"` is only consulted
// when the app is INSTALLED, is reported to fall back to standalone on desktop
// Chromium, and does nothing at all for someone running in a browser tab — which is
// how the iPad's Conversation mode works, and how anyone tries the app before
// deciding to install it. The API covers every one of those cases. The manifest hint
// is declared as well (display_override), since it costs nothing where ignored.
//
// The gain is vertical, which is the scarce axis (Rule 2), and it MOVES EVERY
// KEYGUARD HOLE — measured: the dock keeps its cell sizes but translates down by the
// full height gained, and the command bar's cells change height. That is why it is
// a setting rather than unconditional behavior.
// NOT OFFERED ON WebKit -- measured on Ken's iPad (iPadOS 26.6, Safari 26.6,
// August 3 2026), where it has no upside in either mode and a large downside in one:
//
//   Home Screen app -- NOTHING to hide. There is no title bar, only the iOS status
//     bar, and fullscreen does not displace that, so the layout is identical whether
//     it is on or off.
//   Safari tab      -- actively breaks the app. Settings closes and its button goes
//     dead (WebKit appears to refuse showModal() while the page is fullscreen), the
//     Listen button latches on and cannot be tapped off, and Safari overlays its own
//     persistent exit-X. The one control that could turn the setting back off is the
//     one that stops working, so this is a trap, not an inconvenience.
//
// Gating the REQUEST rather than only hiding the checkbox is the load-bearing half:
// a profile that already has the setting saved true -- Ken's iPad does, from testing
// -- would otherwise stay broken with the off-switch hidden. This makes a stored true
// inert everywhere it cannot work.
//
// Capability-shaped rather than a fork, per the standing rule: on Chromium isIOS() is
// false and every line below runs exactly as it did.
function requestAppFullscreen() {
    if (platform.isIOS()) return;
    if (!storage.loadFullscreen()) return;
    const el = document.documentElement;
    const request = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!request || document.fullscreenElement || document.webkitFullscreenElement) return;
    try {
        // navigationUI is honoured where supported and ignored elsewhere; the
        // prefixed WebKit form takes no options, which is harmless.
        const r = request.call(el, { navigationUI: 'hide' });
        if (r && typeof r.catch === 'function') r.catch(() => { /* refused — stay windowed */ });
    } catch { /* unsupported or blocked by policy — stay windowed, never break Start */ }
}

// Whether the page is ACTUALLY filling the screen right now — not whether the
// setting asks for it. The two come apart in both directions: a request can be
// refused (no user activation, or policy), and Esc leaves fullscreen without
// changing the setting. Anything that measures the screen must use this one.
// Hold the screen upright or sideways, as Settings says (orientation-lock.js). The
// lock only lasts while the app is on screen, so this runs on the Start tap, when
// full screen starts, and when the app comes back into view. ANDROID ONLY (Ken,
// October 8 2026): it was measured working there as an installed app, an iPad has no
// way to do it, a Surface refused even installed, and MacBooks do not rotate. The
// status line in Settings reports what the device did.
async function applyScreenOrientation() {
    if (!platform.isAndroid()) return;
    const setting = storage.loadScreenOrientation();
    const outcome = await orientationLock.apply(setting);
    const status = document.getElementById('screenOrientationStatus');
    if (!status) return;
    const text = orientationLock.describeResult(setting, outcome,
        isReallyFullscreen() || platform.isStandalone());
    status.textContent = text;
    status.hidden = !text;
}

function isReallyFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

// Toggling "Use the whole screen" from inside Settings painted the conversation
// screen (transcript, Command Bar, Response Palette, dock) OVER the Settings panel
// (Ken, August 3 2026). Not a z-index or a layout fault: a modal <dialog> and a
// fullscreen element BOTH live in the TOP LAYER, which paints in the order things
// were ADDED to it. showModal() promoted Settings; the toggle then promoted
// document.documentElement -- the whole page -- ABOVE it.
//
// The reported "closing and reopening Settings resets the display" is the tell, and
// the only thing that explains it: reopening re-adds the dialog to the top layer,
// which puts it back on top. So do that re-promotion ourselves, in place.
//
// ONLY the entering direction is broken. Leaving fullscreen REMOVES documentElement
// from the top layer, leaving the dialog alone up there, so it needs no repair --
// hence the isReallyFullscreen() guard, which also keeps Esc from causing a pointless
// close/reopen flicker.
//
// WHY IN PLACE RATHER THAN DEFERRING THE FULLSCREEN CHANGE UNTIL SETTINGS CLOSES:
// the Keyguard Design tab reads isReallyFullscreen() to decide whether a title-bar
// offset exists, and Generate Screen Openings measures the LIVE layout -- both from
// inside Settings. Deferring would let someone turn fullscreen on and then generate
// an openings file believing they were in a mode they were not actually in, which is
// the exact trap 0.6.4 closed. The state has to be honest while the panel is open.
//
// Safe to close() here: the only 'close' listener on this dialog is help-mode's reset(),
// which merely disarms spoken help - harmless, because an armed tap cannot reach the
// fullscreen checkbox. ANY NEW 'close' listener on #settingsDialog will also run on
// every fullscreen re-promotion, so do not add one: dialog cleanup runs explicitly in
// the Close handler, never on 'close' (CR-199). The active tab, scroll
// position and field values all live in the DOM and survive. Focus is put back where
// it was so that a reparented on-screen keyboard comes straight back from the
// focusout/focusin round trip.
function repromoteSettingsOverFullscreen() {
    const dlg = document.getElementById('settingsDialog');
    if (!dlg || !dlg.open || !isReallyFullscreen()) return;
    const focused = document.activeElement;
    dlg.close();
    dlg.showModal();
    const restore = (focused && focused !== document.body && dlg.contains(focused))
        ? focused
        : document.getElementById('settingsHeader');
    restore?.focus();
}

function exitAppFullscreen() {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (!exit || !(document.fullscreenElement || document.webkitFullscreenElement)) return;
    try {
        const r = exit.call(document);
        if (r && typeof r.catch === 'function') r.catch(() => {});
    } catch { /* already out, or refused */ }
}

// --- Collapsible setting sections ------------------------------------------------
//
// Settings tabs are ONE column (Ken, August 11 2026: "the two-column, reflow, layouts
// don't work well"). Columns existed to fit the denser tabs without scrolling, which
// this audience needs; sections buy that height back a better way — a tab opens as a
// short list of headings, all of them closed.
//
// EVERY control is inside a section (Ken, August 11 2026: "if no other section makes
// sense then create one just for that control"). A group that used to be a lone
// self-labelling checkbox or button now carries a heading of its own in index.html, so
// there is no such thing as a control sitting loose between sections.
//
// The wrapping itself lives in sections.js, shared with the Controls editor, which
// builds its sections at runtime rather than declaring them in index.html.
function makeGroupsCollapsible(panel) {
    if (panel) makeCollapsible(panel, panel.dataset.tab);
}

function activateSettingsTab(tab, focus) {
    document.querySelectorAll('#settingsTabs .settings-tab').forEach(t => {
        const on = t === tab;
        t.classList.toggle('active', on);
        t.tabIndex = on ? 0 : -1;
        t.setAttribute('aria-selected', String(on));
    });
    document.querySelectorAll('#settingsContent .tab-panel').forEach(p => p.classList.remove('active'));
    const panel = document.querySelector(`.tab-panel[data-tab="${tab.dataset.tab}"]`);
    panel.classList.add('active');
    if (focus) tab.focus();
    handleSettingsTab(tab.dataset.tab);
    // After handleSettingsTab, never before: the Controls / Express / Practice tabs
    // build their contents there. Idempotent, so a re-visited tab keeps whatever the
    // user had opened.
    makeGroupsCollapsible(panel);
}

/**
 * Take the user to one specific control in Settings, with its section open.
 *
 * Every section starts CLOSED (Rule 18), so a jump that only switches tabs promises
 * a control and delivers a list of headings. That is exactly what the pre-start
 * "Add an API key" button did — it named the field and landed the user on the
 * General tab with the API Key section shut. Any future jump into Settings carries
 * the same obligation, which is why this is one function rather than a line at each
 * call site.
 *
 * Opens EVERY section above the control, not just the one holding it: a sub-section
 * opened inside a shut parent is no use.
 *
 * Deliberately does NOT focus the control — focusing a text field raises the
 * on-screen keyboard over the panel the user was sent here to read, which is why
 * openSettings parks focus on the header in the first place.
 *
 * @param {string} id  the control's element id
 */
function revealSetting(id) {
    const el = document.getElementById(id);
    if (!el) return;

    // The control may be on a tab that isn't showing. Switching tabs also BUILDS that
    // tab's sections (they are made collapsible on first visit), so this has to come
    // before anything that looks for a <details> around the control.
    const panel = el.closest('.tab-panel');
    if (panel && !panel.classList.contains('active')) {
        const tab = document.querySelector(`#settingsTabs .settings-tab[data-tab="${panel.dataset.tab}"]`);
        if (tab) activateSettingsTab(tab, false);
    }

    for (let d = el.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true;
    el.scrollIntoView({ block: 'center' });
}

// The names the typing suggestions offer from the start (Ken, October 25 2026): the
// people and places in About Me, the user's own names, and the "Words the voice gets
// wrong" list - never the respellings, and never anything marked Private, since a
// suggestion is on screen while someone else may be watching. Read on every prediction,
// so an edit in About Me shows at once.
function knownNamesForTyping() {
    const read = (fn) => { try { return fn() || []; } catch { return []; } };
    return learnedWordsEditor.namesForTyping({
        people: read(() => relationships.listPeople()),
        places: read(() => places.listPlaces()),
        ownNames: read(() => ['name_preferred', 'name_full', 'nickname'].map((key) => ({
            value: worldview.getField(key),
            private: worldview.effectivePrivacy(key) === 'private',
        }))),
        spokenWords: read(() => storage.loadSpokenWords()),
    });
}

// On the Buttons & Keyboard tab the user changes keyboard layout/position but
// there's no text field to type into, so show the keyboard as a live preview of
// the CHOSEN dock. Any other tab takes the preview down.
function handleSettingsTab(tabName) {
    // About Me renders into its own tab-panel and keeps the on-screen keyboard up
    // (a preview when no field is focused; a typing keyboard once a card field is).
    // Every tab but Express puts the panel back in the dock. Done first so no path
    // can leave it hosted in a dialog that is about to show something else.
    hostExpressPanel(tabName === 'express');
    if (tabName === 'aboutme') { worldviewUI.open(); return; }
    // The panel is now live beside the editor, so the editor is a view of the panel
    // as it will actually appear, edited in place. The keyboard shares the same dock
    // band, so it covers the panel once a field is focused and the two swap — which
    // is tolerable on a Settings surface in a way it would not be during a
    // conversation. In physical-keyboard mode there is no conflict at all.
    if (tabName === 'express') {
        expressEditor.render();
        wireExpressTabSections();
        learnedWordsEditor.render();
        // On this tab the Express Panel is the thing being worked on, so it must be
        // visible whenever the user is not actually typing (Ken, August 23 2026).
        // Focus leaving a phrase box now puts the panel back by itself.
        keyboard.setHideOnBlur(true);
        syncExpressTabDock();
        return;
    }
    keyboard.setHideOnBlur(false);
    if (tabName === 'commands') { controlEditor.render(); keyboard.hideKeyboard(); return; }
    if (tabName === 'speech') spokenWordsEditor.render();
    if (tabName === 'placeholders') { placeholderEditor.render(); return; }
    if (tabName === 'practice') { renderPracticePanel(); keyboard.hideKeyboard(); return; }
    // Reads every saved conversation off disk, so it is drawn when the tab opens rather
    // than with the rest of Settings.
    if (tabName === 'review') { keyboard.hideKeyboard(); void reviewUI.renderList(document.getElementById('reviewPanel')); return; }
    // Rendered on open rather than at Settings-open: reading every conversation log
    // off disk is the most expensive thing in this panel, and it is pointless on the
    // ten other tabs. Keeps the keyboard available — the note field is typed into.
    if (tabName === 'troubleshooting') { renderTroubleshooting(); return; }
    // A folder chosen on the General tab since Settings opened shows the checkbox now.
    if (tabName === 'about') refreshDeleteFolderRow();
    // hideKeyboard (not previewHide) so leaving any tab forcibly drops the keyboard
    // even if a field there still holds stale focus (e.g. an About Me card field whose
    // focusout was suppressed while Settings is open). The layout controls used to
    // live on the Buttons tab and previewed the keyboard here; they moved to the
    // Express tab, so that preview moved with them into syncExpressTabDock.
    keyboard.hideKeyboard();
}

/**
 * WHICH OF THE TWO THE DOCK SHOWS WHILE THE EXPRESS TAB IS OPEN.
 *
 * They occupy the same rectangle by design (Rule 9: the panel is grid-congruent with
 * the keyboard so one keyguard overlays both), so only one can be up. The rule is in
 * one sentence: choosing a layout shows the KEYBOARD, because that is when the key
 * positions and the letter and number pages are what you need to see; everything else
 * shows the PANEL, because the panel is what is being administered.
 *
 * Driven by which section is open rather than by a toggle the user has to find and
 * remember to put back. A toggle would be a mode, and being stuck in a mode with no
 * obvious way out is the failure this is fixing. Leaving the field or opening any other
 * section puts the panel back; the keyboard has no Hide key (CR-177).
 */
let expressAutoFocusedBox = false;

function syncExpressTabDock() {
    const grid = document.querySelector('#settingsDialog [data-help="expressKeyboard"] details');
    const wantKeyboard = !!(grid && grid.open) && storage.loadKeyboardMode() === 'onscreen';
    if (wantKeyboard) { keyboard.previewShow(storage.loadKeyboardDock()); return; }
    // ⚠ EXCEPT WHEN THE EDITOR HAS JUST PUT THE CARET IN A NEW BOX ITSELF. "Add a
    // phrase" rebuilds the editor, and rebuilding re-creates the <details> elements,
    // so restoring their open state fires `toggle` -- which lands here on the very
    // next tick and took the keyboard straight back down again, one tick after Add
    // had raised it (Ken, August 27 2026: "the Express Panel is still displayed
    // rather than the keyboard... if I click outside of the box and then back in,
    // the keyboard appears" -- clicking back in works precisely because nothing
    // rebuilds, so no toggle fires).
    //
    // ⚠ THE SIGNAL IS THE EDITOR SAYING SO, NOT A READ OF WHERE FOCUS IS. Reading
    // live focus looks equivalent and is not: a tap on a section heading is supposed
    // to put the panel back, and whether that tap has moved focus off the box yet is
    // a browser detail we would then be depending on. An explicit one-shot answers
    // the only question that matters -- "did the app itself just move the caret?" --
    // and a heading tap can never set it.
    // NOT consumed on read: one rebuild fires SEVERAL toggles (opening a section
    // closes the others, and each of those is its own event), so a one-shot was eaten
    // by the first and the second still hid the keyboard. It is cleared by the next
    // pointerdown instead, which is deterministic -- no reliance on which queued task
    // runs first -- and is exactly the moment the user could be asking for the panel.
    if (expressAutoFocusedBox) return;
    keyboard.hideKeyboard();
}

/**
 * Watch the Express tab's sections so the dock follows them. Opening the layout
 * section brings the keyboard up; opening any other section closes the layout section
 * and puts the panel back, so the two can never both be asking for the dock.
 */
/**
 * THE BACKSTOP, and on this tab it is the primary mechanism rather than a safety net.
 *
 * The focus rules in keyboard.js decide things from focusin/focusout, which is right
 * for a form but fragile here: whether a tap on a heading, a toolbar icon or the panel
 * itself moves focus at all varies by browser and by whether the target is focusable,
 * and a rule that only sometimes fires is worse than no rule. So on the Express tab a
 * POINTERDOWN anywhere that is not a text box and not the keyboard puts the panel
 * back. It asks the question the user is actually asking - "am I typing right now?" -
 * and it needs no focus event to answer it.
 *
 * Not applied anywhere else: on every other tab the keyboard staying up through a tap
 * on Save is deliberate and was fixed that way on purpose.
 */
/**
 * KEEP A DROPDOWN'S LIST BELOW ITS OWN LABEL.
 *
 * A native <select> decides for itself which way its list opens: near the bottom of the
 * window the browser opens it UPWARD, where it covers the select's own label and comes
 * to rest directly under the label of the control ABOVE - so the options read as
 * belonging to the wrong setting. Ken hit this on "Telling context buttons apart",
 * whose list appeared under "Measured in".
 *
 * There is no way to force the direction: it is the platform's popup, not ours, and no
 * CSS or attribute reaches it. What we CAN do is remove the reason - if the control is
 * not near the bottom, the browser opens downward. So on pointerdown, if the select
 * sits in the lower part of its scrolling panel, scroll it up first. The list then
 * opens below it, under its own label.
 *
 * Done on pointerdown rather than focus so the scroll lands BEFORE the popup is
 * positioned; a focus handler fires too late on some browsers.
 *
 * ⚠ MOUSE AND PEN ONLY, NEVER A FINGER (Ken's Android tablet report, October 15 2026:
 * "When I tap on the list to choose a partner voice, the section closes"). A touch
 * browser decides what a tap HIT when the finger lifts, by looking at what is under it
 * then - so scrolling the panel between finger-down and finger-up moved the select out
 * from under the finger and the tap landed on whatever slid into its place: here the
 * next section's heading, which opened it and shut the one the user was in. Same shape
 * as the v0.2.24 keyboard-hide ghost click. A mouse click goes to the element pressed,
 * so it is unaffected. Android shows a select as a centered list anyway, so there is
 * no direction to fix there.
 */
function keepDropdownsOpeningDownward(scroller) {
    scroller.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') return;
        const sel = e.target instanceof Element ? e.target.closest('select') : null;
        if (!sel) return;
        const box = scroller.getBoundingClientRect();
        const here = sel.getBoundingClientRect();
        // "Near the bottom" = not enough room under it for a short list.
        const roomBelow = box.bottom - here.bottom;
        if (roomBelow >= 180) return;
        scroller.scrollTop += here.top - box.top - 24;   // bring it near the top
    }, true);
}

function wireExpressTabDockBackstop(panel) {
    panel.addEventListener('pointerdown', (e) => {
        // Any tap ends the "the editor just moved the caret here" exemption, whatever
        // the tap turns out to be -- cleared before the early returns below so a tap
        // that keeps the keyboard up still cancels it.
        expressAutoFocusedBox = false;
        const t = e.target instanceof Element ? e.target : null;
        if (!t) return;
        if (t.closest('#expressEditor input, #expressEditor textarea')) return;  // they ARE typing
        if (t.closest('#appKeyboard')) return;                                   // using the keys
        const grid = panel.querySelector('[data-help="expressKeyboard"] details');
        if (grid && grid.open) return;   // the layout section is meant to show the keyboard
        keyboard.hideKeyboard();
    }, true);
}

function wireExpressTabSections() {
    const panel = document.querySelector('#settingsDialog .tab-panel[data-tab="express"]');
    if (!panel || panel.dataset.dockWired === '1') return;
    panel.dataset.dockWired = '1';
    wireExpressTabDockBackstop(panel);
    panel.addEventListener('toggle', (e) => {
        const det = e.target;
        if (!(det instanceof HTMLDetailsElement)) return;
        // Closing the others is sections.js's job now (one section open at a time),
        // so this only has to follow whatever ended up open.
        syncExpressTabDock();
    }, true);   // capture: <details> toggle does not bubble
}

// Show only the controls relevant to the chosen dock: side → which-side + side
// layout; bottom → bottom layout. Keeps Settings from implying both docks exist
// at once now that it's a single choice.
function reflectOptionsArrangement() {
    const radio = document.querySelector(
        `input[name="optionsArrangement"][value="${storage.loadOptionsArrangement()}"]`);
    if (radio) radio.checked = true;
}

// After a suggested layout has been written to storage: bring every part of the
// screen and the Settings controls into line with it.
function applySuggestedLayoutLive() {
    const dock = storage.loadKeyboardDock();
    keyboard.setSideLayout(storage.loadSideLayout());
    keyboard.setBottomLayout(storage.loadBottomLayout());
    keyboard.setKeyboardDock(dock);
    applyConversationDockClasses();
    renderExpressPanel();
    applyButtonSizing();
    const dockRadio = document.querySelector(`input[name="keyboardDock"][value="${dock}"]`);
    if (dockRadio) dockRadio.checked = true;
    const b = document.getElementById('bottomLayoutSelect');
    const sd = document.getElementById('sideLayoutSelect');
    if (b) b.value = storage.loadBottomLayout();
    if (sd) sd.value = storage.loadSideLayout();
    updateKeyboardPositionGroups();
    reflectOptionsArrangement();
}

function updateKeyboardPositionGroups() {
    const dock = storage.loadKeyboardDock();
    const side = dock === 'side';
    const set = (id, show) => {
        const el = document.getElementById(id);
        if (el) el.style.display = show ? '' : 'none';
    };
    set('sidePositionGroup', side);
    set('sideLayoutGroup', side);
    set('bottomLayoutGroup', !side);
}

function populateVoiceSelect() {
    const select = document.getElementById('voiceSelect');
    const voices = tts.usableVoices(storage.loadShowNoveltyVoices());
    const savedURI = storage.loadVoiceURI();
    select.innerHTML = '';

    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = 'Browser default';
    select.appendChild(defaultOpt);

    voices.forEach(voice => {
        const opt = document.createElement('option');
        opt.value = voice.voiceURI;
        opt.textContent = tts.voiceLabel(voice);
        if (voice.voiceURI === savedURI) opt.selected = true;
        select.appendChild(opt);
    });
}

// Practice partner voice select — same voice list, with an "Auto" default that
// picks a voice different from the user's own.
function populatePartnerVoiceSelect() {
    const select = document.getElementById('partnerVoiceSelect');
    if (!select) return;
    const voices = tts.usableVoices(storage.loadShowNoveltyVoices());
    const saved = storage.loadPartnerVoice();
    select.innerHTML = '';

    const autoOpt = document.createElement('option');
    autoOpt.value = '';
    autoOpt.textContent = 'Auto (a voice that isn\'t yours)';
    select.appendChild(autoOpt);

    voices.forEach(voice => {
        const opt = document.createElement('option');
        opt.value = voice.voiceURI;
        opt.textContent = tts.voiceLabel(voice);
        if (voice.voiceURI === saved) opt.selected = true;
        select.appendChild(opt);
    });
}

function fillLayoutSelect(select, layouts, selectedId) {
    select.innerHTML = '';
    layouts.forEach(({ id, name }) => {
        const opt = document.createElement('option');
        opt.value = id;
        // Show only the human-readable name — the S1/B1 ids are internal and mean
        // nothing to the user; the id stays as the option's value.
        opt.textContent = name;
        if (id === selectedId) opt.selected = true;
        select.appendChild(opt);
    });
}

// A folder just became available — either the user picked one, or they let the app
// back into the one it already remembered. Reconcile every user-owned file against
// it (adopt the on-disk copy where it exists, promote the localStorage cache where
// it doesn't — the v0.2.25 rule) and redraw everything that reads from it.
//
// Shared rather than inlined at each call site, because the list is long and the
// cost of an omission is silent: the settings-profile list was left out of the pick
// handler, so a user who connected their folder from Settings saw NO profiles until
// they closed the panel and opened it again, and reasonably concluded the profiles
// had been lost (Ken, Android tablet, August 31 2026).
async function adoptDataFolder() {
    try { await worldview.syncToFolder(); } catch { /* best-effort */ }
    try { await relationships.syncToFolder(); } catch { /* best-effort */ }
    try { await places.syncToFolder(); } catch { /* best-effort */ }
    try { await topics.syncToFolder(); } catch { /* best-effort */ }
    try { await practiceLibrary.syncToFolder(); } catch { /* best-effort */ }
    try { await voiceProfile.syncToFolder(); } catch { /* best-effort */ }
    try { await expressPanel.syncToFolder(); } catch { /* best-effort */ }
    renderExpressPanel();
    try { await controlPhrases.syncToFolder(); } catch { /* best-effort */ }
    try { await placeholderPhrases.syncToFolder(); } catch { /* best-effort */ }
    applyControlPhrases();
    updateFolderDisplay();
    // Both of these read FROM the folder, so both show an empty state until one is
    // connected — and neither was redrawn when one was. The backup list has the same
    // fault as the profile list and is fixed in the same place rather than waiting to
    // be reported separately.
    //
    // The panel may not even be open (the reconnect card runs before the conversation
    // starts), in which case these are cheap no-ops against hidden elements.
    try { await renderSettingsProfiles(); } catch { /* best-effort */ }
    try { await renderBackupList(); } catch { /* best-effort */ }
}

function updateFolderDisplay() {
    const nameEl = document.getElementById('dataFolderName');
    const name = storage.getDataFolderName();
    if (name) {
        nameEl.textContent = name;
        nameEl.classList.remove('placeholder');
    } else {
        nameEl.textContent = 'No folder selected';
        nameEl.classList.add('placeholder');
    }

    // On a platform with no folder picker (iPad), the app stores data in the
    // browser's own private storage and there is nothing for the user to choose.
    // Offering "Choose Folder" there would be an invitation to a dead end, so the
    // whole control is swapped for an explanation of where the data actually is
    // and how safe it is. Keyed off capability, never off the user-agent — iPadOS
    // Safari claims to be a Mac.
    const deviceMode = !storage.supportsUserChosenFolder();
    const pickBtn = document.getElementById('pickFolderBtn');
    if (pickBtn) pickBtn.hidden = deviceMode;
    // The group's label still has to swap: "Data Folder" names a thing that does
    // not exist on a tablet. The explanatory hint that used to sit under it was
    // removed with the rest of the per-control help (Ken, Aug 1 2026) and now
    // lives in the manuals, so the label carries the distinction on its own.
    const folderLabel = document.getElementById('dataFolderLabel');
    if (folderLabel) {
        folderLabel.textContent = deviceMode ? 'Where Your Data Is Kept' : 'Data Folder';
    }
    updateStorageDurability(deviceMode);
}

// What to tell the user when the save check failed. Plain words, and what to do.
//
// ⚠ BE EXACT ABOUT WHAT IS LOST, which is less than it sounds. Settings live in the
// browser's own storage, and About Me, people, places, topics, the Express Panel, the
// Commands phrases and practice scenarios each keep a browser copy too, so all of that
// survives. What needs files: conversations, sound buttons and documents. Saying
// "nothing is saved" would send somebody to redo work that was kept.
function saveCheckMessage(check, deviceMode) {
    const kept = 'Your settings, About Me, people, places and Express Panel are still kept. ' +
        "What isn't saved: your conversations, and you can't add sound buttons or documents.";
    if (check.reason === 'browser-cannot-write') {
        if (platform.isIOS()) {
            // No version number: Safari reports a frozen one (Ken's iPad on 27 said 18.7).
            // What is known for certain is that saving arrived in iPadOS 26.
            return "Conversant can't save files on this iPad, because its version of iPadOS is older than 26. " +
                `${kept} To fix it, update the iPad in its Settings app, under ` +
                'General → Software Update, then open Conversant again.';
        }
        return `Conversant can't save files in this browser. ${kept} ` +
            'To fix it, use the latest version of Chrome or Edge.';
    }
    return deviceMode
        ? "Conversant couldn't save a test file on this device just now, so your information may not be kept. " +
          'Close Conversant completely and open it again. If this message comes back, send a problem report.'
        : "Conversant couldn't save a test file in your data folder just now, so your information may not be kept. " +
          'Check that the folder still exists and that you can save files in it, then choose it again. ' +
          'If this message comes back, send a problem report.';
}

// Report whether the browser has promised to keep this data. Only shown where it
// can actually be in doubt (device storage): measured on an iPad July 30 2026,
// persistence is granted to a Home Screen app and REFUSED in a browser tab, and a
// refused origin is erased after seven days without use. A user whose data can
// evaporate is entitled to know that before it happens, not after.
async function updateStorageDurability(deviceMode) {
    const row = document.getElementById('storageDurabilityRow');
    if (!row) return;
    const statusEl = document.getElementById('storageDurabilityStatus');
    const btn = document.getElementById('makeStorageDurableBtn');

    // ⚠ CAN IT SAVE AT ALL comes first (Ken, November 23 2026). This line used to say
    // "Your data is safe on this device" on an iPad that could not write a single file,
    // because it only asked whether the browser had promised not to erase the storage.
    // A failed save check is shown everywhere, folder or not, and nothing after it is.
    const check = storage.lastSaveCheck();
    if (check && !check.ok) {
        row.hidden = false;
        statusEl.textContent = saveCheckMessage(check, deviceMode);
        statusEl.className = 'setting-hint storage-warn';
        if (btn) btn.hidden = true;
        return;
    }

    row.hidden = !deviceMode;
    if (!deviceMode) return;

    const status = await storage.getStorageStatus();
    const room = status.quotaMB ? ` About ${status.quotaMB.toLocaleString()} MB of room.` : '';

    if (!status.supported) {
        statusEl.textContent = 'This browser cannot promise to keep your data. Export a backup regularly.';
        statusEl.className = 'setting-hint storage-warn';
        if (btn) btn.hidden = true;
        return;
    }
    if (status.persisted) {
        statusEl.textContent = `Your data is safe on this device — the browser has promised not to clear it.${room}`;
        statusEl.className = 'setting-hint storage-ok';
        if (btn) btn.hidden = true;
    } else {
        statusEl.textContent = 'Your data is NOT protected yet. This browser may erase it after about a week ' +
            'without use. Tap below to ask it not to — and export a backup either way.';
        statusEl.className = 'setting-hint storage-warn';
        if (btn) btn.hidden = false;
    }
}

let pricingData = null;

async function loadPricing() {
    if (pricingData) return pricingData;
    try {
        const resp = await fetch('data/pricing.json');
        if (!resp.ok) throw new Error(`pricing ${resp.status}`);
        pricingData = await resp.json();
        return pricingData;
    } catch {
        // ⚠ MUST MOVE WITH app/data/pricing.json AND suggest-anthropic.js's MODEL
        // (CR-139). Not kept for the session, so a later call tries the file again.
        return {
            model: 'claude-sonnet-5-6',
            inputCostPerMillionTokens: 2, outputCostPerMillionTokens: 10,
            cacheWriteMultiplier: 1.25, cacheReadMultiplier: 0.05,
        };
    }
}

async function updateUsageDisplay() {
    const usage = storage.loadUsage();
    const pricing = await loadPricing();
    // The AI is not the only thing the user pays for once the paid backends are in
    // use: transcription bills per second of audio and the voice bills per
    // character. Showing only the token cost would understate the bill on exactly
    // the platform (iPad) where both paid services are the normal configuration.
    const sttSeconds = storage.loadSttSeconds();
    const ttsCharacters = storage.loadTtsCharacters();
    // Prompt-cached input is billed at three different rates, so the three buckets
    // are priced separately. Getting this wrong is not cosmetic: the API reports
    // input_tokens as the UNCACHED REMAINDER, so pricing that one number alone
    // would under-report the bill by the hit rate (~90% on the generation call).
    const inputRate = pricing.inputCostPerMillionTokens / 1_000_000;
    // ⚠ PRICED AT THE RATES OF THE SERVICE ACTUALLY CHOSEN, not at one service's.
    // The two are not close — Azure hears at about twice Deepgram's price and speaks
    // at about half it — so using one set of rates for both would overstate hearing
    // and understate speaking by roughly a factor of two each, in a product whose
    // whole funding model is "you pay only for what you use". A cost display that
    // reads wrong is worse than none.
    //
    // KNOWN APPROXIMATION, and it is the honest one available: the counters are
    // totals since the user last reset them, and they do not record WHICH service
    // produced each second or character. So a user who switched services mid-period
    // is priced entirely at their current choice. Attributing usage per service would
    // need a counter per service, which is worth doing only if switching turns out to
    // be common — today it is a setup decision, made once.
    const sttProviderNow = storage.loadSttProvider();
    const ttsProviderNow = storage.loadTtsProvider();
    // ⚠ LOOKED UP BY SERVICE NAME, NEVER BY A TWO-WAY TEST. These four lines used to
    // read `x === 'azure' ? azureRate : deepgramRate`, which is the same silent-fallback
    // shape as the provider whitelist in storage.js and it broke the same way the moment
    // a third service existed: in 0.10.10 an OpenAI, Google or ElevenLabs voice was
    // priced at DEEPGRAM'S rate and billed on screen under DEEPGRAM'S name. Nothing
    // errored, and the only symptom was a number that quietly disagreed with the user's
    // actual statement — in a product whose whole funding premise is "you pay only for
    // what you use". A missing rate now reads as zero and an unknown service names
    // itself, so a service somebody forgets to price is visibly wrong rather than
    // invisibly attributed to another company.
    const sttRate = pricing[`${sttProviderNow}SttCostPerHour`] ?? 0;
    const ttsRate = pricing[`${ttsProviderNow}TtsCostPer1kChars`] ?? 0;
    const sttCost = (sttSeconds / 3600) * sttRate;
    const ttsCost = (ttsCharacters / 1000) * ttsRate;
    const aiCost = (usage.inputTokens * inputRate)
               + (usage.cacheWriteTokens * inputRate * (pricing.cacheWriteMultiplier ?? 1.25))
               + (usage.cacheReadTokens * inputRate * (pricing.cacheReadMultiplier ?? 0.05))
               + (usage.outputTokens * pricing.outputCostPerMillionTokens / 1_000_000);
    const cost = aiCost + sttCost + ttsCost;
    document.getElementById('usageCost').textContent = `$${cost.toFixed(2)}`;
    const sinceDate = new Date(usage.since).toLocaleDateString();
    // Name the paid extras only when they have actually been used, so a Windows
    // user on the free backends sees exactly what they saw before.
    const extras = [];
    // Prompt-cache hit rate — the share of all prompt tokens served from cache. This
    // is the number to WATCH (Ken, August 8 2026): a figure that drops means
    // something is invalidating the prefix, which shows up as spend before it shows
    // up as anything else. Shown only once there is cache activity, so a user who
    // has never had a conversation sees exactly what they saw before.
    //
    // ⚠ THE WORDING IS DELIBERATE AND IS NOT "cached". The first cut read "% of
    // prompt cached", which is two pieces of jargon on a surface a non-technical
    // user reads — written the same day Ken said this vocabulary was over his head.
    // "Reused rather than re-sent" says the whole mechanism in words that need no
    // glossary, and it is what the cost document quotes. Do not "tidy" it back
    // toward the technical term.
    const promptTokens = usage.inputTokens + usage.cacheWriteTokens + usage.cacheReadTokens;
    if (promptTokens > 0 && (usage.cacheReadTokens > 0 || usage.cacheWriteTokens > 0)) {
        extras.push(`${Math.round(usage.cacheReadTokens / promptTokens * 100)}% reused rather than re-sent`);
    }
    document.getElementById('usageSince').textContent =
        `since ${sinceDate}` + (extras.length ? ` · ${extras.join(' · ')}` : '');

    // ⚠ THREE SEPARATE ESTIMATES, NOT ONE TOTAL WITH THE PARTS IMPLIED (Ken, August 29
    // 2026: "why can't you estimate the AI and Deepgram costs separately?"). The first
    // cut showed the paid extras' shares and left the AI's to be worked out by
    // subtraction, which is the same failure one step along: three services bill this
    // user and the question they actually have is which one to reconsider. Nothing
    // prevented it - all three numbers are computed here already.
    //
    // Shown only once a paid service has been used, because on the free setup the AI
    // figure IS the total and printing it twice says nothing.
    const breakdown = document.getElementById('usageBreakdown');
    if (breakdown) {
        const paidUsed = sttSeconds > 0 || ttsCharacters > 0;
        breakdown.hidden = !paidUsed;
        breakdown.textContent = '';
        if (paidUsed) {
            const line = (what, amount, money, cls) => {
                const row = document.createElement('div');
                row.className = 'usage-line' + (cls ? ' ' + cls : '');
                const a = document.createElement('span'); a.className = 'usage-what'; a.textContent = what;
                const b = document.createElement('span'); b.className = 'usage-amount'; b.textContent = amount;
                const c = document.createElement('span'); c.className = 'usage-money'; c.textContent = `$${money.toFixed(2)}`;
                row.append(a, b, c);
                breakdown.appendChild(row);
            };
            // ⚠ THE TWO HEADLINE FIGURES ARE NAMED BY COMPANY, NOT BY WHAT THEY DO (Ken,
            // August 29 2026: "they should also be totaled and identified as 'Deepgram
            // cost estimate' and 'Anthropic Claude' cost estimate. Two values, by
            // name."). The user holds one account with each company and gets one bill
            // from each, so those are the two figures they can actually check this
            // against. "AI", "Hearing" and "Speaking" describe what the app did with the
            // money, which is the useful SECOND question and not the first one.
            //
            // Hearing and speaking stay, indented under the Deepgram total: they are one
            // bill, but they are two rates on two very different quantities, so which of
            // them is carrying the cost is exactly what a user deciding whether to keep
            // paying needs to see.
            // TOKENS, the unit the Anthropic bill counts, and labeled as such (CR-240):
            // called "words" it read as a count of what was said, and it is several
            // times larger, because the app's standing instructions are re-read on
            // every request. No conversion to words - that would be meaningless here.
            const tokens = usage.inputTokens + usage.cacheWriteTokens
                        + usage.cacheReadTokens + usage.outputTokens;
            // Both names are literal because both services are. When the provider
            // abstraction lands (CLAUDE.md, "Vendor choice is a USER decision") these
            // become the chosen provider's name, from the same place the endpoint and
            // the rates come from - not two more strings to find.
            line('Anthropic Claude', `${tokens.toLocaleString()} tokens (the unit Anthropic bills by)`, aiCost);
            // ⚠ THE SPEECH TOTAL IS PER COMPANY, and with two services to choose from
            // it can no longer be one line. The point of naming the company is that
            // the user holds an account with it and gets a bill from it — so hearing
            // through one service and speaking through the other (a perfectly sensible
            // setup, since neither is cheaper at both) has to show as two bills, or
            // the figure cannot be checked against either statement.
            // The company the user actually holds an account with, so the figure can be
            // checked against a statement. An unknown id shows itself rather than
            // borrowing another company's name — see the rate lookup above.
            const nameOf = (p) => SPEECH_COMPANY[p] || p;
            // Under a minute is shown in seconds: "0 min heard" beside a cost read as a
            // counting error (CR-242).
            const heard = sttSeconds <= 0 ? 'not used'
                : sttSeconds < 60 ? `${Math.round(sttSeconds)} sec heard`
                    : `${Math.round(sttSeconds / 60)} min heard`;
            const spoken = ttsCharacters > 0 ? `${ttsCharacters.toLocaleString()} characters spoken` : 'not used';
            // This device's own hearing or voice has no bill to check, so it gets no
            // line; it used to appear as a company called "builtin" (CR-241).
            const paidStt = sttProviderNow !== 'builtin';
            const paidTts = ttsProviderNow !== 'builtin';
            if (paidStt && paidTts && nameOf(sttProviderNow) === nameOf(ttsProviderNow)) {
                line(nameOf(sttProviderNow), '', sttCost + ttsCost);
                line('Hearing', heard, sttCost, 'usage-sub');
                line('Speaking', spoken, ttsCost, 'usage-sub');
            } else {
                if (paidStt) {
                    line(nameOf(sttProviderNow), '', sttCost);
                    line('Hearing', heard, sttCost, 'usage-sub');
                }
                if (paidTts) {
                    line(nameOf(ttsProviderNow), '', ttsCost);
                    line('Speaking', spoken, ttsCost, 'usage-sub');
                }
            }
        }
    }
}

// Group the error log by conversation, most-recent conversation first. Errors
// with no conversation id ('(none)') sort last. Returns [ [convId, entries], … ].
function groupErrorsByConversation() {
    const groups = new Map();
    for (const e of storage.loadErrorLog()) {
        const k = e.conversation || '(none)';
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(e);
    }
    // ids are timestamp strings, so a lexical sort is chronological; reverse →
    // newest first. '(none)' sorts before digits, so after reverse it lands last.
    return [...groups.keys()].sort().reverse().map((id) => [id, groups.get(id)]);
}

// Render the error-log viewer (Settings → About): errors GROUPED BY CONVERSATION
// (Ken, July 2026), newest conversation first, so all the errors from one exchange
// sit together. Compact here (no transcript); the full transcript is bundled by
// Copy (buildErrorReport).
function renderErrorLog() {
    const view = document.getElementById('errorLogView');
    const countEl = document.getElementById('errorLogCount');
    if (!view) return;
    const log = storage.loadErrorLog();
    if (countEl) countEl.textContent = log.length ? `(${log.length})` : '';
    const lines = [];
    for (const [id, errs] of groupErrorsByConversation()) {
        lines.push(`━━━ Conversation ${id} (${errs.length} error${errs.length > 1 ? 's' : ''}) ━━━`);
        for (const e of errs) {
            lines.push(`  ${e.ts} [${e.context}] ${e.message}` + (e.extra ? ` | ${JSON.stringify(e.extra)}` : ''));
        }
    }
    view.value = lines.join('\n');
    view.scrollTop = 0;   // groups are newest-first, so the most relevant is at top
}

// --- Troubleshooting tab (Ken, August 7 2026) --------------------------------
// The aggregator is deliberately the FIRST thing built: almost every measure the
// beta needs is already sitting in conversations/*.json — timestamps, which card
// was picked, what else was offered — so this reads history rather than adding
// capture. It has simply never had a reader.

// `logs` lets the problem report pass in the one copy it has already read (see
// readLogsOnce); everyone else reads them fresh.
async function buildUsageText(logs = null) {
    const summary = usageSummary.summarize(logs || await storage.listConversationLogs());
    const personalization = usageSummary.summarizePersonalization({
        ...diagnostics.collectPersonalization(),
        settingsProfiles: await diagnostics.countSettingsProfiles(),
    });
    return usageSummary.formatSummary(summary, personalization);
}

async function renderUsageSummary() {
    const view = document.getElementById('usageSummaryView');
    if (!view) return;
    try {
        view.value = await buildUsageText();
    } catch (e) {
        // Never let a diagnostic throw: it runs precisely when something is already
        // wrong, and a blank panel would hide the very thing being looked for.
        view.value = `Could not read the saved conversations.\n${e && e.message ? e.message : e}`;
    }
    view.scrollTop = 0;
}

async function renderSystemInfo() {
    const view = document.getElementById('systemInfoView');
    if (!view) return;
    try {
        view.value = diagnostics.formatSystemInfo(
            await diagnostics.collectSystemInfo({ appVersion: APP_VERSION, buildId: BUILD_ID }));
    } catch (e) {
        view.value = `Could not collect system information.\n${e && e.message ? e.message : e}`;
    }
    view.scrollTop = 0;
}

function renderWeeklyReport() {
    const contents = document.getElementById('weeklyReportContents');
    if (contents) contents.value = weeklySend.describeReport();
    const log = document.getElementById('weeklySendLogView');
    if (log) { log.value = weeklySend.formatSendLog(storage.loadWeeklySendLog()); log.scrollTop = 0; }
    const name = document.getElementById('testerNameInput');
    if (name) name.value = storage.loadTesterName();
    const enabled = document.getElementById('weeklySendEnabledInput');
    if (enabled) enabled.checked = storage.loadWeeklySendEnabled();
    const status = document.getElementById('testerNameStatus');
    // An empty-state message, not per-control help (Rule 14): a supporter setting
    // the device up needs to notice the blank, because a report with no name still
    // sends and Ken has only the device id to go on.
    if (status) status.textContent = storage.loadTesterName()
        ? '' : 'Not set — reports will not say who they are from.';
}

function renderTroubleshooting() {
    renderErrorLog();
    renderUsageSummary();
    renderSystemInfo();
    renderWeeklyReport();
}

// The whole report. `buildErrorReport` already withholds a private conversation's
// transcript (SEC-2) and `storage.reportableSettings` already strips both API keys
// (SEC-6), so neither rule is re-implemented here.
/* THE CONVERSATION A REPORT IS ABOUT (Ken, October 8 2026).
 *
 * His report about a slow partner line arrived without that conversation in it: only
 * conversations with an ERROR were attached, and "it was slow" or "it said the wrong
 * thing" usually has none. He sent it straight away, expecting the conversation he was
 * in to go with it. So the rule is his: if a conversation is in progress, the report
 * carries it up to the moment Send was pressed; otherwise it carries the last one.
 * A report sent from Conversation Review carries the conversation being reviewed and
 * names the turn the user was on (`about`).
 *
 * Every line carries its time, because the question a report most often asks is how
 * long something took. A conversation marked "Don't save" is withheld, as everywhere. */
async function aboutConversation(about = null, logs = null) {
    let id = null, data = null, how = '';
    if (about && about.id) {
        id = about.id; data = about.data || await storage.readConversationLog(id);
        how = 'The conversation open in Conversation Review';
    } else if (storage.getConversationId()) {
        id = storage.getConversationId();
        data = storage.currentConversationLog() || await storage.readConversationLog(id);
        how = 'In progress when the report was sent';
    } else if (conversationHistory.length) {
        // A conversation is on screen but nothing is recording it: no data folder, or
        // it was marked "Don't save". The first can go from the screen; the second never.
        if (!storage.isConversationSaving()) {
            return 'In progress when the report was sent, marked "Don’t save" - transcript withheld.';
        }
        return ['In progress when the report was sent (not saved - no data folder):',
            ...conversationHistory.map((t) => `  ${t.role}: ${t.text}`)].join('\n');
    } else {
        try {
            const all = logs || await storage.listConversationLogs();
            const newest = all.filter((l) => l && l.id).sort((a, b) => (a.id < b.id ? 1 : -1))[0];
            if (newest) { id = newest.id; data = newest.data; }
        } catch { /* no folder */ }
        how = 'The most recent conversation (none was in progress)';
    }
    if (!id) return 'No conversation to include - none in progress and none saved.';
    const out = [`${how}: ${id}`];
    if (storage.isConversationPrivate(id, data)) {
        out.push('Transcript: [private conversation — transcript withheld]');
        return out.join('\n');
    }
    const exchanges = (data && data.exchanges) || [];
    if (!exchanges.length) {
        out.push('Transcript: [nothing recorded yet, or there is no data folder]');
        return out.join('\n');
    }
    if (about && about.turnText) out.push(`Turn being reviewed: ${about.turnText}`);
    out.push(`Started: ${data.started || '?'}   (times below are UTC)`, 'Transcript:');
    for (const ex of exchanges) out.push(transcriptLine(ex, true));
    return out.join('\n');
}

/* ⚠ READ THE SAVED CONVERSATIONS ONCE PER REPORT (Ken, October 16 2026). The usage
 * summary, the errors and the latest conversation each read every file in the
 * conversations folder, so a report read it three times. On an Android tablet one read
 * of 114 conversations took about three minutes (Chrome reaches the folder through a
 * slow layer), and a report took over ten. A failed read leaves `null`, so each part
 * falls back to reading for itself, as before. */
async function readLogsOnce() {
    try { return await storage.listConversationLogs(); } catch { return null; }
}

async function buildProblemReportText({ note = null, about = null } = {}) {
    const noteEl = document.getElementById('problemNoteInput');
    // The CHOSEN hearing service is tested while the conversations are read, so the
    // report says whether it works right now (Ken, November 22 2026). The chosen one,
    // not only the one in use: a paid choice with no key falls back to the device, and
    // "no key" is then the finding.
    const hearingTestRun = stt.testHearingService(storage.loadSttProvider(), sttInitOptions('builtin'))
        .catch(() => null);
    // And the voice and the AI, the same way (Ken, November 22 2026). The voice is asked
    // for one word and nothing is played; the AI is asked for one word.
    const voiceTestRun = tts.testPaidVoice().catch(() => null);
    const aiTestRun = llm.testSuggestions().catch(() => null);
    const logs = await readLogsOnce();
    let usageText = '';
    try { usageText = await buildUsageText(logs); }
    catch { usageText = '(unavailable)'; }
    let errorReport = '';
    try { errorReport = await buildErrorReport({ unreportedOnly: true, logs }); } catch { errorReport = '(unavailable)'; }
    let conversationText = '';
    try { conversationText = await aboutConversation(about, logs); }
    catch (e) { conversationText = `(could not read it: ${e && e.message ? e.message : e})`; }
    let switchText = '';
    try { switchText = switchAccess.describeForReport(); } catch { switchText = ''; }
    const [hearingTest, voiceTest, aiTest] = await Promise.all([hearingTestRun, voiceTestRun, aiTestRun]);
    return diagnostics.buildProblemReport({
        hearingTest,
        voiceTest,
        aiTest,
        note: note != null ? note : (noteEl ? noteEl.value : ''),
        appVersion: APP_VERSION,
        buildId: BUILD_ID,
        conversationText,
        errorReport,
        usageText,
        recentEvents: metrics.formatRecent(),
        switchText,
    });
}

/* "Preparing the report" with dots that grow and start again, so a long wait does not
 * look like a hung app (Ken, October 16 2026: over ten minutes on an Android tablet).
 * `show` puts the text wherever it belongs; the returned function stops it. */
function workingDots(show, base) {
    let n = 0;
    show(base + '.');
    const timer = setInterval(() => { n = (n + 1) % 5; show(base + '.'.repeat(n + 1)); }, 500);
    return () => clearInterval(timer);
}

function setProblemReportStatus(msg) {
    const el = document.getElementById('problemReportStatus');
    if (el) el.textContent = msg || '';
}

/* The problem report from the LAUNCH SCREEN.
 *
 * This button exists because Settings can be unreachable - it is off-limits before
 * Start by design, and the 0.6.5 top-layer fault made it unreachable mid-session on an
 * iPad. So it must not depend on any part of the Settings panel.
 *
 * (!) IT SENDS RATHER THAN SAVING A FILE (Ken, August 31 2026). A file left the tester
 * to find it and decide what to do with it, which is real work at the worst possible
 * moment and, for this population, may not be possible unaided.
 *
 * (!) AND IT STILL SHOWS THE TEXT BEFORE SENDING. The report carries the transcripts
 * of any conversation that hit an error, which is the one thing the app never sends on
 * its own - so the tester SEES the exact text and then CONFIRMS, two steps, neither
 * optional. In Settings the seeing is a preview box on the panel; here the panel is
 * exactly what may be missing, so the dialog carries the preview instead.
 *
 * The report is built ONCE and the same string is previewed, confirmed and sent, so
 * what leaves the device is character-for-character what was shown.
 */
// One report at a time, whichever button started it (CR-081). Building the report
// reads every saved conversation, which takes seconds on a tablet, and a second tap in
// that time used to stack a second confirmation card - sending the report twice, or
// saying "Not sent" after it had been.
let problemReportInProgress = false;
async function oneReportAtATime(run) {
    if (problemReportInProgress) return;
    problemReportInProgress = true;
    try { await run(); } finally { problemReportInProgress = false; }
}
// With switch access on, touch is allowed on the cards this report opens, as it is on
// the link that starts it: when the switches are what stopped working, a helper's touch
// is the only way to send it (switch-access.js, TOUCH_ESCAPES).
function sendProblemReportFromStart(btn) { return oneReportAtATime(() => switchAccess.withTouch(() => sendProblemReportFromStartNow(btn))); }
async function sendProblemReportFromStartNow(pressed) {
    // The status line lives in Settings, which is the panel that may be unreachable,
    // so the button reports on itself. Without this the tester gets no confirmation
    // at all beyond whatever the browser happens to show, which can be nothing.
    // Whichever was pressed: the link at the foot of the block, or the one in the red card.
    const btn = pressed || document.getElementById('startReportBtn');
    const say = (msg) => {
        setProblemReportStatus(msg);
        if (btn) {
            const orig = btn.dataset.label || btn.textContent;
            btn.dataset.label = orig;
            btn.textContent = msg;
            setTimeout(() => { btn.textContent = btn.dataset.label; }, 5000);
        }
    };
    if (btn) {
        // Remember the real label first, or say() would keep this as the label.
        btn.dataset.label = btn.dataset.label || btn.textContent;
    }
    // Started BEFORE the folder step, not after it (Ken, November 24 2026): that step
    // can take seconds, and with nothing changing on screen the link read as dead.
    const stopDots = workingDots((t) => {
        setProblemReportStatus(t);
        if (btn) btn.textContent = t;
    }, 'Preparing the report');
    // Before Start the data folder is not connected yet, so the report said there were
    // no conversations and carried no transcripts (CR-036). Connect it first - only
    // where that needs no permission prompt, and never for longer than the warm-up.
    if (!storage.hasDataFolder()) {
        try {
            if (await storage.folderReadableWithoutPrompt()) {
                await withTimeout(storage.restoreDataFolder(), STORAGE_WARMUP_MS, 'report folder');
            }
        } catch { /* report without it */ }
    }
    let text;
    try {
        text = await buildProblemReportText();
    } catch (e) {
        stopDots();
        const msg = e && e.message ? e.message : String(e);
        say(`Could not build the report: ${msg}`);
        // Deliberately not logged from here: the app may be mid-failure, and logError
        // writes to disk and dispatches a UI event, either of which could throw again
        // and swallow the message the tester needs to see.
        return;
    }
    stopDots();
    if (btn) btn.textContent = btn.dataset.label;
    setProblemReportStatus('');
    if (!(await confirmDanger({
        title: 'Send this report?',
        body: REPORT_DISCLOSURE,
        preview: text,
        confirmLabel: 'Send it',
        cancelLabel: 'Not now'
    }))) {
        say('Not sent. Nothing has left this device.');
        return;
    }
    try {
        const res = await weeklySend.sendProblemReport({
            note: '', report: text, appVersion: APP_VERSION, build: BUILD_ID, errorMark: reportErrorMark,
        });
        if (res && res.sent) say('Sent and received. Thank you.');
        else say('Not sent yet - it is saved and will go by itself next time.');
    } catch {
        say('Not sent yet - it is saved and will go by itself next time.');
    }
}

/* The problem report from CONVERSATION REVIEW (Ken, October 8 2026). Review is where a
 * user has the time to say what went wrong, and the report names the turn they were on.
 * Same two steps as everywhere else - the whole report is shown, then sent on a yes -
 * with a note asked for first, because the Settings note box is not on this screen. */
async function sendProblemReportFromReview(about) {
    const note = await askForText({
        title: 'Report a problem with this turn',
        body: 'What went wrong here? You can leave this empty.',
        confirmLabel: 'Next',
        cancelLabel: 'Cancel',
        // In a keyguard opening, not across its rails (Ken, October 8 2026): over the last
        // response option the user did not speak (review-ui.js noteCell).
        over: about && about.noteOver,
    });
    if (note === null) return;
    let text;
    try {
        text = await buildProblemReportText({ note, about });
    } catch (e) {
        await showNotice({ title: 'Could not build the report', body: e && e.message ? e.message : String(e), over: 'transcript' });
        return;
    }
    if (!(await confirmDanger({
        title: 'Send this report?',
        body: REPORT_DISCLOSURE,
        preview: text,
        confirmLabel: 'Send it',
        cancelLabel: 'Not now',
        // The report and the message after it go over the Conversation Pane, the one
        // opening big enough to read a report in (Ken, October 8 2026).
        over: 'transcript',
    }))) return;
    let res = null;
    try {
        res = await weeklySend.sendProblemReport({ note, report: text, appVersion: APP_VERSION, build: BUILD_ID, errorMark: reportErrorMark });
    } catch { /* reported below as not sent */ }
    await showNotice({
        title: res && res.sent ? 'Sent' : 'Not sent yet',
        body: res && res.sent ? 'Sent and received. Thank you.'
            : 'It is saved and will go by itself next time you open the app.',
        over: 'transcript',
    });
}

/* THE ONE DISCLOSURE, used by both places a report can be sent from.
 *
 * (!) EVERY CLAIM IN IT WAS CHECKED AGAINST WHAT IS ACTUALLY SENT (Ken, August 31
 * 2026), and the wording it replaces got four things wrong. It said the text appeared
 * "above the button" when it appeared below it; it said a conversation marked "Don't
 * save" was not in the report at all, when what is withheld is the TRANSCRIPT and an
 * error from it may still be listed; and it named only the note, settings, device and
 * errors while the report also carries the usage summary - which prints THE NAMES OF
 * PEOPLE THE USER HAS TALKED TO - and the recent-actions list.
 *
 * The names are the reason this matters rather than being tidy: those are third
 * parties who never agreed to anything, so a tester cannot meaningfully consent to
 * sending them without being told they are in there.
 *
 * ⚠ IF A SECTION IS EVER ADDED TO buildProblemReport, IT BELONGS HERE TOO. A
 * disclosure that has quietly stopped listing what it sends is worse than none,
 * because it is read as complete. */
const REPORT_DISCLOSURE =
    'It goes to the Conversant AAC team. You can read the whole report below before it '
    + 'leaves. It contains what you typed, your settings, your device, how you have been '
    + 'using the app - including the names of people you have talked to - what was said in '
    + 'the conversation you are in (or the last one you had, or the one you are reviewing), '
    + 'and the errors it recorded, along with what was said in any conversation those errors happened in. '
    + 'A conversation you marked "Don\u2019t save" has no transcript here, though an error '
    + 'from it may still be listed. If you use switches, it also lists your recent switch '
    + 'presses and what each one did. It also says whether the AI, and any service you pay '
    + 'for to hear or to speak, answered a test just now. Your API keys are never included.';


/* Send the problem report back over the same path the weekly report uses (Ken,
 * August 21 2026). Ken's objection to Save-to-a-file was tester workload: it leaves
 * them to find the file and decide what to do with it, and Copy assumes somewhere to
 * paste. Both are real work at the worst possible moment.
 *
 * ⚠ TWO STEPS, AND NEITHER IS OPTIONAL. The report carries the transcripts of any
 * conversation that hit an error, which is the one thing the app never sends
 * automatically — so the tester must SEE the exact text and then CONFIRM. The preview
 * is the seeing; the red card is the confirming. Anything that reduces this to one
 * tap has broken the rule, not streamlined it.
 *
 * The report is built ONCE and the same string is previewed, confirmed and sent, so
 * what leaves the device is character-for-character what was on screen. Rebuilding it
 * after the confirmation would let it drift between the two.
 */
function sendProblemReport() { return oneReportAtATime(sendProblemReportNow); }
async function sendProblemReportNow() {
    const stopDots = workingDots(setProblemReportStatus, 'Preparing the report');
    let text;
    try {
        text = await buildProblemReportText();
    } catch (e) {
        stopDots();
        const msg = e && e.message ? e.message : String(e);
        setProblemReportStatus(`Could not build the report: ${msg}`);
        storage.logError('problem report', msg);
        return;
    }
    stopDots();
    setProblemReportStatus('');
    /* No "read it through" line here (Ken, September 2 2026). It was written to the
     * status area under the Send button and the dialog then covered the panel, so the
     * one moment it applied was the one moment it could not be seen - and it was still
     * sitting there afterwards, telling the tester to do something they had already
     * done. The instruction belongs where the reading happens, and it does: the dialog
     * carries the disclosure and the full report. */
    if (!(await confirmDanger({
        title: 'Send this report?',
        body: REPORT_DISCLOSURE,
        preview: text,
        confirmLabel: 'Send it',
        cancelLabel: 'Not yet'
    }))) {
        setProblemReportStatus('Not sent. Nothing has left this device.');
        return;
    }
    setProblemReportStatus('Sending...');
    try {
        const res = await weeklySend.sendProblemReport({
            note: document.getElementById('problemNoteInput')?.value || '',
            report: text,
            appVersion: APP_VERSION,
            build: BUILD_ID,
            errorMark: reportErrorMark,
        });
        // (!) THESE THREE MESSAGES ARE NOW TRUE, WHICH THEY WERE NOT BEFORE. The app
        // used to be unable to read the reply, so "Sent" meant only that the request
        // had left the device and a report the far end threw away said thank you.
        // post() now reads the answer, so "received" means received. The tester is
        // never asked to detect a failure by noticing that nothing happened - which
        // was the previous plan and put the onus in the wrong place entirely.
        // The note has left the tester's hands (sent, or saved to go), so the box is
        // emptied - otherwise the next report carries this one's words (CR-140).
        if (res && (res.sent || res.queued)) {
            const box = document.getElementById('problemNoteInput');
            if (box) box.value = '';
        }
        if (res && res.sent) setProblemReportStatus('Sent and received. Thank you — that is the whole procedure.');
        else if (res && res.queued) setProblemReportStatus('Not sent yet — it is saved and will go by itself next time you open the app. Nothing more for you to do.');
        else setProblemReportStatus('Not sent yet — it is saved and will try again on its own.');
        renderWeeklyReport();
    } catch (e) {
        const msg = e && e.message ? e.message : String(e);
        setProblemReportStatus('Not sent yet — it is saved and will try again next time you open the app.');
        storage.logError('problem report send', msg);
    }
}

// Populate the Settings-profiles picker (About tab) from the data folder. Disables
// the picker's Load/Delete when there are none, and shows a hint when no folder is
// granted (profiles live in the folder).
// --- Backup & transfer (Ken, July 30 2026) ---
// Export writes one file containing everything; Import replaces everything from
// one. On Windows this is a convenience over the visible data folder; on a tablet,
// where the data folder is private to the browser, it is the ONLY way to back up
// or move data — and the safety net for the measured fact that a browser tab is
// refused persistent storage, so site data can be evicted after 7 days of non-use.
// ⚠ ONE IMPORT AT A TIME, AND THIS IS A DATA-INTEGRITY GUARD RATHER THAN TIDINESS
// (Ken, September 9 2026, on an Android tablet). A restore that looks stuck invites a
// second press; two imports then race, and the first one's reload lands in the middle
// of the second's writes - which is how his restore ended up writing nothing at all.
// The busy modal makes the second press impossible, and this makes it harmless even if
// some path ever gets past the modal.
let importInProgress = false;
let exportInProgress = false;

// The backups directory, read when the list renders so the import button can hand it
// to the file picker without spending the tap. null where there is no folder.
let primedBackupsDir = null;

// The second of the pair. The app used to reload on its own the moment a restore
// finished, which on a slow device is indistinguishable from the crash the user was
// already afraid of. Now they are told, and they start it.
async function offerRestart(what, done) {
    // ⚠ A PARTIAL RESTORE MUST SAY SO (CR-057). Announcing a complete one when parts
    // failed leads people to delete the backup or wipe the old device.
    const failed = (done && done.failed) || [];
    const inFile = (done && done.conversationsInFile) || 0;
    const missing = Math.max(0, inFile - ((done && done.conversations) || 0));
    const noFolder = !storage.hasDataFolder();
    const partial = failed.length > 0 || (missing > 0 && !noFolder);
    const bits = [`Your ${what} has been ${partial ? 'partly ' : ''}imported.`];
    if (failed.length) {
        bits.push(`Some parts could not be restored: ${failed.join(', ')}.`);
    }
    if (missing > 0) {
        bits.push(noFolder
            ? `The ${inFile} saved conversation${inFile === 1 ? '' : 's'} in it could not be restored: they need a data folder.`
            : `${missing} saved conversation${missing === 1 ? '' : 's'} could not be restored.`);
    }
    if (partial) bits.push('Keep your backup file.');
    // ⚠ SAY WHAT DID NOT COME ACROSS. Filtering at import only beats asking the user to
    // split the file themselves if the app then TELLS them what it decided - a setting
    // that silently fails to arrive is the exact failure this design replaced.
    if (done && done.heldBack && done.heldBack.length) {
        const names = done.heldBack.map((h) => h.label).join(', ');
        const axis = done.heldBack.some((h) => h.why === 'os') ? 'kind of device' : 'screen';
        bits.push(`This is a different ${axis}, so ` +
                  `${done.heldBack.length === 1 ? 'one setting was' : 'some settings were'} ` +
                  `left as they are here: ${names}.`);
    }
    // A setting whose value in the file the app cannot use (October 25 2026).
    if (done && done.rejected && done.rejected.length) {
        const names = [...new Set(done.rejected.map((r) => r.label))].join(', ');
        bits.push(`${done.rejected.length === 1 ? 'One setting in the file was' : 'Some settings in the file were'} ` +
                  `not usable, so ${done.rejected.length === 1 ? 'it was' : 'they were'} left as ` +
                  `${done.rejected.length === 1 ? 'it is' : 'they are'} here: ${names}.`);
    }
    if (done && done.renamed && done.renamed.length) {
        bits.push('You already had ' + (done.renamed.length === 1 ? 'a profile' : 'profiles') +
                  ' with the same name, so nothing of yours was replaced: ' +
                  done.renamed.map((e) => `"${e.requested}" came in as "${e.written}"`).join('; ') + '.');
    }
    if (done && done.legacySettings) {
        bits.push('This backup predates the app recording which device it came from, so its ' +
                  `${done.legacySettings} settings were not applied.`);
    }
    if (done && done.profilesInFile && !done.profiles.length) {
        bits.push(`The ${done.profilesInFile} saved profile${done.profilesInFile === 1 ? '' : 's'} in it ` +
                  'could not be restored: they need a data folder.');
    }
    // Where the way back is (October 25 2026), said last so it is the thing remembered.
    if (done && done.safety) {
        bits.push(done.safety.where === 'folder'
            ? `What was on this device before is saved as ${done.safety.name}. To go back, open Settings > General > Settings backup, choose it, and tap "Restore selected backup".`
            : `What was on this device before was saved by your browser as ${done.safety.name}. To go back, import that file.`);
    }
    bits.push('Conversant AAC needs to restart to use it.');
    await showNotice({ title: 'Restart to finish', body: bits.join(' '), buttonLabel: 'Restart now' });
    location.reload();
}

function setBackupStatus(msg) {
    const el = document.getElementById('backupStatus');
    if (el) el.textContent = msg || '';
}

// Restore from the text of a backup file, wherever it came from — the folder list
// or the file picker. Both routes must confirm identically, because both replace
// everything; keeping one implementation is what guarantees that.
// A folder the app remembers but is not connected to right now (Android asks every
// launch; a declined prompt elsewhere). A backup restored then lands only in the
// browser's copy and the folder's old files win at the next reconnect; one made then
// leaves out every conversation (CR-058). So both refuse and say how to fix it.
async function folderRememberedButDisconnected() {
    try { return !storage.hasDataFolder() && await storage.hasRememberedFolder(); }
    catch { return false; }
}
const RECONNECT_FIRST = 'Reconnect your data folder first (General tab, Data Folder), then try again. Without it the backup cannot reach the folder.';

// A file that cannot be read (a cloud placeholder, a file changed since it was picked)
// is said on the status line rather than lost as an unexplained failure (CR-141).
async function importFromFile(file) {
    try {
        await importPackageText(await file.text(), `From the file ${file.name}`);
    } catch (err) {
        storage.logError('import', err.message || String(err));
        setBackupStatus('Could not read that backup: ' + (err.message || 'unknown error'));
    }
}

async function importPackageText(text, sourceLabel) {
    if (importInProgress) return;
    if (await folderRememberedButDisconnected()) { setBackupStatus(RECONNECT_FIRST); return; }
    let pkg;
    let summary;
    try {
        pkg = dataTransfer.parsePackage(text);
        summary = dataTransfer.summarize(pkg);   // a damaged file is reported here (CR-141)
    } catch (err) {
        setBackupStatus(err.message || 'That backup could not be read.');
        return;
    }
    // Show what's in the file BEFORE replacing anything — the user is about to
    // overwrite everything and a filename is not enough to judge by.
    const when = pkg.exportedAt ? new Date(pkg.exportedAt).toLocaleString() : 'an unknown date';
    // A privacy choice the file would change is named here, before anything is applied
    // (security review, October 25 2026): it is easy to miss in a restore that replaces
    // every setting, and it decides what is kept and what the other person is told.
    let privacy = [];
    try {
        privacy = pkg.settings ? storage.privacyChanges(dataTransfer.settingsForThisDevice(pkg).settings) : [];
    } catch { privacy = []; }
    const privacyText = privacy.length
        ? `\n\nIt would also change ${privacy.length === 1 ? 'a privacy choice' : 'privacy choices'} on this device:\n\n• ${privacy.join('\n• ')}`
        : '';
    if (!(await confirmDanger({
        title: 'Replace everything with this backup?',
        body: `${sourceLabel ? sourceLabel + '\n\n' : ''}This backup was made on ${when} and contains:\n\n• ` +
              summary.join('\n• ') + privacyText +
              `\n\nImporting REPLACES your About Me answers, people, places, Express Panel, phrases and settings. Saved profiles and conversations in the backup are ADDED to the ones already here; a profile with the same name as one of yours comes in with "(2)" after it. Your keys are left exactly as they are, and anything that belongs to the other device, like the screen edge margin, stays behind. The app will ask you to restart afterwards.` +
              `\n\nBefore anything is replaced, the app saves a copy of what is on this device now, so you can go back.` +
              `\n\nOnly import a backup you made yourself or got from someone you trust. The AI reads what is in it as if you had written it.`,
        confirmLabel: 'Replace my data',
    }))) {
        setBackupStatus('Import canceled — nothing was changed.');
        return;
    }
    setBackupStatus('Importing…');
    importInProgress = true;
    // ⚠ A COPY OF WHAT IS HERE NOW, BEFORE ANYTHING IS REPLACED (security review,
    // October 25 2026). Without it a wrong, damaged or untrusted file was a one-way
    // trip, and revertibility is the one absolute. A voice update still running would
    // save the old voice profile over the one this restores (CR-294), so it finishes
    // first - and finishing first also means the copy holds the settled version.
    let safety = null;
    try {
        await voiceHarvestIdle();
        setBackupStatus('Saving a copy of what is on this device now…');
        safety = await dataTransfer.saveSafetyCopy(APP_VERSION);
    } catch (err) {
        storage.logError('import', 'safety copy failed: ' + (err.message || String(err)));
    }
    if (!safety && !(await confirmDanger({
        title: 'Import without a copy?',
        body: 'The app could not save a copy of what is on this device now, so this import could not be undone.\n\nImport anyway?',
        confirmLabel: 'Import anyway',
    }))) {
        importInProgress = false;
        setBackupStatus('Import canceled — nothing was changed.');
        return;
    }
    setBackupStatus('Importing…');
    const busy = showBusy({
        title: 'Please wait until the import completes',
        body: 'Your backup is being restored. This can take a while on a tablet, ' +
              'especially with a lot of saved conversations. Do not close the app.',
    });
    try {
        // Again, right before writing: one could have started while the question above
        // was on screen (CR-294).
        await voiceHarvestIdle();
        const done = await dataTransfer.applyPackage(pkg, (p) => {
            busy.update(p.total ? `Restored ${p.done} of ${p.total} items…` : '');
        });
        if (done.failed.length) {
            storage.logError('import', 'partial restore, failed: ' + done.failed.join(', '));
        }
        busy.close();
        await offerRestart('backup', { ...done, conversationsInFile: (pkg.conversations || []).length, safety });
    } catch (err) {
        storage.logError('import', err.message || String(err));
        setBackupStatus('Import failed: ' + (err.message || 'unknown error'));
    } finally {
        // Closed here as well as on the happy path: a modal nobody can dismiss must
        // never be able to outlive the job it belongs to.
        busy.close();
        importInProgress = false;
    }
}

// Populate the list of backups sitting in <data folder>/backups/. Hidden entirely
// where the folder is the browser's private storage — there is no folder for the
// user to have put a file into, so an empty picker there would only puzzle them.
async function renderBackupList() {
    const row = document.getElementById('folderBackupRow');
    const select = document.getElementById('backupFileSelect');
    const restoreBtn = document.getElementById('restoreBackupBtn');
    if (!row || !select || !restoreBtn) return;

    // Every .json in the folder, whatever its name. One kind of file again, and an
    // import validates the `kind` inside it - so a stray file can be picked and refused
    // legibly, which is better than a backup that exists and cannot be seen.
    const backups = storage.hasDataFolder() ? await storage.listBackups() : [];
    // ⚠ ON AN iPAD THE LIST SHOWS ONCE IT HAS SOMETHING IN IT (October 25 2026). The
    // app's private storage is no folder anyone can put a file into, so an empty list
    // there would only puzzle; but the copy saved before an import lands there, and a
    // way back nobody can reach is no way back.
    if (!storage.hasVisibleDataFolder() && !backups.length) {
        row.hidden = true;
        return;
    }
    row.hidden = false;
    // Primed for the file picker - see the import button.
    try { primedBackupsDir = await storage.getBackupsDirHandle(); } catch { primedBackupsDir = null; }
    if (!backups.length) {
        select.innerHTML = '<option value="">— No backups in your data folder yet —</option>';
        select.disabled = true;
        restoreBtn.disabled = true;
        return;
    }
    select.disabled = false;
    restoreBtn.disabled = false;
    // Date first (how the user thinks about a backup), then the filename — two
    // backups made in the same minute would otherwise read identically, and the
    // filename is also what they see if they open the folder themselves. Size is
    // there because a suspiciously small backup is worth noticing before restoring
    // from it.
    // Built as elements, never as markup: the names are FILE names from the data
    // folder, which on some systems may contain < > " & - so a crafted name could
    // otherwise run code in the app, where the keys live (CR-221).
    select.replaceChildren(...backups.map((b) => {
        const when = b.savedAt ? new Date(b.savedAt).toLocaleString() : 'unknown date';
        return optionOf(b.name, `${when} — ${b.name} (${b.sizeKB} KB)`);
    }));
}

function optionOf(value, label) {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = label;
    return o;
}

function wireBackupControls() {
    const fileInput = document.getElementById('importDataFile');

    // ⚠ AN EXPORT GETS THE SAME PAIR OF CARDS AS AN IMPORT (Ken, September 9 2026:
    // "Exporting settings is very slow on an Android tablet. We need a similar pop-up on
    // the export side"). A backup with hundreds of saved conversations is mostly READING
    // them, which on a tablet takes long enough to look like a crash — the same failure
    // that cost him an import, arriving from the other direction. So: a chance to cancel
    // before it starts, a count while it runs, and a card at the end saying where it
    // went, because the status line under the button is what proved easy to miss.
    document.getElementById('exportDataBtn').onclick = async () => {
        if (exportInProgress) return;
        if (await folderRememberedButDisconnected()) { setBackupStatus(RECONNECT_FIRST); return; }   // CR-058
        const toFolder = storage.hasVisibleDataFolder();
        if (!(await confirmNeutral({
            title: 'Back up everything on this device?',
            body: 'Everything on this device goes into one file: your answers, the people ' +
                  'and places you have entered, your buttons and phrases, your saved ' +
                  'conversations, your settings and your saved profiles. Your keys are ' +
                  'never included.\n\nThis can take a while on a tablet, especially with a ' +
                  'lot of saved conversations.' +
                  (toFolder ? '\n\nIt will be saved into your data folder.'
                            : '\n\nYou will be asked where to save it.'),
            confirmLabel: 'Back up now',
            cancelLabel: 'Not now',
        }))) {
            setBackupStatus('');
            return;
        }

        exportInProgress = true;
        setBackupStatus('Preparing your backup…');
        const busy = showBusy({
            title: 'Preparing your backup',
            body: 'Collecting everything on this device. Do not close the app.',
        });
        const onProgress = ({ done, total, label }) => {
            busy.update(total ? `Collecting ${label} — ${done} of ${total}…` : '');
        };
        try {
            // Where the user picked a real folder, the backup goes IN it — beside the data
            // it protects. Otherwise (a tablet's private storage, or no folder at all) it
            // leaves by the download/share path, which is then the only way out.
            let where;
            let pkg;
            if (toFolder) {
                const r = await dataTransfer.savePackageToFolder(APP_VERSION, onProgress);
                pkg = r.pkg;
                await renderBackupList();
                where = `It is in your data folder, as ${r.path}.`;
                setBackupStatus(`Saved to your data folder as ${r.path} — ` +
                                dataTransfer.summarize(pkg).join(' · '));
            } else {
                busy.update('Saving…');
                pkg = await dataTransfer.downloadPackage(APP_VERSION, onProgress);
                where = 'Your browser is saving it now — keep it somewhere that is not only ' +
                        'on this device.';
                setBackupStatus('Exported: ' + dataTransfer.summarize(pkg).join(' · '));
            }
            busy.close();
            await showNotice({
                title: 'Backup finished',
                body: `${where}\n\nIt contains:\n\n• ` + dataTransfer.summarize(pkg).join('\n• '),
                buttonLabel: 'Done',
            });
        } catch (err) {
            storage.logError('export', err.message || String(err));
            setBackupStatus('Could not build the backup: ' + (err.message || 'unknown error'));
        } finally {
            // Closed here as well as on the happy path: a card nobody can dismiss must
            // never outlive the job it belongs to.
            busy.close();
            exportInProgress = false;
        }
    };

    document.getElementById('restoreBackupBtn').onclick = async () => {
        const name = document.getElementById('backupFileSelect').value;
        if (!name) return;
        setBackupStatus('Reading…');
        try {
            const text = await storage.readBackup(name);
            if (text === null) {
                setBackupStatus('Could not read that backup — it may have been moved or deleted.');
                await renderBackupList();
                return;
            }
            await importPackageText(text, `From your data folder: ${name}`);
        } catch (err) {
            // Said here, not left to the start-up failure handler (CR-141).
            storage.logError('import', err.message || String(err));
            setBackupStatus('Could not read that backup: ' + (err.message || 'unknown error'));
        }
    };

    // The picker needs a real user gesture, so the button just opens it; the work
    // happens on change.
    //
    // ⚠ WHERE THE BROWSER HAS A REAL PICKER, IT OPENS IN THE BACKUPS FOLDER (Ken,
    // September 9 2026) — which is where every backup this app writes already goes, so
    // the file is in front of the user instead of several folders away. The handle is
    // read when the LIST renders, never here: showOpenFilePicker needs the browser to
    // still count the tap as recent, and awaiting anything first spends it. Same rule as
    // the data-folder permission request and the fullscreen request.
    //
    // The hidden <input> stays the fallback and is the only route on an iPad, which has
    // no showOpenFilePicker at all.
    document.getElementById('importDataBtn').onclick = async () => {
        setBackupStatus('');
        if (window.showOpenFilePicker && primedBackupsDir) {
            let file;
            try {
                const [handle] = await window.showOpenFilePicker({
                    startIn: primedBackupsDir,
                    types: [{ description: 'Conversant backup', accept: { 'application/json': ['.json'] } }],
                    multiple: false,
                });
                file = await handle.getFile();
            } catch (err) {
                // Closing the picker is not an error. Anything else used to be swallowed
                // too, and returned before the plain chooser below was ever tried - so a
                // browser that refused the picker left Import doing nothing on every tap
                // (CR-271). Say so, and try the plain chooser.
                if (err && err.name === 'AbortError') return;
                setBackupStatus('The file chooser could not open here, so the plain one is being tried. '
                    + 'If nothing appears, tap Import again.');
                file = null;
            }
            if (file) { await importFromFile(file); return; }
        }
        fileInput.value = '';       // so re-picking the SAME file still fires change
        fileInput.click();
    };

    fileInput.onchange = async () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        await importFromFile(file);
    };

    renderBackupList();
}

// ── Delete Conversant from this device (Ken, November 22 2026) ────────────────────
//
// For someone who has decided to stop using Conversant. Settings > About. It asks
// twice: the first red card says what goes and what cannot be reached, and offers a
// backup; the second is the last chance to stop. uninstall.js does the deleting.
//
// ⚠ AFTERWARDS THE PAGE IS REPLACED, NEVER RELOADED. A reload is a first launch: it
// saves fresh settings and a fresh copy of the app, putting back what was just deleted.
// So the result is drawn in place, and stopAppForDeleting() first switches off the one
// path that reloads by itself (the update reload, reloadForUpdateIfIdle).
//
// ⚠ THE DATA FOLDER THE USER CAN SEE IS KEPT UNLESS THEY CHECK THE BOX. It is their own
// copy and their backup, it may be kept in OneDrive and shared with another device, and
// it may hold files that are not the app's. Unchecked each time Settings opens.

let deletingEverything = false;

function wireDeleteEverything() {
    document.getElementById('deleteFolderTooInput').checked = false;
    refreshDeleteFolderRow();
    document.getElementById('deleteEverythingBtn').onclick = handleDeleteEverything;
}

function refreshDeleteFolderRow() {
    const row = document.getElementById('deleteFolderTooRow');
    if (row) row.hidden = !storage.hasVisibleDataFolder();
}

// What the first card says. Every part that depends on where the data lives is here,
// so the card never claims a folder goes when it stays, or the reverse.
function deleteCardText({ onDevice, folderName, alsoFolder, folderAway }) {
    const parts = ['This deletes your settings and keys, your About Me answers, your people, '
        + 'places and topics, your Express Panel and practice scenarios, and the copy of the '
        + 'app kept for working offline.'];
    if (onDevice) {
        parts.push('Your saved conversations, backups, sounds and documents go too, because on '
            + 'this device they’re kept inside the app.');
    } else if (folderName && alsoFolder) {
        parts.push(`It also deletes what Conversant saved in your data folder “${folderName}”: `
            + 'your saved conversations, backups, settings profiles, sounds and documents. '
            + 'Anything else in that folder is left alone. If OneDrive, Google Drive, iCloud or '
            + 'Dropbox keeps that folder, Conversant’s files go there too, and on any other '
            + 'device that uses it.');
    } else if (folderName) {
        parts.push(`Your data folder “${folderName}” is kept. It still has your saved `
            + 'conversations, backups, sounds and documents, and copies of your About Me answers, '
            + 'people, places, topics and Express Panel. To delete those too, cancel, then check '
            + '“Also delete what Conversant saved in my data folder”.');
    } else if (folderAway) {
        parts.push('Your data folder isn’t connected right now, so it’s kept. You can delete it '
            + 'yourself afterwards.');
    }
    parts.push('This can’t remove the app’s icon, files you saved somewhere else, or your keys '
        + 'at Anthropic or a speech service. Section 11 of the User Manual shows how.');
    parts.push('If you might use Conversant again, save a backup first.');
    return parts.join('\n\n');
}

async function handleDeleteEverything() {
    if (deletingEverything || exportInProgress) return;
    // A copy waiting in another window has already read everything, and becomes usable
    // the moment this one closes - free to save it all back.
    if (await uninstall.anotherCopyWaiting()) {
        await showNotice({
            title: 'Close the other copy first',
            body: 'Conversant is also open in another window or tab on this device. Close that '
                + 'one, then try again. Left open, it would put back what this deletes.',
            buttonLabel: 'OK',
        });
        return;
    }
    refreshDeleteFolderRow();
    const onDevice = storage.getStorageBackend() === storage.BACKEND.DEVICE;
    const visible = storage.hasVisibleDataFolder();
    const folderName = visible ? storage.getDataFolderName() : null;
    const alsoFolder = visible && document.getElementById('deleteFolderTooInput').checked;
    const folderAway = !visible && !onDevice && await folderRememberedButDisconnected();
    const ctx = { onDevice, folderName, alsoFolder, folderAway };

    const first = await chooseDanger({
        title: 'Delete Conversant from this device?',
        body: deleteCardText(ctx),
        altLabel: 'Save a backup first',
        confirmLabel: 'Continue',
        cancelLabel: 'Cancel',
        wide: true,
    });
    if (first === 'alt') { await saveBackupBeforeDeleting(); return; }
    if (first !== 'confirm') return;

    if (!(await confirmDanger({
        title: 'Are you sure?',
        body: 'This deletes Conversant’s data as the last screen described. It can’t be undone.'
            + (onDevice ? '\n\nThat includes your saved conversations.' : '')
            + (alsoFolder ? `\n\nThat includes your saved conversations in “${folderName}”.` : '')
            + (folderName && !alsoFolder ? `\n\nYour data folder “${folderName}” is kept.` : ''),
        confirmLabel: 'Delete',
        cancelLabel: 'Keep everything',
    }))) return;

    deletingEverything = true;
    const steps = {
        folder: 'Deleting what Conversant saved in your data folder…',
        browser: 'Deleting what Conversant keeps in this browser…',
        checking: 'Checking that nothing is left…',
    };
    const busy = showBusy({ title: 'Deleting Conversant', body: 'Don’t close Conversant until this finishes.' });
    let result;
    try {
        stopAppForDeleting();
        const { handle } = await storage.releaseForUninstall();
        result = await uninstall.deleteEverything({
            folder: alsoFolder ? handle : null,
            onStep: (step) => busy.update(steps[step] || ''),
        });
    } catch (err) {
        // Not logged: the log is part of what is being deleted.
        try { console.error('[uninstall]', err); } catch { /* no console */ }
        result = { folderFailed: [], left: [{ what: 'other', name: String((err && err.message) || err) }] };
    } finally {
        busy.close();
    }
    showDeletedPage(result, ctx);
}

// Everything that could still save something, speak, or reload the page is stopped
// before anything is deleted.
function stopAppForDeleting() {
    window.__aacUpdateReady = false;
    window.__aacReloadIfIdle = () => {};   // sw-register.js reloads by itself without one
    if (updateWaitTimer) { clearInterval(updateWaitTimer); updateWaitTimer = null; }
    generationToken++;                     // an AI reply still on its way is dropped
    stopExpressAudio({ abort: true });
    placeholders.stop();
    tts.cancel();
    phraseAudio.pause();
    metrics.setEnabled(false);
    if (isListening && !practiceMode) { try { stt.stopListening(); } catch { /* already off */ } }
}

// The backup offered on the first card goes OUT of the app, by the same route as on a
// tablet, never into the data folder: the folder may be about to be emptied, and on an
// iPad its backups are kept inside the app, which is about to be emptied too.
async function saveBackupBeforeDeleting() {
    if (exportInProgress) return;
    exportInProgress = true;
    const busy = showBusy({
        title: 'Preparing your backup',
        body: 'Collecting everything on this device. Don’t close the app.',
    });
    const onProgress = ({ done, total, label }) => {
        busy.update(total ? `Collecting ${label} — ${done} of ${total}…` : '');
    };
    try {
        const pkg = await dataTransfer.downloadPackage(APP_VERSION, onProgress);
        busy.close();
        await showNotice({
            title: 'Backup saved',
            body: 'Your browser is saving it now. Keep it somewhere that isn’t only on this '
                + 'device.\n\nIt contains:\n\n• ' + dataTransfer.summarize(pkg).join('\n• ')
                + '\n\nNothing has been deleted. When the backup is safe, tap “Delete '
                + 'Conversant” again.',
            buttonLabel: 'OK',
        });
    } catch (err) {
        storage.logError('export', err.message || String(err));
        busy.close();
        await showNotice({
            title: 'The backup couldn’t be made',
            body: `${err.message || 'Something went wrong.'}\n\nNothing has been deleted.`,
            buttonLabel: 'OK',
        });
    } finally {
        busy.close();
        exportInProgress = false;
    }
}

// What could not be deleted, in words a user can act on. One line per kind of thing.
function describeLeftovers({ folderFailed = [], left = [] }, { folderName }) {
    const lines = [];
    if (folderFailed.length) {
        lines.push(`Some of what Conversant saved in your data folder “${folderName}”.`);
    }
    const phrase = (item) => {
        if (item.what === 'settings') return 'Your settings and keys.';
        if (item.what === 'offline') return 'The copy of the app kept for working offline.';
        if (item.what === 'private') return 'Files Conversant keeps inside this browser.';
        if (item.what === 'database' && item.name === 'conversant-voice-audio') return 'Saved recordings of your paid voice.';
        if (item.what === 'database' && item.name === 'aac-db') return 'The record of which data folder you chose.';
        if (item.what === 'database') return 'Other saved data.';
        return `Something went wrong: ${item.name}`;
    };
    for (const item of left) {
        const line = phrase(item);
        if (!lines.includes(line)) lines.push(line);
    }
    return lines;
}

function showDeletedPage(result, { onDevice, folderName, alsoFolder, folderAway }) {
    const missed = describeLeftovers(result || {}, { folderName });
    const make = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el; };
    const list = (items) => { const ul = document.createElement('ul'); ul.append(...items.map((t) => make('li', t))); return ul; };

    const page = document.createElement('main');
    page.className = 'deleted-page';
    const h = make('h1', missed.length ? 'Not everything could be deleted'
        : 'Conversant has been deleted from this device');
    h.tabIndex = -1;
    page.append(h);

    if (missed.length) {
        page.append(make('p', 'These couldn’t be deleted:'), list(missed),
            make('p', 'Close every Conversant window and tab, then open Conversant again and try '
                + 'once more. Or finish by hand, following section 11 of the User Manual.'));
    } else {
        let said = 'Everything Conversant kept in this browser is gone.';
        if (onDevice) said += ' That includes your saved conversations and backups.';
        else if (folderName && alsoFolder) said += ` So is what it saved in your data folder “${folderName}”. `
            + 'The folder itself, and anything else in it, is still there. Delete it yourself if you don’t need it.';
        else if (folderName) said += ` Your data folder “${folderName}” was kept. Delete it yourself if you don’t need it.`;
        else if (folderAway) said += ' Your data folder wasn’t connected, so it was kept. Delete it yourself if you don’t need it.';
        page.append(make('p', said));
    }

    page.append(make('p', 'To finish:'), list([
        'If you installed Conversant, remove its icon. If you opened it in a browser tab, close the tab.',
        'Delete any backups you saved somewhere else.',
        'Delete your keys at Anthropic, and at any speech service you signed up for.',
    ]), make('p', 'Section 11 of the User Manual shows how. If you open Conversant again before '
        + 'removing it, it starts fresh, as if it were new.'));

    document.body.replaceChildren(page);
    try { h.focus(); } catch { /* not focusable */ }
}

async function renderSettingsProfiles() {
    const select = document.getElementById('settingsProfileSelect');
    const loadBtn = document.getElementById('loadSettingsProfileBtn');
    const delBtn = document.getElementById('deleteSettingsProfileBtn');
    const updBtn = document.getElementById('updateSettingsProfileBtn');
    const status = document.getElementById('settingsProfilesStatus');
    if (!select) return;
    // All three act on the SELECTED profile, so they are enabled and disabled
    // together — there is never a state where one is meaningful and another is not.
    const setActionsEnabled = (on) => {
        loadBtn.disabled = delBtn.disabled = updBtn.disabled = !on;
    };
    if (!storage.hasDataFolder()) {
        select.innerHTML = '<option value="">— Choose a data folder first —</option>';
        select.disabled = true;
        setActionsEnabled(false);
        return;
    }
    select.disabled = false;
    const names = await storage.listSettingsProfiles();
    if (!names.length) {
        select.innerHTML = '<option value="">— No saved profiles —</option>';
        setActionsEnabled(false);
        setProfileStatus('');
        return;
    }
    select.replaceChildren(...names.map((n) => optionOf(n, n)));   // file names: never markup (CR-221)
    setActionsEnabled(true);
    // Reflect the profile currently in effect (persisted across reloads) rather than
    // defaulting to the first name — so after a load/restart the picker shows what's
    // actually in use (Ken, July 12 2026).
    const active = storage.loadActiveSettingsProfile();
    if (active && names.includes(active)) {
        select.value = active;
        setProfileStatus(`In use: “${active}”.`);
    } else {
        setProfileStatus('');
    }
    void status;
}

function setProfileStatus(msg) {
    const status = document.getElementById('settingsProfilesStatus');
    if (status) status.textContent = msg || '';
}

// Format one exchange of a saved conversation log as a transcript line. `withTime`
// puts the time of day (UTC, matching the rest of the report) in front of it.
function transcriptLine(ex, withTime = false) {
    const line = transcriptLineBody(ex);
    if (!withTime) return line;
    const t = ex && typeof ex.timestamp === 'string' ? ex.timestamp.slice(11, 19) : '        ';
    return `  ${t}${line}`;
}
function transcriptLineBody(ex) {
    if (ex.role === 'partner') return `  partner: ${ex.cleanedTranscript || ex.rawTranscript || ''}`;
    // ⚠ Events used to fall through to the last line and print as an empty "user:",
    // which read as the user saying nothing - the microphone going on, the Composition
    // Pane opening and so on all looked like blank turns (October 8 2026).
    if (ex.role === 'event') {
        const bits = Object.entries(ex)
            .filter(([k, v]) => !['role', 'kind', 'timestamp'].includes(k) && v != null && typeof v !== 'object')
            .map(([k, v]) => `${k}=${v}`);
        return `  [${ex.kind || 'event'}]${bits.length ? ' ' + bits.join(', ') : ''}`;
    }
    if (ex.role === 'error') return `  [error: ${ex.context || ''}] ${ex.message || ''}`;
    // A set of cards and how it ended. Shown in a problem report because a set the
    // user turned away from is usually the thing they are writing in about.
    if (ex.role === 'placeholder') return `  [app said] ${ex.text || ''}`;
    if (ex.role === 'context') {
        const bits = [];
        if (ex.partner) bits.push(`with ${ex.partner.label}`);
        if (ex.place) bits.push(`at ${ex.place.label}`);
        if (ex.feeling) bits.push(`feeling ${ex.feeling.text}`);
        if (ex.goals) bits.push(`aiming for ${ex.goals.map((g) => g.text).join(', ')}`);
        return `  [context ${ex.trigger || ''}] ${bits.join('; ') || 'nothing selected'}`;
    }
    if (ex.role === 'offer') {
        const what = (ex.options || []).map((o) => `${o.slot || '?'}: ${o.text}`).join(' | ');
        return `  [offered ${ex.kind || 'ai'} -> ${ex.outcome || 'unfinished'}] ${what}`;
    }
    // Only a real user turn prints as one. A kind of entry added later and not taught
    // to this function shows by its own name rather than as the user saying nothing.
    if (ex.role && ex.role !== 'user') return `  [${ex.role}]`;
    // The paid voice failed on this one and the device's voice said it instead. Saved
    // per turn all along; shown so a report says which sentences it happened to (Ken,
    // November 22 2026).
    // (provider reads 'browser' on these turns - it names what spoke, not what failed.)
    const fell = ex.tts && ex.tts.fellBack ? "   [said in this device's voice - the paid voice failed]" : '';
    return `  user: ${ex.selectedText || ''}${fell}`;
}

// Build the full bug report: for each conversation that had errors, its transcript
// (read back from the data folder, or the live in-memory turns for the current
// conversation) followed by that conversation's errors. This is what Copy puts on
// the clipboard so a report carries the conversation, not just the error (Ken).
/* Errors recorded in the saved conversations on disk, grouped like the in-app log.
 *
 * ⚠ THE TWO STORES DRIFT APART, AND THE REPORT USED TO BELIEVE ONLY ONE OF THEM. An
 * error is written to BOTH the browser's own list and the conversation's file, but
 * the browser's list is origin-scoped and is lost whenever browser storage is —
 * which the August 1 2026 web-address change did to every tester at once. A real
 * report then arrived saying "Errors recorded 7" in the usage summary and
 * "(no errors recorded)" three lines below it, from the same app, in the same file.
 *
 * The damage is not the contradiction, it is that transcripts hang off this list:
 * an empty list attaches NO transcript, so the one thing that could explain the
 * complaint is missing exactly when the tester needed it most. Falling back to disk
 * recovers both, because that is where the errors and the transcripts already are.
 */
async function errorsFromDisk(given = null) {
    const groups = new Map();
    let logs = given || [];
    if (!given) { try { logs = await storage.listConversationLogs(); } catch { return []; } }
    for (const { id, data } of logs) {
        const errs = ((data && data.exchanges) || []).filter(e => e && e.role === 'error');
        if (!errs.length) continue;
        groups.set(id, errs.map(e => ({
            ts: e.ts || e.time || null, version: e.version, context: e.context, message: e.message, extra: e.extra,
        })));
    }
    return [...groups.keys()].sort().reverse().map(id => [id, groups.get(id)]);
}

// `unreportedOnly` is the problem report: only errors not yet sent to us by an earlier
// report, weekly or problem (Ken, October 11 2026). The Copy button in Troubleshooting
// passes nothing and gets the full history. The newest error included is kept in
// reportErrorMark, and saved as sent once the report has gone.
let reportErrorMark = '';
async function buildErrorReport({ unreportedOnly = false, logs = null } = {}) {
    // ⚠ MERGED, NOT A FALLBACK (CR-142). The in-app list can lose errors (a cleared
    // browser, a new web address) while the saved conversations keep them, and one new
    // error used to hide every older one. Errors on disk that the list does not have
    // are added, except those from before the user last pressed Clear.
    const merged = convLogic.mergeErrorGroups(groupErrorsByConversation(), await errorsFromDisk(logs),
        storage.loadErrorLogClearedAt());
    let groups = merged.groups;
    if (unreportedOnly) {
        const unsent = convLogic.unreportedErrorGroups(merged.groups, storage.loadWeeklyErrorMark());
        groups = unsent.groups;
        reportErrorMark = unsent.newest;
    }
    const fromDisk = merged.added > 0;
    const out = [
        'Conversant AAC — error report',
        `App version: ${APP_VERSION}`,
        `Generated: ${new Date().toISOString()}`,
        '',
    ];
    if (unreportedOnly) {
        out.push('(errors not sent in an earlier report - the full list is in Settings > Troubleshooting)', '');
    }
    if (!groups.length) {
        out.push(unreportedOnly ? '(no errors since the last report)' : '(no errors recorded)');
        return out.join('\n');
    }
    if (fromDisk) {
        // Say where these came from. The in-app error list being empty while the
        // saved conversations are not is itself worth knowing when reading a report.
        out.push('(some of these were read from the saved conversations - the in-app error list',
                 ' did not have them, which usually means browser storage was cleared or the app',
                 ' changed address)', '');
    }

    for (const [id, errs] of groups) {
        out.push(`════════ Conversation ${id} ════════`);
        const known = logs && logs.find((l) => l && l.id === id);
        const convLog = id === '(none)' ? null : (known ? known.data : await storage.readConversationLog(id));
        // Checked FIRST (CR-074): a conversation turned private part-way through still
        // has its earlier turns on disk, and they must not reach a report.
        const isPrivate = storage.isConversationPrivate(id, convLog);
        if (isPrivate) {
            out.push('Transcript: [private conversation — transcript withheld]');
        } else if (convLog && convLog.exchanges && convLog.exchanges.length) {
            out.push(`Started: ${convLog.started || '?'}`);
            out.push('Transcript:');
            for (const ex of convLog.exchanges) out.push(transcriptLine(ex));
        } else if (id === storage.getConversationId() && conversationHistory.length) {
            // The current conversation may not be fully on disk yet (an error can
            // fire before the turn is committed) — fall back to the live turns.
            out.push('Transcript (live — this conversation is still open):');
            for (const t of conversationHistory) out.push(`  ${t.role}: ${t.text}`);
        } else {
            out.push('Transcript: [not available — no data folder, or the conversation was not saved]');
        }
        out.push('', `Errors (${errs.length}):`);
        for (const e of errs) {
            out.push(`  ${e.ts || '?'} v${e.version || '?'} [${e.context}] ${e.message}` + (e.extra && !isPrivate ? ` | ${JSON.stringify(e.extra)}` : ''));
        }
        out.push('');
    }
    return out.join('\n');
}

function openSettings() {
    const dialog = document.getElementById('settingsDialog');
    phraseAudio.pause();   // nothing is fetched while Settings is open (Ken)
    resetSpokenHelp();   // never open with the "?" still armed from last time (CR-287)
    // "Auto chose ..." describes a test run earlier; it is not true on a new visit (CR-246).
    const partnerNote = document.getElementById('partnerVoiceStatus');
    if (partnerNote) { partnerNote.hidden = true; partnerNote.textContent = ''; }
    const apiKeyInput = document.getElementById('apiKeyInput');
    const voiceSelect = document.getElementById('voiceSelect');
    const silenceThresholdInput = document.getElementById('silenceThresholdInput');
    const autoRelistenInput = document.getElementById('autoRelistenInput');
    const listenChimeInput = document.getElementById('listenChimeInput');
    const initialDelayInput = document.getElementById('initialDelayInput');
    const subsequentDelayInput = document.getElementById('subsequentDelayInput');
    const maxPlaceholdersInput = document.getElementById('maxPlaceholdersInput');
    const placeholderEaseOffInput = document.getElementById('placeholderEaseOffInput');
    const responsesPerCategoryInput = document.getElementById('responsesPerCategoryInput');
    const colorSchemeInput = document.getElementById('colorSchemeInput');
    const cardTextModeInput = document.getElementById('cardTextModeInput');
    const commandLabelsInput = document.getElementById('commandLabelsInput');
    const choiceChipMaxInput = document.getElementById('choiceChipMaxInput');
    const justListeningHoldInput = document.getElementById('justListeningHoldInput');

    showRedactedKey(apiKeyInput, storage.loadApiKey());
    populateVoiceSelect();
    populatePartnerVoiceSelect();
    silenceThresholdInput.value = storage.loadSilenceThreshold();
    autoRelistenInput.checked = storage.loadAutoRelisten();
    listenChimeInput.checked = storage.loadListenChime();
    responsesPerCategoryInput.value = storage.loadResponsesPerCategory();
    colorSchemeInput.value = storage.loadColorScheme();
    cardTextModeInput.value = storage.loadCardTextMode();
    commandLabelsInput.value = storage.loadCommandLabels();
    choiceChipMaxInput.value = storage.loadChoiceChipMax();
    justListeningHoldInput.value = storage.loadJustListeningHold();
    const keyboardMode = storage.loadKeyboardMode();
    const keyboardRadio = document.querySelector(`input[name="keyboardMode"][value="${keyboardMode}"]`);
    if (keyboardRadio) keyboardRadio.checked = true;
    const bottomLayoutSelect = document.getElementById('bottomLayoutSelect');
    const sideLayoutSelect = document.getElementById('sideLayoutSelect');
    const sideDockPositionToggle = document.getElementById('sideDockPositionToggle');
    fillLayoutSelect(bottomLayoutSelect, LAYOUT_LIST, storage.loadBottomLayout());
    fillLayoutSelect(sideLayoutSelect, LAYOUT_LIST, storage.loadSideLayout());
    sideDockPositionToggle.checked = storage.loadSideDockPosition() === 'right';
    // Keyboard dock (side/bottom) — one choice for every typing context.
    const dockRadio = document.querySelector(`input[name="keyboardDock"][value="${storage.loadKeyboardDock()}"]`);
    if (dockRadio) dockRadio.checked = true;
    updateKeyboardPositionGroups();
    reflectOptionsArrangement();
    updateUsageDisplay();
    const placeholderSettings = storage.loadPlaceholderSettings();
    initialDelayInput.value = placeholderSettings.initialDelay;
    subsequentDelayInput.value = placeholderSettings.subsequentDelay;
    maxPlaceholdersInput.value = placeholderSettings.maxPlaceholders;
    placeholderEaseOffInput.value = placeholderSettings.placeholderEaseOff;
    // Express Panel tap controls (no set selector — one list, always shown).
    const doubleTapMsSelect = document.getElementById('doubleTapMsSelect');
    const tapMode = storage.loadExpressTapMode();
    const tapRadio = document.querySelector(`input[name="expressTapMode"][value="${tapMode}"]`);
    if (tapRadio) tapRadio.checked = true;
    doubleTapMsSelect.value = storage.loadDoubleTapMs();
    reflectSwitchSettings();
    reflectBandSizes();
    // Button sizing sliders (unitless 0–100).
    const buttonGapSlider = document.getElementById('buttonGapSlider');
    const dockSepSlider = document.getElementById('dockSepSlider');
    const appMarginSlider = document.getElementById('appMarginSlider');
    const transcriptSepSlider = document.getElementById('transcriptSepSlider');
    buttonGapSlider.value = String(buttonGapSliderMm(remPx()));
    dockSepSlider.value = storage.loadDockSepPos();
    appMarginSlider.value = storage.loadAppMarginPos();
    transcriptSepSlider.value = storage.loadTranscriptSepPos();
    // Text-size selects (string-valued multipliers).
    const transcriptFontSelect = document.getElementById('transcriptFontSelect');
    const composerFontSelect = document.getElementById('composerFontSelect');
    const expressFontSelect = document.getElementById('expressFontSelect');
    const responseFontSelect = document.getElementById('responseFontSelect');
    const hintFontSelect = document.getElementById('hintFontSelect');
    transcriptFontSelect.value = String(storage.loadTranscriptFontScale());
    composerFontSelect.value = String(storage.loadComposerFontScale());
    expressFontSelect.value = String(storage.loadExpressFontScale());
    responseFontSelect.value = String(storage.loadResponseFontScale());
    hintFontSelect.value = String(storage.loadHintFontScale());
    const settingsFontSelect = document.getElementById('settingsFontSelect');
    settingsFontSelect.value = String(storage.loadSettingsFontScale());
    // Conversation privacy default (the Command Bar "Don't save" button overrides
    // it live for the current conversation).
    const noSaveDefaultInput = document.getElementById('noSaveDefaultInput');
    noSaveDefaultInput.checked = storage.loadNoSaveDefault();
    // Takes effect for the NEXT conversation straight away (Ken, November 21 2026). It
    // used to be read only at startup and at End conversation, so the first
    // conversation after changing it still followed the old default. A conversation
    // already under way keeps its own choice: that is what the Command Bar button is
    // for, and switching it here would delete or start a record without asking.
    noSaveDefaultInput.onchange = () => {
        storage.saveNoSaveDefault(noSaveDefaultInput.checked);
        if (!conversationInProgress() && !storage.getConversationId()) {
            conversationPrivate = noSaveDefaultInput.checked;
            applyPrivacyState();
        }
    };
    // Use the whole screen. Applying it here, in the change handler, is what makes
    // the toggle the way BACK IN too: tapping it is a user gesture, so a user who
    // has left fullscreen (Esc, or the browser dropping it) can restore it without
    // relaunching — Start having already been consumed.
    // Not offered on WebKit — no effect in a Home Screen app, and it breaks Settings
    // and the Listen button in a Safari tab. See requestAppFullscreen, which refuses
    // there too, so a stored `true` is inert rather than stranded behind a hidden control.
    const fullscreenInput = document.getElementById('fullscreenInput');
    document.getElementById('fullscreenGroup').hidden = platform.isIOS();
    // Screen orientation: Android only - see applyScreenOrientation.
    document.getElementById('screenOrientationGroup').hidden = !platform.isAndroid();
    const orientRadio = document.querySelector(
        `input[name="screenOrientation"][value="${storage.loadScreenOrientation()}"]`);
    if (orientRadio) orientRadio.checked = true;
    document.querySelectorAll('input[name="screenOrientation"]').forEach((radio) => {
        radio.onchange = () => {
            storage.saveScreenOrientation(
                document.querySelector('input[name="screenOrientation"]:checked')?.value || 'any');
            applyScreenOrientation();
        };
    });
    fullscreenInput.checked = storage.loadFullscreen();
    fullscreenInput.onchange = () => {
        storage.saveFullscreen(fullscreenInput.checked);
        if (fullscreenInput.checked) requestAppFullscreen();
        else exitAppFullscreen();
    };
    updateFolderDisplay();

    // Reset to General tab (keep the roving tabindex + aria-selected in sync).
    // This bypasses handleSettingsTab, so put the panel back in the dock explicitly
    // — otherwise a close path that missed it would strand the panel in a hidden
    // dialog and the dock would open empty.
    hostExpressPanel(false);
    document.querySelectorAll('#settingsTabs .settings-tab').forEach(t => {
        const on = t.dataset.tab === 'general';
        t.classList.toggle('active', on);
        t.tabIndex = on ? 0 : -1;
        t.setAttribute('aria-selected', String(on));
    });
    document.querySelectorAll('#settingsContent .tab-panel').forEach(p => p.classList.remove('active'));
    document.querySelector('.tab-panel[data-tab="general"]').classList.add('active');

    dialog.showModal();
    // Park focus on the (non-input) header so the dialog doesn't autofocus the
    // API-key field — which would pop the on-screen keyboard on open and race
    // with tab switches. The keyboard then appears only when a field or a
    // layout setting is tapped.
    document.getElementById('settingsHeader')?.focus();
    // The default (General) tab is shown without going through activateSettingsTab,
    // so its sections are built here. Every other tab is built when first visited.
    makeGroupsCollapsible(document.querySelector('.tab-panel[data-tab="general"]'));

    document.getElementById('pickFolderBtn').onclick = async () => {
        setStatusLine('dataFolderStatus', null, '');
        try {
            if (!(await confirmFolderChoice({ switchUser: storage.loadSwitchCount() > 0 }))) return;
            await storage.pickDataFolder();
            await adoptDataFolder();
        } catch (err) {
            if (err.name !== 'AbortError') {
                // Beside the folder name, where it can be seen: the status bar this used
                // to write to has been hidden since v0.5.2 (CR-244).
                setStatusLine('dataFolderStatus', 'warn', `Could not use that folder: ${err.message}`);
                ui.setStatus(`Folder error: ${err.message}`);
            }
        }
    };

    document.getElementById('resetUsageBtn').onclick = () => {
        storage.resetUsage();
        updateUsageDisplay();
    };

    // Reload the app (About tab) — a keyboard-free equivalent of Ctrl+Shift+R for a
    // tablet with no keyboard attached (Ken, July 2026). Refreshes the service
    // worker and clears its caches so the reload re-fetches the latest code from
    // the network instead of an offline copy. Not destructive: committed exchanges
    // are already logged to disk; only the on-screen (uncommitted) state resets.
    document.getElementById('reloadAppBtn').onclick = async () => {
        ui.setStatus('Reloading the app…');
        try {
            if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg) await reg.update();
            }
            if (window.caches && caches.keys) {
                const keys = await caches.keys();
                await Promise.all(keys.map((k) => caches.delete(k)));
            }
        } catch { /* best effort — reload anyway */ }
        location.reload();
    };

    // Error log viewer (About tab) — populate now (Settings just opened) so Ken can
    // read what failed without a keyboard/devtools; Copy for a bug report, Clear to
    // reset the in-app view (the data-folder errors.log stays as the permanent record).
    renderErrorLog();
    document.getElementById('copyErrorLogBtn').onclick = async () => {
        const btn = document.getElementById('copyErrorLogBtn');
        const orig = btn.dataset.label || (btn.dataset.label = btn.textContent);   // CR-245
        const show = (word) => { btn.textContent = word; setTimeout(() => { btn.textContent = orig; }, 1500); };
        try {
            await navigator.clipboard.writeText(await buildErrorReport());
            show('Copied ✓');
        } catch {
            // Refused, usually because building the report took long enough that the
            // browser no longer counts the tap (iPad). It used to fail with no sign at
            // all (CR-272).
            show('Copy blocked');
        }
    };
    document.getElementById('clearErrorLogBtn').onclick = async () => {
        if (!(await confirmDanger({
            title: 'Clear the error log?',
            body: 'This clears the in-app error list. The errors.log file in your data folder is kept.',
            confirmLabel: 'Clear',
        }))) return;
        storage.clearErrorLog();
        renderErrorLog();
    };

    // --- Troubleshooting tab (Ken, August 7 2026) ---
    const flash = (btn, word = 'Copied ✓') => {
        // The label is kept once: a second tap inside the 1.5 s used to capture
        // "Copied ✓" as the label and leave the button saying it for good (CR-245).
        const orig = btn.dataset.label || (btn.dataset.label = btn.textContent);
        btn.textContent = word;
        setTimeout(() => { btn.textContent = orig; }, 1500);
    };
    const copyFrom = (btnId, getText) => {
        const btn = document.getElementById(btnId);
        if (!btn) return;
        btn.onclick = async () => {
            try { await navigator.clipboard.writeText(await getText()); flash(btn); }
            catch { flash(btn, 'Copy blocked'); }
        };
    };
    // Known issues — a page, not a bundled copy (Ken, August 9 2026). Opened in a
    // new tab so the app is never navigated away from: on an installed app that
    // hands off to the browser and leaves the conversation screen exactly as it was.
    const knownIssuesBtn = document.getElementById('knownIssuesBtn');
    if (knownIssuesBtn) knownIssuesBtn.onclick = () => {
        window.open(KNOWN_ISSUES_URL, '_blank', 'noopener');
    };
    // The notes for every user, readable again any time. Shown only once the notice
    // itself is switched on, since "Before You Use It" isn't on the website before then.
    const beforeYouUseGroup = document.getElementById('beforeYouUseGroup');
    if (beforeYouUseGroup) {
        beforeYouUseGroup.hidden = !(beforeYouUse.SHOW_NOTICE || beforeYouUse.forcedByAddress(location.search));
    }
    const beforeYouUseBtn = document.getElementById('beforeYouUseBtn');
    if (beforeYouUseBtn) beforeYouUseBtn.onclick = () => {
        window.open(beforeYouUse.READ_MORE_URL, '_blank', 'noopener');
    };
    copyFrom('copyUsageSummaryBtn', () => document.getElementById('usageSummaryView').value);
    copyFrom('copySystemInfoBtn', () => document.getElementById('systemInfoView').value);
    const refreshBtn = document.getElementById('refreshUsageSummaryBtn');
    if (refreshBtn) refreshBtn.onclick = () => renderTroubleshooting();
    const sendReportBtn = document.getElementById('sendProblemReportBtn');
    if (sendReportBtn) sendReportBtn.onclick = () => sendProblemReport();
    const clearNoteBtn = document.getElementById('clearProblemNoteBtn');
    if (clearNoteBtn) clearNoteBtn.onclick = async () => {
        const box = document.getElementById('problemNoteInput');
        if (!box || !box.value.trim()) return;   // nothing to lose, so nothing to ask
        // ⚠ CONFIRMED, because for this population a typed report IS significant work:
        // composing it may have taken minutes on the on-screen keyboard, and there is
        // no undo on a textarea the app has emptied. The standing rule is that anything
        // which can wipe away significant work asks first, through the red danger card
        // rather than the browser's own dialog (which reads as routine and gets
        // dismissed on autopilot).
        if (!(await confirmDanger({
            title: 'Clear what you have written?',
            body: 'This deletes the description you typed. It cannot be undone.',
            confirmLabel: 'Clear it',
            cancelLabel: 'Keep it',
        }))) return;
        box.value = '';
        box.focus();
    };
    const testerNameInput = document.getElementById('testerNameInput');
    if (testerNameInput) testerNameInput.oninput = () => {
        storage.saveTesterName(testerNameInput.value);
        const status = document.getElementById('testerNameStatus');
        if (status) status.textContent = testerNameInput.value.trim() ? '' : 'Not set — reports will not say who they are from.';
    };
    const weeklyEnabledInput = document.getElementById('weeklySendEnabledInput');
    if (weeklyEnabledInput) weeklyEnabledInput.onchange = () => {
        storage.saveWeeklySendEnabled(weeklyEnabledInput.checked);
        // The same switch governs COUNTING, not just sending. A tester who turns
        // reporting off and still has every tap written to metrics.log has been
        // misled about what the switch does, and it is the one switch in the app
        // whose whole purpose is to be believed.
        metrics.setEnabled(weeklyEnabledInput.checked);
    };

    // Settings profiles (About tab) — save the whole settings bundle to the data
    // folder under a name, and re-apply it later. Populate the picker now.
    renderSettingsProfiles();
    setProfileStatus('');
    const profileNameInput = document.getElementById('settingsProfileNameInput');
    const profileSelect = document.getElementById('settingsProfileSelect');
    const saveCurrentProfile = async () => {
        const name = profileNameInput.value;
        try {
            if (await storage.settingsProfileExists(name)) {
                if (!(await confirmDanger({
                    title: 'Overwrite that profile?',
                    body: `A settings profile named "${name.trim()}" already exists. Replace it with your current settings?`,
                    confirmLabel: 'Overwrite',
                }))) return;
            }
            const saved = await storage.saveSettingsProfile(name);
            // The just-saved profile now matches the current settings — mark it active
            // so the picker reflects it (here and after a reload).
            storage.saveActiveSettingsProfile(saved);
            profileNameInput.value = '';
            await renderSettingsProfiles();
            profileSelect.value = saved;
            setProfileStatus(`Saved “${saved}”. In use: “${saved}”.`);
        } catch (err) {
            setProfileStatus(err.message || 'Could not save the profile.');
        }
    };
    document.getElementById('saveSettingsProfileBtn').onclick = saveCurrentProfile;
    // Enter in the name box saves the current settings under that name (Ken).
    profileNameInput.onkeydown = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); saveCurrentProfile(); }
    };
    document.getElementById('loadSettingsProfileBtn').onclick = async () => {
        const name = profileSelect.value;
        if (!name) return;
        // A profile is a file in the data folder, so it may have been edited or put
        // there by someone else. Say what it would do that matters BEFORE loading it
        // (security review, October 25 2026).
        let extra = '';
        try {
            const look = await storage.inspectSettingsProfile(name);
            if (look.privacy.length) {
                extra += `\n\nIt would also change ${look.privacy.length === 1 ? 'a privacy choice' : 'privacy choices'} on this device:\n\n• ${look.privacy.join('\n• ')}`;
            }
            if (look.rejected.length) {
                const names = [...new Set(look.rejected.map((r) => r.label))].join(', ');
                extra += `\n\n${look.rejected.length === 1 ? 'One setting in it is' : 'Some settings in it are'} not usable and will stay as ${look.rejected.length === 1 ? 'it is' : 'they are'} here: ${names}.`;
            }
        } catch { /* unreadable - the load below reports that */ }
        if (!(await confirmDanger({
            title: 'Load these settings?',
            body: `This replaces all of your current settings with the “${name}” profile, then reloads the app. Your API key stays as it is.${extra}`,
            confirmLabel: 'Load',
        }))) return;
        try {
            await storage.applySettingsProfile(name);
            // Record which profile is now in effect (written after the merge, since
            // it's an excluded key) so the picker reflects it after the reload.
            storage.saveActiveSettingsProfile(name);
            location.reload(); // re-apply every setting exactly as at startup
        } catch (err) {
            setProfileStatus(err.message || 'Could not load the profile.');
        }
    };
    // Overwrite the SELECTED profile with the settings currently in effect. This is
    // the counterpart to Load: tweak a setting, then put the change back where it
    // came from. Confirmed because it destroys the profile's previous contents —
    // the same bar Save-over-an-existing-name already meets.
    document.getElementById('updateSettingsProfileBtn').onclick = async () => {
        const name = profileSelect.value;
        if (!name) return;
        if (!(await confirmDanger({
            title: 'Replace that profile?',
            body: `Replace the “${name}” profile with your current settings? Whatever it holds now is lost.`,
            confirmLabel: 'Replace',
        }))) return;
        try {
            const saved = await storage.saveSettingsProfile(name);
            // It now matches the live settings, so it is the profile in effect.
            storage.saveActiveSettingsProfile(saved);
            await renderSettingsProfiles();
            profileSelect.value = saved;
            setProfileStatus(`Updated “${saved}”. In use: “${saved}”.`);
        } catch (err) {
            setProfileStatus(err.message || 'Could not update the profile.');
        }
    };
    document.getElementById('deleteSettingsProfileBtn').onclick = async () => {
        const name = profileSelect.value;
        if (!name) return;
        if (!(await confirmDanger({
            title: 'Delete this profile?',
            body: `Delete the settings profile “${name}”? This removes its file from your data folder.`,
            confirmLabel: 'Delete',
        }))) return;
        try {
            await storage.deleteSettingsProfile(name);
            // If the deleted profile was the one in effect, forget the pointer (the live
            // settings are unchanged; they're just no longer "named").
            if (storage.loadActiveSettingsProfile() === name) storage.saveActiveSettingsProfile('');
            await renderSettingsProfiles();
            setProfileStatus(`Deleted “${name}”.`);
        } catch (err) {
            setProfileStatus(err.message || 'Could not delete the profile.');
        }
    };

    wireBackupControls();
    wireDeleteEverything();

    document.getElementById('makeStorageDurableBtn').onclick = async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        const granted = await storage.requestPersistentStorage();
        btn.disabled = false;
        if (!granted) {
            // A refusal is not an error to hide. On a tablet this is the difference
            // between data that survives and data that does not, and the honest
            // answer is that the browser said no and a backup is now the real
            // protection — measured behavior in a Safari tab, July 30 2026.
            const el = document.getElementById('storageDurabilityStatus');
            el.textContent = 'The browser declined. It may erase this data after about a week without use — ' +
                'export a backup below and keep it somewhere safe. Installing the app to your Home Screen ' +
                'usually gets the promise granted.';
            el.className = 'setting-hint storage-warn';
            btn.hidden = true;
            return;
        }
        updateStorageDurability(true);
    };

    document.getElementById('saveKeyguardDesignBtn').onclick = saveKeyguardDesign;

    document.getElementById('testVoiceBtn').onclick = () => {
        tts.setVoice(voiceSelect.value || null);
        tts.speak('This is how I will sound during our conversation.');
    };

    // Test the practice partner's voice. This works for "Auto" too: Auto is not
    // random — pickPartnerVoice takes the first voice that is not the user's own —
    // so it can be resolved here and demonstrated exactly. That matters because
    // Auto is the DEFAULT, and a Test button that refused the default would leave
    // the common case unhearable. The resolved name is shown for Auto, since
    // otherwise the user has no way to know what they just heard.
    // NOTE: read the element here rather than using the `partnerVoiceSelect` const,
    // which is declared further down this function — referencing it now would hit
    // the temporal dead zone the moment the change listener below is attached.
    const partnerVoiceEl = document.getElementById('partnerVoiceSelect');
    document.getElementById('testPartnerVoiceBtn').onclick = () => {
        const status = document.getElementById('partnerVoiceStatus');
        const isAuto = !partnerVoiceEl.value;
        const uri = pickPartnerVoice(partnerVoiceEl.value);
        // The one case Auto genuinely cannot satisfy: a device with a single voice
        // has no other to fall back to, so the partner would sound exactly like the
        // user. Say so rather than playing an identical voice and looking broken.
        if (isAuto && !uri) {
            status.textContent = 'This device only offers one voice, so the other person ' +
                'will sound exactly like you. Practice still works.';
            status.hidden = false;
            return;
        }
        if (isAuto) {
            const v = tts.getVoices().find(x => x.voiceURI === uri);
            status.textContent = `Auto chose ${v ? v.name : 'another voice'}.`;
            status.hidden = false;
        } else {
            status.hidden = true;
        }
        tts.speak('Hello — in Practice Mode, this is the voice of the person you are talking to.',
            { voiceURI: uri });
    };

    // No Save button (Ken, June 14 2026): every control applies AND persists
    // immediately, so Settings doubles as a live test bench (e.g. trying the
    // side-dock keyboard layouts). Close just dismisses the panel.
    wireKeyField(apiKeyInput, {
        load: () => storage.loadApiKey() || '',
        save: (key) => { llm.setApiKey(key); storage.saveApiKey(key); },
        onChange: () => reflectApiKeyFormat(),   // red warning if it looks malformed
    });
    reflectApiKeyFormat();          // reflect the current saved value on open
    // Paste button beside the API-key field — replaces the keyboard's removed
    // clipboard toolbar as the way to paste a long `sk-ant-…` key.
    // Every outcome is reported. Reading the clipboard is not a plain function
    // call on every platform: Safari answers it by putting up its own "Paste"
    // confirmation that the user has to tap, and rejects if they don't. Swallowing
    // that silently made this look like a dead button on an iPad while the OS's
    // own touch-and-hold Paste worked fine (Ken, July 30 2026) — so a refusal now
    // names the alternative instead of leaving the user with nothing.
    document.getElementById('pasteApiKeyBtn').onclick = async () => {
        try {
            const text = await readClipboardText(showApiKeyStatus);
            if (!text) {
                showApiKeyStatus('warn', 'The clipboard is empty — copy your key first.');
                return;
            }
            setKeyFieldValue(apiKeyInput, text);
            // The input handler runs the format check, which reports on its own if
            // what was pasted doesn't look like a key.
        } catch {
            showApiKeyStatus('warn', pasteRefusedMessage('the box above'));
        }
    };
    // Test button — the only way to catch a subtly-wrong key (right format, wrong
    // characters). Verifies against the API (GET /v1/models, bills no tokens).
    document.getElementById('testApiKeyBtn').onclick = async () => {
        const key = keyFieldValue(apiKeyInput) ?? (storage.loadApiKey() || '');
        if (!key) {
            // The box should be empty here. If it is not, the box and the saved copy
            // disagree, which is the failure Ken met on an iPad (October 28 2026):
            // record the state - lengths and flags, never the key - so a report shows it.
            if (apiKeyInput.value.trim()) {
                storage.logError('key-test-empty',
                    `apiKeyInput shows ${apiKeyInput.value.trim().length} chars, redacted=${!!apiKeyInput.dataset.redacted}, readOnly=${apiKeyInput.readOnly}, focused=${document.activeElement === apiKeyInput}, saved copy ${(storage.loadApiKey() || '').length} chars`);
            }
            showApiKeyStatus('warn', 'Enter your key first, then tap Test.');
            return;
        }
        const btn = document.getElementById('testApiKeyBtn');
        btn.disabled = true;
        showApiKeyStatus('checking', 'Checking your key…');
        const res = await llm.testApiKey(key);
        btn.disabled = false;
        // ⚠ THE SECOND SENTENCE IS THE ONLY MECHANICAL SIGNAL THAT THE MODEL HAS AGED.
        // The app sat three months on one that was a generation behind and half again
        // as dear, and nobody knew. The list was already being fetched to check the key;
        // only the reading of it is new. It states the facts and recommends nothing —
        // newer is not better, and moving to this one would have broken the app outright
        // if it had been done mechanically.
        if (res.ok && res.newer) {
            showApiKeyStatus('ok', `✓ Your key is working. Using ${res.model}; `
                + `${res.newer.id} has since been released (${res.newer.released}).`);
        } else if (res.ok) showApiKeyStatus('ok', `✓ Your key is working. Using ${res.model || 'the current model'}.`);
        else if (res.reason === 'rejected') showApiKeyStatus('warn', '✗ The key was rejected — check you copied all of it, including the end.');
        else if (res.reason === 'refused') showApiKeyStatus('warn', '✗ Anthropic refused the connection from here. If you use a VPN, turn it off or choose a US location, then test again.');
        else if (res.reason === 'empty') showApiKeyStatus('warn', 'Enter your key first, then tap Test.');
        else showApiKeyStatus('warn', "Couldn't reach the service — check your internet connection and try again.");
    };
    // --- Transcription backend (Ken, July 30 2026) ---------------------------
    // Changing the provider takes effect at once (switchHearing, below); a key is
    // read when listening starts. Neither needs a reload any more.
    const deepgramKeyInput = document.getElementById('deepgramKeyInput');
    const reflectSttProvider = () => {
        const provider = storage.loadSttProvider();
        const radio = document.querySelector(`input[name="sttProvider"][value="${provider}"]`);
        if (radio) radio.checked = true;
        recheckKeyNotes();   // runs on every open of Settings too (CR-246)
        // The key field itself is always on screen (it is shared with the voice
        // choice below); only what this costs is conditional.
    };
    wireKeyField(deepgramKeyInput, {
        load: () => storage.loadDeepgramKey() || '',
        save: (key) => storage.saveDeepgramKey(key),
        // Typing a key is what makes the voices worth showing, so the pickers fill in
        // as it is entered rather than on the next reload. Defined further down this
        // function; it only ever runs from an event, so the order is fine.
        onChange: () => { refreshDeepgramVoices(); adoptChosenHearingIfKeyed('deepgram'); },
    });
    reflectSttProvider();
    document.querySelectorAll('input[name="sttProvider"]').forEach((radio) => {
        radio.onchange = () => {
            if (!radio.checked) return;
            storage.saveSttProvider(radio.value);
            reflectSttProvider();
            /*
             * ⚠ THE CHOICE TAKES EFFECT NOW. It used to need a restart, and the note
             * saying so went beside DEEPGRAM's key whatever was chosen — so somebody
             * picking OpenAI was told, next to the wrong service, that nothing had
             * happened yet. The outcome was the one that matters: the setting read one
             * service and a different one went on doing the listening, with nothing on
             * screen disagreeing.
             */
            if (!switchHearing(radio.value)) {
                // Put the setting and the radio back to what is actually listening.
                const now = stt.currentSource();
                storage.saveSttProvider(now === 'browser' ? 'builtin' : now);
                reflectSttProvider();
                setStatusLine('sttProviderStatus', 'warn',
                    'This browser cannot listen by itself, so this choice is not available here. Choose a paid listening service instead.');
                return;
            }
            // The saved turn records WHICH service heard each line, so it moves with the
            // source - read back from stt inside switchHearing rather than from the
            // radio: what was asked for and what was built are not the same thing when
            // a service cannot be constructed and the free recognizer takes over.
            /*
             * The confirmation goes where the CHOICE was made, not beside a key field.
             * It used to be sent to whichever key the choice depended on, which for four
             * of the six services put it next to a different service's key and for the
             * free one put it next to a paid service's. A message beside the wrong key
             * is worse than none: it reads as though THAT key was what just changed.
             */
            const needsKey = radio.value !== 'builtin';
            const haveKey = !needsKey || !!sttKeyFor(radio.value);
            setStatusLine('sttProviderStatus', haveKey ? 'ok' : 'warn',
                !needsKey
                    ? 'Saved, and in use now. This device does the listening, at no cost.'
                    : haveKey
                        ? 'Saved, and in use now.'
                        : 'Saved, and in use now — but this service needs a key before it can hear anything. Add one below.');
        };
    });
    const pasteDeepgramBtn = document.getElementById('pasteDeepgramKeyBtn');
    if (pasteDeepgramBtn) {
        pasteDeepgramBtn.onclick = async () => {
            try {
                const text = await readClipboardText(showDeepgramStatus);
                if (!text) { showDeepgramStatus('warn', 'The clipboard is empty — copy your key first.'); return; }
                setKeyFieldValue(deepgramKeyInput, text);
                showDeepgramStatus(null, '');
            } catch {
                showDeepgramStatus('warn', pasteRefusedMessage('the box above'));
            }
        };
    }
    wireKeyClearButtons();
    const testDeepgramBtn = document.getElementById('testDeepgramKeyBtn');
    if (testDeepgramBtn) {
        // Opens the streaming socket and closes it again: it authenticates the key
        // without sending audio, so it bills nothing.
        testDeepgramBtn.onclick = async () => {
            const key = keyFieldValue(deepgramKeyInput) ?? (storage.loadDeepgramKey() || '');
            if (!key) { showDeepgramStatus('warn', 'Enter your key first, then tap Test.'); return; }
            testDeepgramBtn.disabled = true;
            showDeepgramStatus('checking', 'Checking your key…');
            const res = await sttDeepgram.testKey(key);
            testDeepgramBtn.disabled = false;
            showDeepgramStatus(res.ok ? 'ok' : 'warn', res.message);
        };
    }

    // --- Azure Speech key and region ---
    //
    // The region is stored plainly rather than through wireKeyField, because it is
    // not a secret: it must survive a settings profile and a backup so a restored
    // setup asks only for the key. Only the key is redacted and excluded.
    const azureKeyInput = document.getElementById('azureKeyInput');
    const azureRegionInput = document.getElementById('azureRegionInput');
    wireKeyField(azureKeyInput, {
        load: () => storage.loadAzureKey() || '',
        save: (key) => storage.saveAzureKey(key),
        onChange: () => {
            // ⚠ THE CACHED CATALOG BELONGS TO THE OLD KEY. A different account can
            // have a different list, so keeping it would show voices this key cannot
            // use — which fails at the Test button rather than here, where the cause
            // is no longer visible.
            storage.clearAzureVoiceCatalog();
            refreshAzureVoicesSoon();
            adoptChosenHearingIfKeyed('azure');
            reflectAzureTestAvailability();
        },
    });
    // Someone who set Azure up before the region had to be entered was running on the
    // silent "eastus" default. Write that down as their region, so the box shows what
    // is actually in force and Test stays available to them - a region box that went
    // blank on an upgrade would read as a setting that had been lost.
    if (!storage.loadAzureRegionSetting() && (storage.loadAzureKey() || '').trim()) {
        storage.saveAzureRegion('eastus');
    }
    const testAzureBtn = document.getElementById('testAzureKeyBtn');
    let azureTestRunning = false;
    // Test only once BOTH boxes hold something (Ken, September 19 2026). A key tried
    // against an assumed region is refused exactly like a bad key, which sends the
    // user to re-copy a key that was fine.
    const reflectAzureTestAvailability = () => {
        if (!testAzureBtn) return;
        const ready = !!(storage.loadAzureKey() || '').trim() && !!storage.loadAzureRegionSetting();
        testAzureBtn.disabled = azureTestRunning || !ready;
        testAzureBtn.title = ready ? '' : 'Enter both the key and the region first.';
    };
    if (azureRegionInput) {
        azureRegionInput.value = storage.loadAzureRegionSetting();
        // Property handlers, so re-opening Settings replaces rather than adds (CR-084).
        let regionTyped = azureRegionInput.value;
        azureRegionInput.oninput = () => {
            regionTyped = azureRegionInput.value;
            storage.saveAzureRegion(azureRegionInput.value);
            showAzureStatus(null, '');
            reflectAzureTestAvailability();
            // Which voices an account can use is a property of its region, so a region
            // change invalidates the list just as a key change does.
            storage.clearAzureVoiceCatalog();
            refreshAzureVoicesSoon();
        };
        // Show the stored form on blur - "(US) East US" becomes "eastus" - so the box
        // says exactly what the app will use.
        azureRegionInput.onblur = () => {
            // Saved first if it changed without an input event (CR-283).
            if (azureRegionInput.value !== regionTyped) azureRegionInput.oninput();
            azureRegionInput.value = storage.loadAzureRegionSetting();
            regionTyped = azureRegionInput.value;
        };
    }
    const pasteAzureBtn = document.getElementById('pasteAzureKeyBtn');
    if (pasteAzureBtn) {
        pasteAzureBtn.onclick = async () => {
            try {
                const text = await readClipboardText(showAzureStatus);
                if (!text) { showAzureStatus('warn', 'The clipboard is empty — copy your key first.'); return; }
                setKeyFieldValue(azureKeyInput, text);
                showAzureStatus(null, '');
            } catch {
                showAzureStatus('warn', pasteRefusedMessage('the key box'));
            }
        };
    }
    const pasteAzureRegionBtn = document.getElementById('pasteAzureRegionBtn');
    if (pasteAzureRegionBtn && azureRegionInput) {
        pasteAzureRegionBtn.onclick = async () => {
            try {
                const text = await readClipboardText(showAzureStatus);
                if (!text) { showAzureStatus('warn', 'The clipboard is empty — copy the region first.'); return; }
                azureRegionInput.value = text;
                azureRegionInput.dispatchEvent(new Event('input', { bubbles: true }));
                azureRegionInput.value = storage.loadAzureRegionSetting();
            } catch {
                showAzureStatus('warn', pasteRefusedMessage('the region box'));
            }
        };
    }
    if (testAzureBtn) {
        // ⚠ EXERCISES THE REQUEST THE APP ACTUALLY MAKES, not a cheaper proxy. Azure
        // has a token endpoint that would check the key for free — and would also pass
        // while the request the app makes is refused, which is exactly what happened
        // on Ken's iPad with Deepgram in August 2026, where Test passed and Listen
        // closed immediately. A diagnostic that does not exercise the failing path
        // sends you looking in the wrong place. It submits half a second of silence,
        // so it bills a fraction of a cent and transcribes nothing.
        testAzureBtn.onclick = async () => {
            const key = (keyFieldValue(azureKeyInput) ?? (storage.loadAzureKey() || '')).trim();
            const region = storage.loadAzureRegionSetting();
            if (!key || !region) { showAzureStatus('warn', 'Enter both the key and the region, then tap Test.'); return; }
            azureTestRunning = true;
            reflectAzureTestAvailability();
            showAzureStatus('checking', 'Checking your key…');
            const res = await sttAzure.testKey(key, region);
            azureTestRunning = false;
            reflectAzureTestAvailability();
            showAzureStatus(res.ok ? 'ok' : 'warn', res.message);
        };
    }
    reflectAzureTestAvailability();

    // The Azure set-up steps (Ken, September 19 and 21 2026). Each opens Microsoft's own
    // site in a new tab, so Conversant stays where the user left it; the password and
    // the credit card are typed only there. Step 1 is the PAY-AS-YOU-GO sign-up on
    // purpose - the free trial switches the whole subscription off after 30 days,
    // taking the free speech service with it. Step 2 is the set-up link, which fills in
    // Azure's form for a free-tier speech service; its template lives in
    // setup/azure-speech-free.json and is served from a GitHub gist (the link is also
    // recorded in setup/azure-speech-free-LINK.txt).
    // Step 1: Microsoft's own account sign-up, for someone with no Microsoft account.
    const MICROSOFT_ACCOUNT_URL = 'https://signup.live.com/';
    const AZURE_SIGN_UP_URL = 'https://azure.microsoft.com/pricing/purchase-options/pay-as-you-go';
    const AZURE_SETUP_URL = 'https://portal.azure.com/#create/Microsoft.Template/uri/'
        + 'https%3A%2F%2Fgist.githubusercontent.com%2FVolksswitch%2F9a7345de22bb73e708519b52ab891bfa'
        + '%2Fraw%2Fazure-speech-free.json';
    const openInNewTab = (url) => window.open(url, '_blank', 'noopener');
    const azureMsAccountBtn = document.getElementById('azureMsAccountBtn');
    if (azureMsAccountBtn) azureMsAccountBtn.onclick = () => openInNewTab(MICROSOFT_ACCOUNT_URL);
    const azureSignUpBtn = document.getElementById('azureSignUpBtn');
    if (azureSignUpBtn) azureSignUpBtn.onclick = () => openInNewTab(AZURE_SIGN_UP_URL);
    const azureCreateServiceBtn = document.getElementById('azureCreateServiceBtn');
    if (azureCreateServiceBtn) azureCreateServiceBtn.onclick = () => openInNewTab(AZURE_SETUP_URL);

    // --- Deepgram voice (Aura) ---
    // Unlike the transcription provider, this one takes effect immediately: tts.js
    // routes per utterance rather than building a source once at startup, so there
    // is nothing to reload.
    const auraVoiceSelect = document.getElementById('auraVoiceSelect');
    const auraPartnerVoiceSelect = document.getElementById('auraPartnerVoiceSelect');
    // One filler for both paid services: the voice lists are the same shape, so the
    // list to draw from is an argument rather than a second copy of this function.
    const fillVoiceSelect = (select, voices, selected, autoLabel) => {
        if (!select) return;
        select.innerHTML = '';
        if (autoLabel) {
            const auto = document.createElement('option');
            auto.value = '';
            auto.textContent = autoLabel;
            select.appendChild(auto);
        }
        // ⚠ A CHOSEN VOICE THAT IS NOT IN THE LIST IS STILL SHOWN, and this is the fix
        // for a measured fault rather than a nicety. Without it the browser falls back
        // to displaying the FIRST option while the app goes on speaking with the
        // stored one — Settings and reality disagree silently, and the next touch of
        // the picker overwrites the real choice with the one being displayed. It can
        // happen whenever the catalog is narrower than it was: offline, a different
        // key, or a voice Azure has retired.
        const known = new Set(voices.map((v) => v.id));
        const list = (selected && !known.has(selected))
            ? [{ id: selected, name: selected, detail: 'not in this account’s list' }, ...voices]
            : voices;
        list.forEach((v) => {
            const opt = document.createElement('option');
            opt.value = v.id;
            opt.textContent = v.preview ? `${v.name} — ${v.detail} (preview)` : `${v.name} — ${v.detail}`;
            if (v.id === selected) opt.selected = true;
            select.appendChild(opt);
        });
    };

    // A picker with nothing to offer yet. Both paid services get this until a key is
    // entered (Ken, September 6 2026: "no need to populate the list until the user has
    // provided a key (same for Deepgram)") — for Azure because the catalog genuinely
    // cannot be fetched without one, and for Deepgram so the two behave the same way
    // rather than one looking ready and the other not.
    const showKeyNeeded = (select, service) => {
        if (!select) return;
        select.innerHTML = '';
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = `Add your ${service} key above to see the voices`;
        select.appendChild(opt);
        select.disabled = true;
    };
    const fillAuraSelect = (select, selected, autoLabel) =>
        fillVoiceSelect(select, ttsDeepgram.VOICES, selected, autoLabel);
    // Swap BOTH voice pickers — the user's own and the Practice partner's — to the
    // chosen backend. The partner follows the same service rather than being a
    // third choice: mixing a device voice against a Deepgram one is a combination
    // nobody asked for, and it would double the pickers on screen again.
    const azureVoiceSelect = document.getElementById('azureVoiceSelect');
    const azurePartnerVoiceSelect = document.getElementById('azurePartnerVoiceSelect');
    const reflectTtsProvider = () => {
        const provider = storage.loadTtsProvider();
        const radio = document.querySelector(`input[name="ttsProvider"][value="${provider}"]`);
        if (radio) radio.checked = true;
        const show = (id, on) => {
            const el = document.getElementById(id);
            if (el) el.hidden = !on;
        };
        // Exactly ONE pair of pickers is on screen at a time, driven off the chosen
        // provider rather than off a boolean per service — with three of them, a
        // boolean each is how two end up visible together, which is what made the
        // voice settings read as duplicated before this was collapsed.
        show('builtinVoiceRow', provider === 'builtin');
        // ⚠ THE PARTNER PICKER FOLLOWS THE SERVICE, ALWAYS — one row for the speaking
        // voice and one for the partner, both belonging to the same service (Ken,
        // September 8 2026). The section must never be empty and must never show a
        // device voice under a paid heading; 0.10.10 did the second, which reads as a
        // setting that has not caught up.
        show('builtinPartnerVoiceRow', provider === 'builtin');
        show('auraRow', provider === 'deepgram');
        show('auraPartnerRow', provider === 'deepgram');
        show('azureVoiceRow', provider === 'azure');
        show('azurePartnerRow', provider === 'azure');
        // The catalog services (OpenAI, Google Cloud, ElevenLabs). Driven off the same
        // provider value so exactly one pair is ever on screen, including when a
        // future service is added - this loop needs no edit for that.
        for (const id of Object.keys(TTS_PROVIDERS)) {
            show(id + 'VoiceRow', provider === id);
            show(id + 'PartnerRow', provider === id);
        }
    };
    const AUTO_LABEL = 'Auto (a voice that isn\'t yours)';

    // How to redraw each service's Practice-partner picker. Declared here, ahead of
    // every registration below, because a `const` used before its declaration throws
    // rather than reading undefined — see resetPartnerVoiceFor for what it is for.
    const partnerRedraw = {};

    // Deepgram: its catalog CANNOT be fetched from a browser — measured September 6
    // 2026, its models endpoint is CORS-blocked (its own documentation says so, and
    // the probe carried a known-blocked control, so a clean sweep could not have been
    // mistaken for a probe that detects nothing). So the shipped list is the list; the
    // only thing a key changes here is whether it is shown at all.
    const refreshDeepgramVoices = () => {
        if (!(storage.loadDeepgramKey() || '').trim()) {
            showKeyNeeded(auraVoiceSelect, 'Deepgram');
            showKeyNeeded(auraPartnerVoiceSelect, 'Deepgram');
            return;
        }
        if (auraVoiceSelect) auraVoiceSelect.disabled = false;
        if (auraPartnerVoiceSelect) auraPartnerVoiceSelect.disabled = false;
        fillAuraSelect(auraVoiceSelect, storage.loadAuraVoice() || ttsDeepgram.DEFAULT_VOICE);
        fillAuraSelect(auraPartnerVoiceSelect, storage.loadAuraPartnerVoice(), AUTO_LABEL);
    };
    // Registered unconditionally, because refreshAuraVoices above returns early with no
    // key and would leave the picker naming a voice the setting no longer holds.
    partnerRedraw.deepgram = () =>
        fillAuraSelect(auraPartnerVoiceSelect, storage.loadAuraPartnerVoice(), AUTO_LABEL);
    partnerRedraw.azure = () => fillVoiceSelect(
        azurePartnerVoiceSelect,
        (storage.loadAzureVoiceCatalog() || {}).voices || ttsAzure.VOICES,
        storage.loadAzurePartnerVoice(), AUTO_LABEL);
    partnerRedraw.builtin = () => populatePartnerVoiceSelect();

    /*
     * Azure: fill from whatever we have, then fetch the real catalog if there is a key.
     *
     * ⚠ THE CACHE IS DRAWN FIRST AND THE FETCH ONLY REPLACES IT, rather than the picker
     * sitting empty while the network is asked. Settings is opened to change one thing
     * and closed again; a list that arrives after the user has looked away is a list
     * they never saw.
     *
     * A failed fetch leaves whatever was already showing and says so on the status
     * line, because falling silently back to the sixteen shipped voices is
     * indistinguishable, in a picker, from that being all this account has.
     */
    const refreshAzureVoices = async ({ force = false } = {}) => {
        const key = (storage.loadAzureKey() || '').trim();
        if (!key) {
            showKeyNeeded(azureVoiceSelect, 'Azure Speech');
            showKeyNeeded(azurePartnerVoiceSelect, 'Azure Speech');
            return;
        }
        if (azureVoiceSelect) azureVoiceSelect.disabled = false;
        if (azurePartnerVoiceSelect) azurePartnerVoiceSelect.disabled = false;

        const cached = storage.loadAzureVoiceCatalog();
        const draw = (voices) => {
            // ⚠ A VOICE NOBODY CHOSE IS NOT WORTH A WARNING, but one they DID choose is.
            // Which voices an account can use varies by region, so the shipped default
            // may genuinely be absent. When the user has never picked one, adopt the
            // first voice this account actually has and save it, so the picker and the
            // voice the app speaks with agree; when they HAVE picked one, keep showing
            // it as "not in this account's list" rather than quietly moving them off
            // the voice they chose.
            let own = storage.loadAzureVoice();
            if (!own) {
                const known = voices.some((v) => v.id === ttsAzure.DEFAULT_VOICE);
                own = known ? ttsAzure.DEFAULT_VOICE : (voices[0] && voices[0].id) || ttsAzure.DEFAULT_VOICE;
                if (own !== ttsAzure.DEFAULT_VOICE) {
                    storage.saveAzureVoice(own);
                    tts.setPaidVoice('azure', own);
                }
            }
            fillVoiceSelect(azureVoiceSelect, voices, own);
            fillVoiceSelect(azurePartnerVoiceSelect, voices,
                storage.loadAzurePartnerVoice(), AUTO_LABEL);
        };
        draw(cached ? cached.voices : ttsAzure.VOICES);
        if (cached && !force) return;          // already have the real thing
        if (azureFetchInFlight) { azureRefetchPending = true; return; }

        azureFetchInFlight = true;
        const region = storage.loadAzureRegion();
        try {
            const voices = await ttsAzure.fetchVoices(key, region);
            // An answer for a key or region that has since changed is not saved.
            if ((storage.loadAzureKey() || '').trim() !== key || storage.loadAzureRegion() !== region) return;
            storage.saveAzureVoiceCatalog(voices);
            draw(voices);
            showAzureVoiceStatus('own', 'ok', `${voices.length} English voices available`);
        } catch (err) {
            if ((storage.loadAzureKey() || '').trim() !== key || storage.loadAzureRegion() !== region) return;
            showAzureVoiceStatus('own', 'warn',
                `Showing a few voices only — the full list could not be loaded. ${(err && err.message) || ''}`.trim());
        } finally {
            azureFetchInFlight = false;
            if (azureRefetchPending) { azureRefetchPending = false; refreshAzureVoices({ force: true }); }
        }
    };
    // Typed key or region: fetch once typing stops, not per letter (CR-291).
    const refreshAzureVoicesSoon = () => {
        clearTimeout(azureRefetchTimer);
        azureRefetchTimer = setTimeout(() => refreshAzureVoices({ force: true }), 600);
    };

    refreshDeepgramVoices();
    refreshAzureVoices();
    reflectTtsProvider();
    /*
     * ⚠ CHANGING THE SPEAKING SERVICE PUTS THE PARTNER VOICE BACK TO AUTO, on the
     * service just chosen (Ken, September 8 2026: "Whenever a user selects a service for
     * their speaking voice, the practice partner voice should be set to 'Auto' on the
     * selected service... There is no need to remember the user's previous practice
     * partner voice choices").
     *
     * Auto is the only choice that is meaningful without knowing anything: it means
     * "one from this service that is not the one you speak with", so it is right on
     * arrival at a service the user has never opened. Carrying a remembered choice
     * forward would restore a voice picked against a different own-voice, which can be
     * the very voice they now speak with — the collision the picker warns about, handed
     * to them silently.
     *
     * ⚠ IT CLEARS THE NEW SERVICE, NOT THE OLD ONE. Clearing what is being left behind
     * would leave the arriving service showing whatever it held from months ago, which
     * is the opposite of what was asked for and looks identical in the code.
     */
    /*
     * ⚠ CLEARING THE SETTING IS ONLY HALF OF IT — THE PICKER HAS TO BE REDRAWN, and
     * forgetting that is worse than not clearing at all: the stored voice reads Auto
     * while the picker still names the old one, so the panel and the app disagree and
     * the panel is the half the user believes.
     *
     * Found in the browser, twice, neither time by a test. Switching away from
     * ElevenLabs and back left "Rachel" on screen against a stored Auto; and I then
     * assumed Deepgram and Azure were already covered because they refill inside their
     * own refresh — they are NOT, because that refresh RETURNS EARLY when there is no
     * key, which is exactly the state someone switching between services to try them
     * out is in. So every service registers, and none is assumed.
     */
    const resetPartnerVoiceFor = (service) => {
        if (service === 'builtin') storage.savePartnerVoice('');
        else if (service === 'deepgram') storage.saveAuraPartnerVoice(null);
        else if (service === 'azure') storage.saveAzurePartnerVoice(null);
        else if (TTS_PROVIDERS[service]) storage.saveServicePartnerVoice(service, null);
        if (partnerRedraw[service]) partnerRedraw[service]();
    };

    document.querySelectorAll('input[name="ttsProvider"]').forEach((radio) => {
        radio.onchange = () => {
            if (!radio.checked) return;
            storage.saveTtsProvider(radio.value);
            resetPartnerVoiceFor(radio.value);
            reflectTtsProvider();
            applyTtsProvider();
            // Choosing a paid voice with no key is the commonest way to end up with a
            // setting that looks applied and silently falls back on every utterance,
            // so it says so at the moment of choosing rather than leaving it to be
            // discovered mid-conversation.
            showAuraStatus('own', null, '');
            showAzureVoiceStatus('own', null, '');
            for (const id of Object.keys(TTS_PROVIDERS)) setStatusLine(id + 'VoiceStatus', null, '');
            if (radio.value === 'deepgram' && !(storage.loadDeepgramKey() || '').trim()) {
                showAuraStatus('own', 'warn', 'Add your Deepgram key above, then tap Test.');
            } else if (radio.value === 'azure' && !(storage.loadAzureKey() || '').trim()) {
                showAzureVoiceStatus('own', 'warn', 'Add your Azure Speech key above, then tap Test.');
            } else if (TTS_PROVIDERS[radio.value] && !(storage.loadServiceKey(radio.value) || '').trim()) {
                // The other three paid voices, which used to say nothing (CR-186).
                setStatusLine(radio.value + 'VoiceStatus', 'warn',
                    `Add your ${TTS_PROVIDERS[radio.value].label} key above, then tap Test.`);
            }
        };
    });
    if (azureVoiceSelect) {
        azureVoiceSelect.onchange = () => {
            storage.saveAzureVoice(azureVoiceSelect.value);
            tts.setPaidVoice('azure', azureVoiceSelect.value);
            showAzureVoiceStatus('own', null, '');
            if (releasePartnerIfNowSameAsOwn('azure', azureVoiceSelect.value)) {
                const cached = storage.loadAzureVoiceCatalog();
                fillVoiceSelect(azurePartnerVoiceSelect, cached ? cached.voices : ttsAzure.VOICES,
                    storage.loadAzurePartnerVoice(), AUTO_LABEL);
                showAzureVoiceStatus('partner', null, '');
            }
        };
    }
    /*
     * ---- The catalog speech services: OpenAI, Google Cloud, ElevenLabs -------
     *
     * (Ken, September 8 2026.) Written as ONE loop rather than three copies of the
     * Azure wiring above, because Ken expects more services and the only things that
     * differ are the id and the label. Adding a fourth is a catalog entry, a key block
     * in index.html and its spoken-help lines - no new code here.
     *
     * ⚠ NONE OF THIS HAS BEEN EXERCISED AGAINST A REAL KEY. There is no OpenAI, Google
     * or ElevenLabs key on this machine, so every path below is built from the request
     * shapes in prototypes/speech-providers.html (which Ken HAS run) and is unproven
     * from inside the app. Each service's Test button is the confirmation, exactly as
     * the Deepgram voice was settled by its Test button speaking on the iPad rather
     * than by any amount of reading.
     */
    for (const id of Object.keys(TTS_PROVIDERS)) {
        const provider = TTS_PROVIDERS[id];
        const keyInput = document.getElementById(id + 'KeyInput');
        const voiceSelect = document.getElementById(id + 'VoiceSelect');
        const cap = id.charAt(0).toUpperCase() + id.slice(1);

        const showStatus = (kind, message) => {
            const el = document.getElementById(id + 'KeyStatus');
            if (!el) return;
            el.textContent = message || '';
            el.hidden = !message;
            el.className = 'api-key-status' + (kind ? ' ' + kind : '');
        };
        const showVoiceStatus = (kind, message) => {
            const el = document.getElementById(id + 'VoiceStatus');
            if (!el) return;
            el.textContent = message || '';
            el.hidden = !message;
            el.className = 'api-key-status' + (kind ? ' ' + kind : '');
        };

        const partnerSelect = document.getElementById(id + 'PartnerVoiceSelect');
        const showPartnerStatus = (kind, message) => {
            const el = document.getElementById(id + 'PartnerVoiceStatus');
            if (!el) return;
            el.textContent = message || '';
            el.hidden = !message;
            el.className = 'api-key-status' + (kind ? ' ' + kind : '');
        };

        // Fill from the built-in starter list first so the picker is never empty, then
        // replace it with the account's own catalog once a key can fetch one. Both
        // pickers are drawn from the SAME list — the partner speaks through the same
        // service, so it can only offer the same voices.
        const fillFrom = (voices) => {
            fillVoiceSelect(voiceSelect, voices, storage.loadServiceVoice(id) || provider.defaultVoice);
            fillVoiceSelect(partnerSelect, voices, storage.loadServicePartnerVoice(id), AUTO_LABEL);
            // ⚠ AUTO CAN LAND ON THE USER'S OWN VOICE, and silently. It means "one from
            // this service that is not yours", so where only one voice is known there is
            // no other to take and the rehearsal partner ends up sounding exactly like
            // the user. The picker warns when somebody CHOOSES that; Auto arriving at it
            // unasked deserves the same sentence.
            //
            // Only once there IS a key, because that is when it is both true and
            // actionable — before one, the shipped starter list is a placeholder and
            // nothing on this tab works yet, so the warning would be noise on the
            // ordinary path of someone who has just picked the service.
            const note = (storage.loadServiceKey(id) || '').trim()
                ? partnerVoiceCollisionNote(id, pickRestPartnerVoice(id)) : '';
            showPartnerStatus(note ? 'warn' : null, note);
        };
        fillFrom(storage.loadServiceVoiceCatalog(id) || provider.voices);
        // Redraw both pickers from whatever list is current — used when changing the
        // speaking service puts this service's partner voice back to Auto.
        partnerRedraw[id] = () => fillFrom(storage.loadServiceVoiceCatalog(id) || provider.voices);

        /*
         * Fetch the account's real voice list.
         *
         * ⚠ IT REPORTS WHAT HAPPENED rather than swallowing it, because it is a STEP OF
         * THE KEY TEST and not a side effect of one (Ken, September 8 2026: "We've
         * already decided that once the key has been provided (and tested), the app can
         * retrieve the voice catalog. I'd suggest gathering the catalog be a step in the
         * test process."). It used to swallow every failure on the reasoning that the
         * starter list still works — which is true of the SPEAKING voice and false of
         * the partner's: "Auto" means "one that is not yours", and ElevenLabs ships a
         * single starter voice, so with no catalog Auto has nothing else to choose and
         * the rehearsal partner sounds exactly like the user. A silent failure there
         * produces a wrong voice, not a shorter list.
         *
         * Returns { ok, count, error } so the Test button can say so; still throws
         * nothing, so the paths that call it in passing are unaffected.
         */
        // Only the newest request may fill the list: an answer for a key the user has
        // since changed must not be saved over the new key's (CR-211).
        let voiceSeq = 0;
        let voiceTimer = null;
        const refreshVoices = async () => {
            if (!provider.catalog || !voiceSelect) return { ok: true, count: 0, none: true };
            const key = (storage.loadServiceKey(id) || '').trim();
            if (!key) return { ok: false, count: 0, error: 'no key' };
            const mine = ++voiceSeq;
            try {
                const voices = await ttsRest.fetchVoices(provider, key);
                if (mine !== voiceSeq) return { ok: false, count: 0, error: 'superseded' };
                if (!voices.length) return { ok: false, count: 0, error: 'the list came back empty' };
                // ⚠ CACHED, and not only so the picker fills instantly next launch.
                // "Auto" for the partner has to be answerable OUTSIDE Settings, at the
                // moment the partner speaks, and this is the only list available there.
                storage.saveServiceVoiceCatalog(id, voices);
                fillFrom(voices);
                return { ok: true, count: voices.length };
            } catch (err) {
                return { ok: false, count: 0, error: (err && err.message) || 'the voice list could not be read' };
            }
        };

        if (keyInput) {
            wireKeyField(keyInput, {
                load: () => storage.loadServiceKey(id) || '',
                save: (key) => storage.saveServiceKey(id, key),
                // ⚠ A DIFFERENT ACCOUNT HAS A DIFFERENT VOICE LIST, so the list is
                // refetched on a key change. Keeping the old one would offer voices this
                // key cannot use, which then fails at the Test button - a long way from
                // where the cause is still visible.
                // The old account's list goes at once, and the new one is fetched once
                // typing stops: a key typed by hand used to send a request per character,
                // each refused (CR-211).
                onChange: () => {
                    showStatus(null, '');
                    storage.clearServiceVoiceCatalog(id);
                    clearTimeout(voiceTimer);
                    voiceTimer = setTimeout(refreshVoices, 600);
                    adoptChosenHearingIfKeyed(id);
                },
            });
        }

        const pasteBtn = document.getElementById('paste' + cap + 'KeyBtn');
        if (pasteBtn) {
            pasteBtn.onclick = async () => {
                try {
                    const text = await readClipboardText(showStatus);
                    if (!text) { showStatus('warn', 'There was nothing to paste.'); return; }
                    // The input event this dispatches saves the key and refetches the
                    // voices; doing both again here doubled the request (CR-084).
                    setKeyFieldValue(keyInput, text);
                } catch {
                    showStatus('warn', pasteRefusedMessage('the key box'));
                }
            };
        }

        /*
         * ⚠ THE TWO TEST BUTTONS ASK DIFFERENT QUESTIONS, and they used to ask the same
         * one (Ken, September 8 2026). Both called the speaking test, so the button
         * beside the KEY box spoke a phrase out loud and billed for it, while the same
         * button beside Deepgram's and Azure's key boxes checked the key silently. Five
         * key boxes, one label, two behaviours.
         *
         * Now, and this IS the Deepgram arrangement rather than an imitation of it:
         *   key box  -> "does this service accept this key?"  - silent, free
         *   voice picker -> "does this voice work?"           - speaks, and must
         *
         * The voice Test has to speak, and the reasons are still the ones written down
         * when it was built: a rejected key, a voice the account cannot use, a model
         * name the service does not know and a blocked audio context all fail
         * differently, and hearing it is the only check that covers all four.
         */
        const currentKey = () =>
            (keyFieldValue(keyInput) ?? (storage.loadServiceKey(id) || '')).trim();

        const testKeyBtn = document.getElementById('test' + cap + 'KeyBtn');
        if (testKeyBtn) {
            testKeyBtn.onclick = async () => {
                const key = currentKey();
                if (!key) { showStatus('warn', 'Enter your key first, then tap Test.'); return; }
                testKeyBtn.disabled = true;
                showStatus('checking', 'Checking your key…');
                try {
                    await ttsRest.verifyKey(provider, key);
                    // ⚠ TWO STEPS, BOTH REPORTED: the key is accepted, then the account's
                    // voice list is fetched. A key that has just been accepted is the one
                    // moment we know we may ask, and the answer is what "Auto" for the
                    // practice partner is chosen from - so a Test that stopped at "the
                    // key works" would leave the partner picker holding a placeholder
                    // roster while telling the user everything was fine.
                    showStatus('checking', 'Key accepted — fetching your voices…');
                    const list = await refreshVoices();
                    if (list.none) {
                        showStatus('ok', `✓ Your ${provider.label} key is working`);
                    } else if (list.ok) {
                        showStatus('ok', `✓ Your ${provider.label} key is working — `
                            + `${list.count} voice${list.count === 1 ? '' : 's'} available`);
                    } else {
                        // The key IS good; say so, and do not let the second step's
                        // failure read as a rejected key.
                        showStatus('warn', `✓ Your ${provider.label} key is working, but the `
                            + `voice list could not be loaded (${list.error}). The voices `
                            + 'shown are the standard ones.');
                    }
                } catch (err) {
                    showStatus('warn', `✗ ${(err && err.message) || 'That key could not be checked.'}`);
                } finally {
                    testKeyBtn.disabled = false;
                }
            };
        }

        const testVoiceBtn = document.getElementById('test' + cap + 'VoiceBtn');
        if (testVoiceBtn) {
            testVoiceBtn.onclick = async () => {
                const key = currentKey();
                if (!key) { showVoiceStatus('warn', 'Enter your key first, then tap Test.'); return; }
                testVoiceBtn.disabled = true;
                showVoiceStatus('checking', 'Testing…');
                const voice = (voiceSelect && voiceSelect.value) || provider.defaultVoice;
                const model = storage.loadServiceTtsModel(id) || provider.defaultModel;
                const res = await tts.testRestVoice(id, key, model, voice);
                testVoiceBtn.disabled = false;
                showVoiceStatus(res.ok ? 'ok' : 'warn', res.message);
            };
        }

        const testPartnerBtn = document.getElementById('test' + cap + 'PartnerVoiceBtn');
        if (testPartnerBtn) {
            testPartnerBtn.onclick = async () => {
                const key = currentKey();
                if (!key) { showPartnerStatus('warn', 'Enter your key first, then tap Test.'); return; }
                testPartnerBtn.disabled = true;
                showPartnerStatus('checking', 'Testing…');
                // Resolves Auto exactly as the Practice partner will, so what is heard
                // here is what will be heard there - the point of the button.
                const voice = pickRestPartnerVoice(id, partnerSelect && partnerSelect.value);
                const model = storage.loadServiceTtsModel(id) || provider.defaultModel;
                const res = await tts.testRestVoice(id, key, model, voice);
                testPartnerBtn.disabled = false;
                showPartnerStatus(res.ok ? 'ok' : 'warn', res.message);
            };
        }

        if (voiceSelect) {
            voiceSelect.onchange = () => {
                storage.saveServiceVoice(id, voiceSelect.value);
                tts.setPaidVoice(id, voiceSelect.value);
                showVoiceStatus(null, '');
                // If the partner was explicitly set to the voice the user has just
                // taken for themselves, hand it back to Auto rather than letting the
                // two silently become the same voice.
                if (releasePartnerIfNowSameAsOwn(id, voiceSelect.value)) {
                    fillVoiceSelect(partnerSelect,
                        storage.loadServiceVoiceCatalog(id) || provider.voices, null, AUTO_LABEL);
                    showPartnerStatus(null, '');
                }
            };
        }

        if (partnerSelect) {
            partnerSelect.onchange = () => {
                storage.saveServicePartnerVoice(id, partnerSelect.value);
                const note = partnerVoiceCollisionNote(id, partnerSelect.value);
                showPartnerStatus(note ? 'warn' : null, note);
            };
        }

        // The key reader is per service, so tts.js reads the right one on every
        // utterance rather than whichever was current when the backend was built.
        tts.setProviderCredentials(id, {
            getKey: () => storage.loadServiceKey(id) || '',
            getModel: () => storage.loadServiceTtsModel(id) || provider.defaultModel,
        });
        tts.setPaidVoice(id, storage.loadServiceVoice(id) || provider.defaultVoice);
        refreshVoices();
    }

    if (azurePartnerVoiceSelect) {
        azurePartnerVoiceSelect.onchange = () => {
            storage.saveAzurePartnerVoice(azurePartnerVoiceSelect.value);
            const note = partnerVoiceCollisionNote('azure', azurePartnerVoiceSelect.value);
            showAzureVoiceStatus('partner', note ? 'warn' : null, note);
        };
    }
    if (auraVoiceSelect) {
        auraVoiceSelect.onchange = () => {
            storage.saveAuraVoice(auraVoiceSelect.value);
            tts.setAuraModel(auraVoiceSelect.value);
            showAuraStatus('own', null, '');
            // A partner set to this same voice is released back to Auto and the picker
            // redrawn, so the change is visible where it happened.
            if (releasePartnerIfNowSameAsOwn('deepgram', auraVoiceSelect.value)) {
                fillAuraSelect(auraPartnerVoiceSelect, storage.loadAuraPartnerVoice(), AUTO_LABEL);
                showAuraStatus('partner', null, '');
            }
        };
    }
    if (auraPartnerVoiceSelect) {
        auraPartnerVoiceSelect.onchange = () => {
            storage.saveAuraPartnerVoice(auraPartnerVoiceSelect.value);
            const note = partnerVoiceCollisionNote('deepgram', auraPartnerVoiceSelect.value);
            showAuraStatus('partner', note ? 'warn' : null, note);
        };
    }
    // Test SPEAKS rather than just checking the key: a rejected key, a mistyped
    // voice id and a browser that will not start audio all fail differently, and
    // hearing it is the only check that covers all three. It is also a user gesture,
    // which is what unlocks audio on iOS.
    const wireAuraTest = (btn, which, getModel, phrase) => {
        if (!btn) return;
        btn.onclick = async () => {
            tts.unlockAudio();
            const key = (keyFieldValue(deepgramKeyInput) ?? (storage.loadDeepgramKey() || '')).trim();
            if (!key) { showAuraStatus(which, 'warn', 'Enter your Deepgram key above first.'); return; }
            btn.disabled = true;
            showAuraStatus(which, 'checking', 'Speaking…');
            const res = await tts.testAuraVoice(key, getModel(), phrase);
            btn.disabled = false;
            showAuraStatus(which, res.ok ? 'ok' : 'warn', res.message);
        };
    };
    wireAuraTest(document.getElementById('testAuraVoiceBtn'), 'own',
        () => (auraVoiceSelect && auraVoiceSelect.value) || ttsDeepgram.DEFAULT_VOICE,
        'This is how I will sound during our conversation.');
    wireAuraTest(document.getElementById('testAuraPartnerVoiceBtn'), 'partner',
        () => pickAuraPartnerVoice(auraPartnerVoiceSelect && auraPartnerVoiceSelect.value),
        'Hello — in Practice Mode, this is the voice of the person you are talking to.');

    // The same for Azure. Separate from wireAuraTest because the call takes a region
    // as well as a key, and threading a maybe-region through one shared wrapper would
    // make both harder to read than having two.
    const wireAzureTest = (btn, which, getVoice, phrase) => {
        if (!btn) return;
        btn.onclick = async () => {
            tts.unlockAudio();      // this tap is also what unlocks audio on iOS
            const key = (keyFieldValue(azureKeyInput) ?? (storage.loadAzureKey() || '')).trim();
            if (!key) { showAzureVoiceStatus(which, 'warn', 'Enter your Azure Speech key above first.'); return; }
            btn.disabled = true;
            showAzureVoiceStatus(which, 'checking', 'Speaking…');
            const res = await tts.testAzureVoice(key, storage.loadAzureRegion(), getVoice(), phrase);
            btn.disabled = false;
            showAzureVoiceStatus(which, res.ok ? 'ok' : 'warn', res.message);
        };
    };
    wireAzureTest(document.getElementById('testAzureVoiceBtn'), 'own',
        () => (azureVoiceSelect && azureVoiceSelect.value) || ttsAzure.DEFAULT_VOICE,
        'This is how I will sound during our conversation.');
    wireAzureTest(document.getElementById('testAzurePartnerVoiceBtn'), 'partner',
        () => pickAzurePartnerVoice(azurePartnerVoiceSelect && azurePartnerVoiceSelect.value),
        'Hello — in Practice Mode, this is the voice of the person you are talking to.');

    const showNoveltyInput = document.getElementById('showNoveltyVoicesInput');
    if (showNoveltyInput) {
        showNoveltyInput.checked = storage.loadShowNoveltyVoices();
        showNoveltyInput.onchange = () => {
            storage.saveShowNoveltyVoices(showNoveltyInput.checked);
            // Repopulate both pickers immediately: a setting whose effect you have to
            // reopen Settings to see reads as a setting that did nothing.
            populateVoiceSelect();
            populatePartnerVoiceSelect();
        };
    }

    // Writes the device partner-voice line, keeping its own "setting-hint" styling.
    const showPartnerVoiceNote = (msg) => {
        const el = document.getElementById('partnerVoiceStatus');
        if (!el) return;
        el.textContent = msg || '';
        el.hidden = !msg;
    };

    voiceSelect.onchange = () => {
        // A different own voice changes what Auto picks for the partner, so the note
        // naming Auto's last pick no longer holds (CR-246).
        showPartnerVoiceNote('');
        const voiceURI = voiceSelect.value || null;
        tts.setVoice(voiceURI);
        storage.saveVoiceURI(voiceURI);
        // ⚠ RESOLVED, not raw: "Browser default" stores no URI, so the partner has to
        // be compared against the voice that default actually resolves to.
        if (releasePartnerIfNowSameAsOwn('builtin', resolvedOwnDeviceVoice())) {
            populatePartnerVoiceSelect();
            showPartnerVoiceNote('');
        }
    };
    const partnerVoiceSelect = document.getElementById('partnerVoiceSelect');
    if (partnerVoiceSelect) {
        partnerVoiceSelect.onchange = () => {
            storage.savePartnerVoice(partnerVoiceSelect.value || '');
            // Also clears any stale line from a previous Auto report, which is what the
            // listener this replaced used to do.
            showPartnerVoiceNote(partnerVoiceCollisionNote('builtin', partnerVoiceSelect.value));
        };
    }
    silenceThresholdInput.onchange = () => {
        const threshold = Number(silenceThresholdInput.value);
        stt.setSilenceThreshold(threshold);
        storage.saveSilenceThreshold(threshold);
    };
    autoRelistenInput.onchange = () => {
        storage.saveAutoRelisten(autoRelistenInput.checked);
        // Auto-resume decides whether the chime is per-conversation or per-start.
        chime.setOncePerConversation(autoRelistenInput.checked);
    };
    listenChimeInput.onchange = () => {
        storage.saveListenChime(listenChimeInput.checked);
        chime.setEnabled(listenChimeInput.checked);
    };
    responsesPerCategoryInput.onchange = () => {
        const n = Number(responsesPerCategoryInput.value);
        storage.saveResponsesPerCategory(n);
        ui.setRegenerateLabel((n === 2 ? 2 : 1) * 4); // "New 4" ↔ "New 8"
        ui.setCardsPerCategory(n);
        clearPalette(); // re-render the reserved footprint (4 vs 8 slots)
    };
    cardTextModeInput.onchange = () => {
        storage.saveCardTextMode(cardTextModeInput.value);
        // Purely a re-style of the cards already on screen -- no regeneration, so a
        // user can flip through the four modes mid-conversation and see the real
        // suggestions in each without spending a round trip or losing the palette.
        ui.setCardTextMode(cardTextModeInput.value);
    };
    commandLabelsInput.onchange = () => {
        storage.saveCommandLabels(commandLabelsInput.value);
        // Re-draws the bar behind Settings straight away, so the user can see the
        // change without closing the panel. Geometry is identical in both modes, so
        // nothing re-solves and no keyguard hole moves.
        ui.setCommandLabelMode(commandLabelsInput.value);
        applyListenAvailability();   // keeps a disabled Listen button's explanation
    };
    justListeningHoldInput.onchange = () => storage.saveJustListeningHold(justListeningHoldInput.value);
    choiceChipMaxInput.onchange = () => {
        storage.saveChoiceChipMax(choiceChipMaxInput.value);
        renderExpressPanel();
    };
    colorSchemeInput.onchange = () => {
        storage.saveColorScheme(colorSchemeInput.value);
        // Takes effect at once and with the panel still open, so the user judges it
        // against the app rather than against a memory of it. Nothing re-solves:
        // this is paint only, so no keyguard hole moves.
        applyColorScheme(colorSchemeInput.value);
    };
    document.querySelectorAll('input[name="keyboardMode"]').forEach(radio => {
        radio.onchange = () => {
            const mode = document.querySelector('input[name="keyboardMode"]:checked')?.value || 'physical';
            keyboard.setMode(mode);
            storage.saveKeyboardMode(mode);
            // Reflect the change in the live preview on the Speech & Input tab.
            handleSettingsTab(document.querySelector('#settingsTabs .settings-tab.active')?.dataset.tab);
        };
    });
    // Tapping (or focusing, or changing) a keyboard-layout control previews
    // that dock — and shows the keyboard if it's currently hidden (e.g. after
    // Hide). CLICK, not pointerdown: showing the keyboard resizes the Settings
    // panel (it sits clear of the dock), and moving a <select> out from under a
    // finger that is still down makes WebKit abandon the tap — so on an iPad the
    // native picker never opened at all (Ken, July 30 2026). click still covers
    // the case pointerdown was chosen for in v0.2.19, re-tapping an
    // already-focused control where no focus event fires, but arrives after the
    // picker is up. The selects also re-render so the choice shows live.
    const previewBottom = () => keyboard.previewShow('bottom');
    const previewSide = () => keyboard.previewShow('side');
    bottomLayoutSelect.onclick = bottomLayoutSelect.onfocus = previewBottom;
    bottomLayoutSelect.onchange = () => {
        keyboard.setBottomLayout(bottomLayoutSelect.value);
        storage.saveBottomLayout(bottomLayoutSelect.value);
        renderExpressPanel(); // the panel mirrors the layout
        keyboard.previewShow('bottom');
    };
    sideLayoutSelect.onclick = sideLayoutSelect.onfocus = previewSide;
    sideLayoutSelect.onchange = () => {
        keyboard.setSideLayout(sideLayoutSelect.value);
        storage.saveSideLayout(sideLayoutSelect.value);
        renderExpressPanel();
        keyboard.previewShow('side');
    };
    sideDockPositionToggle.onclick = sideDockPositionToggle.onfocus = previewSide;
    sideDockPositionToggle.onchange = () => {
        const pos = sideDockPositionToggle.checked ? 'right' : 'left';
        keyboard.setSideDockPosition(pos);
        storage.saveSideDockPosition(pos);
        applyConversationDockClasses();
        keyboard.previewShow('side');
    };
    // Keyboard dock (side/bottom): the single choice. Persist, apply, show/hide
    // the dock-specific groups, and preview the chosen dock.
    document.querySelectorAll('input[name="keyboardDock"]').forEach((radio) => {
        radio.onchange = () => {
            const dock = document.querySelector('input[name="keyboardDock"]:checked')?.value || 'bottom';
            storage.saveKeyboardDock(dock);
            keyboard.setKeyboardDock(dock);
            updateKeyboardPositionGroups();
            applyConversationDockClasses(); // move the dock area (+ the options' default)
            reflectOptionsArrangement();
            renderExpressPanel();        // mirror the now-current dock's layout
            if (storage.loadKeyboardMode() === 'onscreen') keyboard.previewShow(dock);
        };
    });
    // Response options arrangement: one row, or two by two with New 4 beside or below.
    // Moves keyguard holes in the response area, like the keyboard position does.
    document.querySelectorAll('input[name="optionsArrangement"]').forEach((radio) => {
        radio.onchange = () => {
            const v = document.querySelector('input[name="optionsArrangement"]:checked')?.value || 'row';
            storage.saveOptionsArrangement(v);
            applyConversationDockClasses();
            applyButtonSizing();
        };
    });
    const suggestedLayoutBtn = document.getElementById('suggestedLayoutBtn');
    if (suggestedLayoutBtn) {
        suggestedLayoutBtn.onclick = async () => {
            const el = document.documentElement;
            const sugg = layoutSuggestions.suggestionFor(el.clientWidth || window.innerWidth,
                el.clientHeight || window.innerHeight);
            // It replaces four settings at once and moves every keyguard hole, so it asks.
            if (!(await confirmDanger({
                title: 'Use the suggested layout?',
                body: `This changes where the keyboard sits, its layout, the response options `
                    + `and how much of the screen each part gets, to the layout suggested for `
                    + `this screen (${sugg.label.toLowerCase()}). A keyguard cut for your current `
                    + `layout will no longer fit.`,
                confirmLabel: 'Use it',
                cancelLabel: 'Keep my layout',
            }))) return;
            storage.applyLayoutSuggestion(sugg, layoutSuggestions.applyToSettings);
            applySuggestedLayoutLive();
        };
    }
    const persistPlaceholders = () => storage.savePlaceholderSettings(
        Number(initialDelayInput.value),
        Number(subsequentDelayInput.value),
        Number(maxPlaceholdersInput.value),
        Number(placeholderEaseOffInput.value)
    );
    initialDelayInput.onchange = persistPlaceholders;
    subsequentDelayInput.onchange = persistPlaceholders;
    maxPlaceholdersInput.onchange = persistPlaceholders;
    placeholderEaseOffInput.onchange = persistPlaceholders;

    // Express Panel: persist + live-re-render the panel on any change.
    document.querySelectorAll('input[name="expressTapMode"]').forEach((radio) => {
        radio.onchange = () => {
            const mode = document.querySelector('input[name="expressTapMode"]:checked')?.value || 'single';
            storage.saveExpressTapMode(mode);
            renderExpressPanel();
        };
    });
    doubleTapMsSelect.onchange = () => {
        storage.saveDoubleTapMs(Number(doubleTapMsSelect.value));
        renderExpressPanel();
    };
    wireSwitchSettings();

    // --- Express Panel bands. The user sets Context and Flex; Always takes the
    // remainder, which is what makes an untouched panel almost exactly the panel that
    // shipped before bands existed. Sizes live in the panel MODEL rather than in
    // settings, because they travel with the phrases they lay out.
    const bandContextInput = document.getElementById('bandContextInput');
    const bandFlexInput = document.getElementById('bandFlexInput');
    const bandShapeSelect = document.getElementById('bandShapeSelect');
    const contextMarkSelect = document.getElementById('contextMarkSelect');
    const commitBands = (patch) => {
        const m = expressPanel.getModel();
        m.sizes = { ...m.sizes, ...patch };
        expressPanel.setModel(m);
        renderExpressPanel();
        reflectBandSizes();
        expressEditor.render();   // the cut lines move when the band sizes do
    };
    bandContextInput.onchange = () => commitBands(rowsMode()
        ? { contextRows: Number(bandContextInput.value) }
        : { context: Number(bandContextInput.value) });
    bandFlexInput.onchange = () => commitBands(rowsMode()
        ? { flexRows: Number(bandFlexInput.value) }
        : { flex: Number(bandFlexInput.value) });
    bandShapeSelect.onchange = () => commitBands({ shape: bandShapeSelect.value });
    contextMarkSelect.onchange = () => {
        storage.saveContextMark(contextMarkSelect.value);
        renderExpressPanel();
    };
    const moreScopeSelect = document.getElementById('moreScopeSelect');
    if (moreScopeSelect) {
        moreScopeSelect.value = storage.loadExpressMoreScope();
        moreScopeSelect.onchange = () => {
            storage.saveExpressMoreScope(moreScopeSelect.value);
            resetExpressPaging();
            renderExpressPanel();
        };
    }

    // Button sizing — apply live as the slider drags (oninput) so the change is
    // visible immediately (incl. the keyboard preview on this tab), persisting as
    // it goes. applyButtonSizing() re-derives --btn-min-dim / --grid-gap and the
    // dock grows/shrinks accordingly.
    buttonGapSlider.oninput = () => {
        storage.saveButtonGapMm(Number(buttonGapSlider.value));
        applyButtonSizing();
    };
    // --- The layout lock -----------------------------------------------------
    // Unlocking makes the borders between the four regions draggable on the
    // conversation screen itself. Default LOCKED, and that is a safeguard rather than
    // a preference: a stray tap on a locked screen does nothing, while a stray drag on
    // an unlocked one moves a boundary the user then has to find their way back from.
    const layoutLockToggle = document.getElementById('layoutUnlockToggle');
    if (layoutLockToggle) {
        layoutLockToggle.checked = storage.loadLayoutUnlocked();
        layoutLockToggle.onchange = () => {
            storage.saveLayoutUnlocked(layoutLockToggle.checked);
            refreshLayoutMode();
        };
    }
    const resetLayoutBtn = document.getElementById('resetLayoutBtn');
    if (resetLayoutBtn) {
        resetLayoutBtn.onclick = async () => {
            // Putting every border back is squarely the "significant work" bar - the
            // user may have spent a while on it - so it confirms, and through the red
            // card rather than a browser dialog nobody reads.
            if (!(await confirmDanger({
                title: 'Put the layout back?',
                body: 'Every border goes back where it started, for both keyboard positions. '
                    + 'Anything you have dragged is lost.',
                confirmLabel: 'Put it back',
                cancelLabel: 'Keep my layout',
            }))) return;
            storage.resetConvLayout();
            applyButtonSizing();
        };
    }

    // Screen edge margin — holds the WHOLE app off the physical screen edges, the
    // dock included, so a keyguard has material to sit on inside a tight case
    // opening. Unlike keyboard separation this DOES move the keyguard holes.
    appMarginSlider.oninput = () => {
        storage.saveAppMarginPos(Number(appMarginSlider.value));
        applyButtonSizing();
    };
    // Keyboard separation — independent of the inter-button gap; shifts the rest
    // of the UI away from the dock without resizing buttons or the dock footprint.
    dockSepSlider.oninput = () => {
        storage.saveDockSepPos(Number(dockSepSlider.value));
        applyButtonSizing();
    };
    // Transcript separation — shortens the transcript to open a gap above the
    // command bar; a keyguard-design concern, so it lives on the Keyguard tab.
    transcriptSepSlider.oninput = () => {
        storage.saveTranscriptSepPos(Number(transcriptSepSlider.value));
        applyButtonSizing();
    };
    // Which tablet this is, so the four spacing settings read in millimetres.
    wireScreenScale();

    // Reset spacing to its default (Ken).
    document.getElementById('resetSizingBtn').onclick = () => {
        storage.resetButtonSizing();
        buttonGapSlider.value = String(buttonGapSliderMm(remPx()));
        // dockSepSlider is intentionally left untouched — keyboard separation is
        // not part of the button/gap sizing the reset restores (Ken).
        applyButtonSizing();
    };

    // Text-size selects — persist + apply live.
    transcriptFontSelect.onchange = () => { storage.saveTranscriptFontScale(transcriptFontSelect.value); applyFontScales(); };
    composerFontSelect.onchange = () => { storage.saveComposerFontScale(composerFontSelect.value); applyFontScales(); };
    expressFontSelect.onchange = () => { storage.saveExpressFontScale(expressFontSelect.value); applyFontScales(); };
    responseFontSelect.onchange = () => { storage.saveResponseFontScale(responseFontSelect.value); applyFontScales(); };
    hintFontSelect.onchange = () => { storage.saveHintFontScale(hintFontSelect.value); applyFontScales(); };
    settingsFontSelect.onchange = () => { storage.saveSettingsFontScale(settingsFontSelect.value); applyFontScales(); };

    document.getElementById('closeSettingsBtn').onclick = () => {
        // Belt-and-suspenders: persist the API key from the field on Close.
        // `oninput` already saves on every keystroke/paste, but some paste paths
        // (e.g. autofill, or an OS paste that doesn't dispatch `input`) can leave
        // the field populated yet unsaved — Ken's bug 1. Saving here guarantees
        // whatever is in the field when the user closes Settings is persisted.
        const key = keyFieldValue(apiKeyInput);   // null = untouched (still redacted)
        if (key !== null && key !== (storage.loadApiKey() || '')) {
            llm.setApiKey(key);
            storage.saveApiKey(key);
        }
        // The keyboard is now kept up when focus moves to in-dialog controls, so
        // take it down explicitly on close (covers both real-typing and preview).
        keyboard.hideKeyboard();
        // Same reason, and the same reparenting: the panel is hosted INSIDE this
        // dialog on the Express tab, so closing without putting it back would take
        // the dock with it and leave an empty band.
        hostExpressPanel(false);
        resetSpokenHelp();
        dialog.close();
        refreshPhraseAudio();
        leaveKeyNoticeIfAnswered();
    };
}

/*
 * Startup failures must be VISIBLE on the device (Ken, July 30 2026).
 *
 * initApp() wires every control in the app, in one pass, and used to be called
 * bare. So a throw anywhere in it left the surviving buttons dead with no clue
 * why — which on an iPad, where there is no console to open, presents as "the
 * Start button doesn't do anything". That exact symptom has now cost two rounds of
 * guessing, so the app says what broke instead of failing mute.
 *
 * Deliberately not a recovery mechanism: whatever threw is still broken. This only
 * ensures the failure names itself, and that a LATER failure can't hide behind an
 * earlier one (the first message wins, so the root cause stays on screen).
 */
function reportStartupFailure(where, err) {
    const msg = (err && (err.stack || err.message)) || String(err);
    try { console.error('[startup]', where, err); } catch { /* no console */ }
    // A failure after Start is not a start-up failure, and the error log and the weekly
    // report group by this label, so it says which it was (CR-206).
    let started = true;
    try {
        const sb = document.getElementById('startBlock');
        started = !sb || sb.classList.contains('hidden');
    } catch { /* no DOM - call it started */ }
    try { storage.logError((started ? 'uncaught:' : 'startup:') + where, msg); } catch { /* logging is best-effort */ }
    // A failure card on a page still hidden for start-up would say nothing (theme-init.js).
    try { if (window.__aacReveal) window.__aacReveal(); } catch { /* best effort */ }
    try {
        const box = document.getElementById('startupError');
        if (!box || !box.hidden) return;   // first failure wins — it is the root cause
        // Only while the pre-start screen is still up. These handlers stay attached
        // for the whole session, and a rejection during a conversation is not a
        // startup failure — it belongs in the error log (above) and the transcript
        // red-wash, not in a card the user can no longer see anyway.
        const startBlock = document.getElementById('startBlock');
        if (!startBlock || startBlock.classList.contains('hidden')) return;
        // Name the build here: this card is shown precisely when Settings — and so
        // the version line in About — cannot be reached.
        document.getElementById('startupErrorDetail').textContent =
            `v${APP_VERSION} · ${BUILD_ID}\n${where} — ${msg}`;
        box.hidden = false;
    } catch { /* the DOM itself is gone; the console line above is all we have */ }
}

window.addEventListener('error', (e) => reportStartupFailure('script', e.error || e.message));
window.addEventListener('unhandledrejection', (e) => reportStartupFailure('promise', e.reason));

// The build used to be stamped under the Start button as well, because a start-up
// failure made Settings unreachable and there was no other way to tell which build
// you had. Removed once the iPad Home Screen app was confirmed to get past Start
// (Ken, July 30 2026) — Settings → About carries it now. The startup-failure card
// below is what covers the case the stamp was insurance against, and it names the
// build in its own detail line.
try {
    initApp();
} catch (err) {
    reportStartupFailure('initApp', err);
}
// The layout is in place now, so the page can appear in its final form rather than
// jumping from the stylesheet's bare layout to this one (see theme-init.js). Shown
// whether or not initApp finished: a half-built screen with the failure card on it
// is better than a blank one.
if (window.__aacReveal) window.__aacReveal();

// The weekly report (Ken, August 7 2026). Deliberately not awaited: it reads every
// saved conversation off disk and then talks to the network, and a diagnostic that
// can slow or break the app it reports on is worse than no diagnostic. maybeSend
// never throws, and the .catch is belt-and-braces so a rejection here can never
// reach the unhandledrejection handler above and be reported to the user as a
// startup failure.
//
// (!) IT HANGS OFF START, NOT OFF PAGE LOAD, AND THAT IS THE WHOLE POINT (Ken,
// August 31 2026). It used to fire on a three-second timer from load. The data
// folder is reconnected inside handleStart and NOWHERE ELSE, so that timer was a
// race the report usually lost: it counted the conversations in a folder that had
// not been reopened yet and reported "no data folder, no conversations" for anyone
// who took more than three seconds to press Start. Measured against the live Sheet,
// that was both speech therapists - one had said 47 things across four days and was
// filed as having said nothing - while Ken, who presses Start at once, got through.
// The two numbers the beta exists to produce were being silently zeroed for exactly
// the testers it exists to learn from.
//
// It also removes the larger half of the noise: a session where nobody pressed
// Start now reports nothing at all, and 17 of those 29 rows were precisely that.
//
// Called after storage is warm rather than awaited inside handleStart, so nothing
// here can delay getting the user into their conversation. Guarded because Start
// can be reached more than once in a session and this is a once-per-launch job.
// Keep the fixed phrases ready in the paid voice (Ken, October 9 2026): after Start and
// when Settings closes, never while Settings is open - so testing voices there fetches
// nothing extra. See phrase-audio.js.
function refreshPhraseAudio() {
    try {
        phraseAudio.refresh(phraseAudio.wantedPhrases({
            placeholderPhrases: placeholderPhrases.allPhrases(),
            controlPhrases: controlPhrases.allPhrases(),
            expressItems: expressPanel.allItems(),
        }));
    } catch { /* a convenience: never in the way */ }
}

let weeklyReportScheduled = false;
function scheduleWeeklyReport() {
    if (weeklyReportScheduled) return;
    weeklyReportScheduled = true;
    setTimeout(() => {
        // Write the tally out first, so the report cannot miss the session that is
        // sending it — the debounce would otherwise still be pending.
        metrics.flush();
        weeklySend.maybeSend({ appVersion: APP_VERSION, build: BUILD_ID }).catch(() => { /* never surfaces */ });
    }, 3000);
}
