/*
 * speech-catalog.js — one declarative description of every REST speech provider.
 *
 * WHY A TABLE AND NOT A MODULE EACH (Ken, September 8 2026, asking for OpenAI, Google
 * Cloud and ElevenLabs; OpenAI was removed October 31 2026). Deepgram and Azure each got their own file, which was right
 * when there were two and one of them speaks a WebSocket protocol. Three more would
 * have made five files that differ only in a URL, a header name and where the audio
 * sits in the reply — and Ken expects more still. So the REST providers are DATA here,
 * and `tts-rest.js` and `stt-rest.js` are the one implementation that reads it.
 *
 * ⚠ EVERY REQUEST SHAPE BELOW IS COPIED FROM `prototypes/speech-providers.html`, WHICH
 * KEN HAS RUN WITH REAL KEYS. That matters more than it sounds: this project has
 * measured its own hit rate on provider facts taken from documentation at about half
 * (the July 2026 iPad probe overturned four of eight), and the Azure adapter says in as
 * many words that it is built on "the request shape already measured working from a
 * real browser with a real key in the provider bench". These are the same endpoints,
 * headers and body shapes as that bench.
 *
 * ⚠ BUT NOTHING HERE HAS BEEN RUN FROM INSIDE THE APP, and no test can prove it: there
 * is no Google or ElevenLabs key on this machine. Each provider's Test button
 * in Settings is the confirmation, exactly as the Deepgram Aura path was settled by its
 * Test button speaking on the iPad (July 31 2026) rather than by any amount of reading.
 * Until a Test says otherwise, treat every entry below as plausible and unproven.
 *
 * ⚠ ONE DELIBERATE DEVIATION FROM THE BENCH, and it is the first thing to check if
 * Google fails: the bench passes the Google key as `?key=` in the URL and this sends it
 * as an `X-Goog-Api-Key` header instead. Both are documented by Google. The header is
 * used because a key in a URL ends up in more places than a key in a header — proxy
 * logs, browser history, an error message quoted into a bug report — and this project's
 * standing rule is that credentials do not travel in query strings. If Google's Test
 * fails where the bench succeeds, this line is the difference.
 */

// ---------------------------------------------------------------------------
// Speaking
// ---------------------------------------------------------------------------

/*
 * Each entry says how to turn text into audio bytes:
 *
 *   id          the name used in Settings and storage
 *   label       what a person sees
 *   needsRegion whether the credential is a key plus a region (Azure only, today)
 *   url({key, region, voice})            where to POST
 *   headers({key})                       what to send with it
 *   body({voice, text, model})           the request body, already serialized
 *   audioFrom(response)                  → a Blob of playable audio
 *   voices                               a starter list, replaced by the catalog fetch
 *   catalog({key})                       how to fetch the real voice list, or null
 *   defaultVoice / defaultModel
 *   mimeType                             what the reply contains, for the Blob
 */

const json = (o) => JSON.stringify(o);

export const TTS_PROVIDERS = {
    google: {
        id: 'google',
        label: 'Google Cloud',
        defaultVoice: 'en-US-Neural2-F',
        defaultModel: '',
        mimeType: 'audio/mpeg',
        url: () => 'https://texttospeech.googleapis.com/v1/text:synthesize',
        headers: ({ key }) => ({
            'X-Goog-Api-Key': key,          // see the deviation note at the top
            'Content-Type': 'application/json',
        }),
        // ⚠ languageCode must agree with the voice name or Google refuses the pair, so
        // it is DERIVED from the voice rather than fixed: "en-GB-Neural2-A" needs
        // "en-GB", and hardcoding en-US would make every non-American voice unusable.
        body: ({ voice, text }) => json({
            input: { text },
            voice: { languageCode: languageOfGoogleVoice(voice), name: voice },
            audioConfig: { audioEncoding: 'MP3' },
        }),
        // Google returns base64 inside JSON rather than raw bytes.
        audioFrom: async (response, mimeType) => {
            const j = await response.json();
            if (!j.audioContent) throw new Error('no audio came back');
            return base64ToBlob(j.audioContent, mimeType);
        },
        // Same host and header as the synthesis call above; a listing rather than audio.
        verify: {
            url: () => 'https://texttospeech.googleapis.com/v1/voices',
            headers: ({ key }) => ({ 'X-Goog-Api-Key': key }),
        },
        catalog: {
            url: () => 'https://texttospeech.googleapis.com/v1/voices',
            headers: ({ key }) => ({ 'X-Goog-Api-Key': key }),
            // ⚠ { id, name, detail } — the shape the Settings picker already reads.
            // Anything else renders as "undefined — undefined", which is how this was
            // found: the list was the right LENGTH and every entry was blank.
            read: (j) => (j.voices || []).map((v) => ({
                id: v.name,
                name: v.name,
                detail: [String(v.ssmlGender || '').toLowerCase(),
                         (v.languageCodes || [])[0] || ''].filter(Boolean).join(', '),
            })),
        },
        voices: [
            { id: 'en-US-Neural2-F', name: 'Neural2-F', detail: 'female, en-US' },
            { id: 'en-US-Neural2-D', name: 'Neural2-D', detail: 'male, en-US' },
        ],
    },

    elevenlabs: {
        id: 'elevenlabs',
        label: 'ElevenLabs',
        defaultVoice: 'g7LVvkPWALzPxOQbF6OE',   // Jade; was "Rachel" until December 18 2026
        defaultModel: 'eleven_multilingual_v2',
        mimeType: 'audio/mpeg',
        // The voice id is part of the address here rather than the body.
        url: ({ voice }) => 'https://api.elevenlabs.io/v1/text-to-speech/'
            + encodeURIComponent(voice),
        headers: ({ key }) => ({ 'xi-api-key': key, 'Content-Type': 'application/json' }),
        body: ({ text, model }) => json({ text, model_id: model }),
        // Same host and header as the speech call; a listing rather than audio.
        verify: {
            url: () => 'https://api.elevenlabs.io/v1/voices',
            headers: ({ key }) => ({ 'xi-api-key': key }),
        },
        catalog: {
            url: () => 'https://api.elevenlabs.io/v1/voices',
            headers: ({ key }) => ({ 'xi-api-key': key }),
            // The account's own voices (clones, designed voices, anything added from
            // the library), then the starter list. ⚠ `premade` voices are left out:
            // those are the old built-in voices ElevenLabs switches off on December 31
            // 2026. And the starter list is ALWAYS added, because the replacement
            // ("Infinity") voices are never in this listing - measured December 18
            // 2026 with Ken's key: the listing held 21 premade voices and his clone,
            // and none of the replacements, which nonetheless speak when asked for by
            // id with nothing added to the account. Without the starter list a newer
            // account's picker would be empty.
            read: (j) => withStarters((j.voices || [])
                .filter((v) => v.category !== 'premade' && !ELEVENLABS_RETIRED[v.voice_id])
                .map((v) => ({
                    id: v.voice_id,
                    name: v.name,
                    detail: [(v.labels && v.labels.accent) || '',
                             (v.labels && v.labels.description) || ''].filter(Boolean).join(', '),
                })), ELEVENLABS_VOICES),
        },
        voices: null,   // set below, once ELEVENLABS_VOICES exists
    },
};

/*
 * ElevenLabs' "Infinity" voices (December 18 2026). ElevenLabs switches its old built-in
 * voices off on December 31 2026 and names one of these as the replacement for each
 * (help center, "What are Default voices?"). They are ElevenLabs' own, with a notice
 * period of about eleven years, so unlike a voice another member shares they will not
 * vanish at short notice. Gender, age and accent are from ElevenLabs' voice library.
 * The replacement ElevenLabs names for Callum does not exist (checked December 18 2026).
 */
export const ELEVENLABS_VOICES = [
    { id: 'g7LVvkPWALzPxOQbF6OE', name: 'Jade', detail: 'female, young, American, upbeat and natural' },
    { id: 'l7kNoIfnJKPg7779LI2t', name: 'Eddie', detail: 'male, young, American, natural and helpful' },
    { id: 'QtY3JBOUKEB5xzrRfOKc', name: 'Maisie', detail: 'female, young, American, friendly and casual' },
    { id: '7QN34D2r3hCNwbOYIeK0', name: 'Warren', detail: 'male, young, American, relaxed' },
    { id: 'dvbL7qkNGZY1IqPGZAjM', name: 'Elowen', detail: 'female, middle-aged, American, upbeat' },
    { id: 'AaOhDHYJ1XLZk74lXhdE', name: 'Caleb', detail: 'male, young, American, warm' },
    { id: 'OZ0L6eISlOejga3XjDFt', name: 'Talia', detail: 'female, middle-aged, American, warm and soft' },
    { id: 'ktkP7Nsj67dw2zcplQYt', name: 'Lawrence', detail: 'male, young, American, bright' },
    { id: 'WQP7cQUF5aAS6Axh5yaa', name: 'Elara', detail: 'female, middle-aged, American, crisp' },
    { id: 'gOupLcAkjEnguROwi4oS', name: 'Darian', detail: 'male, middle-aged, American, warm' },
    { id: 'jSuBIjxMKhqIfb0wCK1F', name: 'Baxter', detail: 'male, young, Australian, dry and calm' },
    { id: '10NkTYmU7tSz3Kkl3Lex', name: 'Kaelen', detail: 'male, middle-aged, American' },
    { id: '8dEUmyPMdDdK91vboYih', name: 'Sawyer', detail: 'male, middle-aged, American, low and slow' },
    { id: 'FrS6cKLB1wg4WYgPa9GW', name: 'Wyatt', detail: 'male, middle-aged, American, mature' },
    { id: 'BFd5oBc2DDna33pSi4Gf', name: 'Alicia', detail: 'female, middle-aged, British, polished' },
    { id: '22N9cF8z0o7y23njdyaY', name: 'Florence', detail: 'female, middle-aged, British' },
    { id: '6WwXjDDEMyNmFG95zycZ', name: 'Eldrin', detail: 'male, middle-aged, British, deep' },
    { id: 'fnYMz3F5gMEDGMWcH1ex', name: 'Finley', detail: 'male, older, British' },
];

/*
 * Old built-in voice -> the replacement ElevenLabs names for it. The settings loaders use
 * this, so a voice chosen before December 31 2026 (or brought back by an older backup)
 * speaks in its replacement instead of being refused, which would send every sentence to
 * the device's own voice. ElevenLabs warns the replacements are not exact matches.
 * 21m00Tcm4TlvDq8ikWAM was this app's own starter voice ("Rachel"); it is not on
 * ElevenLabs' list but was swapped at the same time, and maps to the new starter voice.
 */
export const ELEVENLABS_RETIRED = {
    CwhRBWXzGAHq8TQ4Fs17: 'gOupLcAkjEnguROwi4oS',   // Roger -> Darian
    EXAVITQu4vr4xnSDxMaL: 'OZ0L6eISlOejga3XjDFt',   // Sarah -> Talia
    FGY2WhTYpPnrIDTdsKH5: 'WQP7cQUF5aAS6Axh5yaa',   // Laura -> Elara
    IKne3meq5aSn9XLyUdCD: 'jSuBIjxMKhqIfb0wCK1F',   // Charlie -> Baxter
    JBFqnCBsd6RMkjVDRZzb: '6WwXjDDEMyNmFG95zycZ',   // George -> Eldrin
    // Callum: the replacement id ElevenLabs gives (fs2OqxduwXgp9foh2xjK) answered
    // "voice not found" on December 18 2026, so Callum goes to Warren instead.
    N2lVS1w4EtoT3dr4eOWO: '7QN34D2r3hCNwbOYIeK0',   // Callum -> Warren
    SAz9YHcvj6GT2YYXdXww: 'dvbL7qkNGZY1IqPGZAjM',   // River -> Elowen
    SOYHLrjzK2X1ezoPC6cr: '10NkTYmU7tSz3Kkl3Lex',   // Harry -> Kaelen
    TX3LPaxmHKxFdv7VOQHJ: 'ktkP7Nsj67dw2zcplQYt',   // Liam -> Lawrence
    Xb7hH8MSUJpSbSDYk0k2: 'BFd5oBc2DDna33pSi4Gf',   // Alice -> Alicia
    XrExE9yKIg1WjnnlVkGX: 'QtY3JBOUKEB5xzrRfOKc',   // Matilda -> Maisie
    bIHbv24MWmeRgasZH58o: '7QN34D2r3hCNwbOYIeK0',   // Will -> Warren
    cgSgspJ2msm6clMCkdW9: 'g7LVvkPWALzPxOQbF6OE',   // Jessica -> Jade
    cjVigY5qzO86Huf0OWal: 'l7kNoIfnJKPg7779LI2t',   // Eric -> Eddie
    iP95p4xoKVk53GoZ742B: 'AaOhDHYJ1XLZk74lXhdE',   // Chris -> Caleb
    nPczCjzI2devNBz1zQrb: '8dEUmyPMdDdK91vboYih',   // Brian -> Sawyer
    onwK4e9ZLuTAKqWW03F9: 'fnYMz3F5gMEDGMWcH1ex',   // Daniel -> Finley
    pFZP5JQG7iQjIQuC4Bku: '22N9cF8z0o7y23njdyaY',   // Lily -> Florence
    pqHfZKP75CvOlQylNhV4: 'FrS6cKLB1wg4WYgPa9GW',   // Bill -> Wyatt
    '21m00Tcm4TlvDq8ikWAM': 'g7LVvkPWALzPxOQbF6OE', // the old starter voice -> Jade
};

/** A stored ElevenLabs voice, moved to its replacement if ElevenLabs retired it. */
export function currentElevenLabsVoice(id) {
    return (id && ELEVENLABS_RETIRED[id]) || id;
}

/** The account's voices first, then each starter voice not already among them. */
function withStarters(own, starters) {
    const seen = new Set(own.map((v) => v.id));
    return own.concat(starters.filter((v) => !seen.has(v.id)));
}

TTS_PROVIDERS.elevenlabs.voices = ELEVENLABS_VOICES;

// ---------------------------------------------------------------------------
// Hearing
// ---------------------------------------------------------------------------

/*
 * A phrase at a time, never streaming — the same shape stt-azure.js uses and for the
 * same reason: none of these publishes a streaming interface a browser can authenticate
 * against with the user's own key. Each entry turns one WAV clip into text.
 *
 *   form(wavBlob, {model})   → a FormData body, for the multipart services
 *   body(base64, {model})    → a JSON body, for the ones that take audio inline
 *   read(json)               → the transcript
 */
export const STT_PROVIDERS = {
    google: {
        id: 'google',
        label: 'Google Cloud',
        defaultModel: 'latest_long',
        url: () => 'https://speech.googleapis.com/v1/speech:recognize',
        headers: ({ key }) => ({
            'X-Goog-Api-Key': key,
            'Content-Type': 'application/json',
        }),
        // ⚠ GOOGLE PUNCTUATES ONLY WHEN ASKED. The default is off, so without
        // enableAutomaticPunctuation the transcript is one unbroken run of words while
        // every other service returns sentences — which reads as Google being worse and
        // is really us asking it for something different. It also capitalizes after a
        // full stop. (The bench found this; it is not a guess.)
        body: (base64, { model, sampleRate }) => json({
            config: {
                encoding: 'LINEAR16',
                sampleRateHertz: sampleRate,
                languageCode: 'en-US',
                model,
                enableAutomaticPunctuation: true,
            },
            audio: { content: base64 },
        }),
        read: (j) => (j.results || [])
            .map((r) => (r.alternatives && r.alternatives[0] && r.alternatives[0].transcript) || '')
            .join(' ')
            .trim(),
    },

    elevenlabs: {
        id: 'elevenlabs',
        label: 'ElevenLabs',
        // ⚠ WAS `scribe_v1` UNTIL SEPTEMBER 30 2026, AND ELEVENLABS HAS RETIRED IT —
        // their model list calls it deprecated and names scribe_v2 as the replacement.
        // Nobody here has established whether a deprecated model still answers, so the
        // old value was either costing us an obsolete model or failing outright, and a
        // refused transcription looks exactly like a refused key. Batch, not realtime
        // (`scribe_v2_realtime`): the app posts a finished clip, and the realtime model
        // costs $0.39 an hour against $0.22. UNVERIFIED with a real key — see below.
        defaultModel: 'scribe_v2',
        url: () => 'https://api.elevenlabs.io/v1/speech-to-text',
        headers: ({ key }) => ({ 'xi-api-key': key }),
        form: (wav, { model }) => {
            const fd = new FormData();
            fd.append('file', wav, 'clip.wav');
            fd.append('model_id', model);
            // The language is stated because a service left to guess decides per clip: a
            // clip of keyboard clicks once came back in six languages in one turn (Ken,
            // October 6 2026). And no sound labels such
            // as "(laughter)", which would be written down as the other person talking.
            fd.append('language_code', 'en');
            fd.append('tag_audio_events', 'false');
            return fd;
        },
        read: (j) => j.text || '',
        // ⚠ THE ONE ENTRY NOT TAKEN FROM THE BENCH — every other shape here was copied
        // from a page Ken has run with a real key, and ElevenLabs transcription is not
        // on that page. It was written from documentation, which this project measures
        // at about a 50% error rate, so it was flagged as the likeliest of the six to
        // be wrong.
        //
        // MEASURED SINCE, from inside the app on September 8 2026: with a deliberately
        // bogus key it returns 401 rather than a CORS failure or a 404. That proves the
        // endpoint exists, is reachable browser-direct, and understood the request well
        // enough to judge the credential — which is most of what could have been wrong.
        // What it does NOT prove is that a real key returns a transcript in the shape
        // `read` expects. That still needs one run with a real key.
        unverified: true,
    },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** "en-GB-Neural2-A" → "en-GB". Falls back to en-US for an unrecognizable name. */
export function languageOfGoogleVoice(voice) {
    const m = /^([a-z]{2,3}-[A-Z]{2})/.exec(String(voice || ''));
    return m ? m[1] : 'en-US';
}

/*
 * A voice that is not the user's own, for the practice partner and spoken help
 * (CR-093). Prefers one in the SAME language, as the device-voice picker does: Google's
 * list covers dozens of languages and its first entry is rarely English, so "any other
 * voice" read English text in an Afrikaans voice. The language is known only where the
 * id carries it (Google's "en-US-..." form); anywhere else every voice counts as a match.
 * Returns the user's own voice only when there is no other.
 */
export function pickOtherVoice(list, own) {
    const langOf = (id) => {
        const m = /^([a-z]{2,3}-[A-Z]{2})-/.exec(String(id || ''));
        return m ? m[1] : null;
    };
    const mine = langOf(own);
    const others = (list || []).filter((v) => v && v.id !== own);
    const same = others.find((v) => !mine || !langOf(v.id) || langOf(v.id) === mine);
    const pick = same || others[0];
    return pick ? pick.id : own;
}

/** Base64 → Blob, without going through a data: URL (which caps at a few megabytes). */
export function base64ToBlob(b64, mimeType) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mimeType });
}

/*
 * Blob → base64 (no data: prefix), for the services that take audio inline.
 *
 * ⚠ USES arrayBuffer() RATHER THAN FileReader, and not only because FileReader is the
 * older API: FileReader does not exist outside a browser, so a request builder written
 * on it cannot be unit-tested at all. That is how this was found — the transcription
 * test could reach every other provider and died on Google's inline-audio body.
 *
 * Converted in chunks because String.fromCharCode applied to a whole clip at once
 * overflows the call stack; a few seconds of 16 kHz mono is around 100 KB, which is
 * already far past the limit on some engines.
 */
export async function blobToBase64(blob) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = '';
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    }
    // btoa is present in browsers and in Node 16+.
    return btoa(binary);
}

/** Every REST provider id, for the Settings tab and the storage accessors. */
export const TTS_IDS = Object.keys(TTS_PROVIDERS);
export const STT_IDS = Object.keys(STT_PROVIDERS);

/*
 * ⚠ ANYTHING KEY-SHAPED IS REMOVED BEFORE A SERVICE'S OWN WORDS GO ANYWHERE.
 *
 * A failure message travels a long way: the error log, the saved conversation, the
 * problem report the tester sends, and the weekly report. Several services quote the
 * credential back in their refusal. Most redact it themselves and that is THEIR choice,
 * not a guarantee, and the standing rule is that a key never appears in an export path.
 *
 * Matches the shapes the services actually issue — a long unbroken run of key-ish
 * characters, and the known prefixes even when short. Deliberately blunt: losing a word
 * out of an error message costs nothing, and printing a key costs the user their key.
 */
function stripSecrets(text) {
    return String(text)
        .replace(/\b(sk|xi|pk|gsk|sk-ant|sk-proj)[-_][A-Za-z0-9_-]{4,}/g, '<key removed>')
        .replace(/\b[A-Za-z0-9_-]{32,}\b/g, '<key removed>');
}

/**
 * What the service itself said, pulled out of its refusal.
 *
 * ⚠ THE SHAPES DIFFER PER SERVICE AND THERE IS NO STANDARD, so this tries the ones the
 * five services actually use and then gives up gracefully. Giving up returns nothing
 * rather than a guess, because a mangled fragment of JSON in front of a user is worse
 * than the generic sentence it would replace.
 */
export function serviceMessage(body) {
    if (!body) return '';
    let parsed = null;
    try { parsed = JSON.parse(body); } catch { /* not JSON - fall through to the text */ }
    const pick = (v) => (typeof v === 'string' && v.trim() ? v.trim() : '');
    let msg = '';
    if (parsed && typeof parsed === 'object') {
        msg = pick(parsed.message)
            || pick(parsed.error && parsed.error.message)   // OpenAI, Google Cloud
            || pick(parsed.error)                            // some plain-string forms
            || pick(parsed.detail && parsed.detail.message)  // ElevenLabs
            || pick(parsed.detail)
            || pick(parsed.err_msg)                          // Deepgram
            || pick(parsed.Message);                         // Azure
    }
    // Not JSON at all, or JSON in a shape nobody here knows: use the raw text only when
    // it reads like a sentence rather than like markup or a dump.
    if (!msg && typeof body === 'string' && body.trim() && !/^[[{<]/.test(body.trim())) {
        msg = body.trim();
    }
    if (!msg) return '';
    msg = stripSecrets(msg).replace(/\s+/g, ' ').trim();
    // Long enough for a real explanation, short enough not to bury the guidance above it.
    return msg.length > 220 ? msg.slice(0, 217) + '...' : msg;
}

/**
 * A readable reason for a failed call.
 *
 * Kept here rather than in each provider because the status codes mean the same thing
 * everywhere, and because a message a user might read should not vary by vendor.
 *
 * ⚠ `detail` IS THE SERVICE'S OWN EXPLANATION AND IT IS THE HALF THAT SOLVES THINGS.
 * Before September 30 2026 the body was read only to be thrown away, and every refusal
 * came out as our guess about the key. That cost a real diagnosis: Ken's OpenAI voice
 * failed with a 400 on every utterance while his key was demonstrably fine, and the app
 * told him to check the key. The guidance below is still useful, so it stays and the
 * service's own words are appended to it rather than replacing it.
 */
export function describeFailure(status, label, detail = '') {
    const said = serviceMessage(detail);
    const withDetail = (text) => (said ? `${text} ${label} said: ${said}` : text);

    if (status === 401 || status === 403) {
        return withDetail(`${label} did not accept the key. Check it was copied in full.`);
    }
    // ⚠ GOOGLE REPORTS A BAD KEY AS 400, NOT 401 — measured, both in the provider bench
    // (recorded in CLAUDE.md's reachability table) and again from inside the app on
    // September 8 2026. Reading 400 as "malformed request" would send somebody looking
    // for a bug in the app when the real answer is almost always the key, so the message
    // names the likely cause first and the other possibility second.
    if (status === 400) {
        return withDetail(`${label} rejected the request. Usually that means the key is wrong `
             + 'or the account does not have this service switched on.');
    }
    if (status === 404) {
        return withDetail(`${label} did not recognize that request. The voice may no longer exist.`);
    }
    if (status === 429) {
        return withDetail(`${label} is rate limiting, or the account is out of credit.`);
    }
    if (status >= 500) return withDetail(`${label} had a problem at their end. Try again shortly.`);
    return withDetail(`${label} refused the request (error ${status}).`);
}
