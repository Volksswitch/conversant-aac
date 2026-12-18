/* Tier 1 — the REST speech provider catalog and the transcription request builder.
 *
 * WHAT THESE CAN AND CANNOT PROVE, stated up front because it is the whole point.
 * They check the SHAPE of every request the app will make — the address, the headers,
 * the body, and how a reply is read — against a fake fetch. They cannot check that a
 * real service accepts it; there is no Google or ElevenLabs key on this machine
 * and no test can conjure one.
 *
 * What HAS been measured, from inside the running app on September 8 2026 with a
 * deliberately bogus key: all six paths (three voices, three transcriptions) reach their
 * service and come back with an authentication refusal rather than a CORS failure or a
 * 404 — so each request was well-formed enough to be judged. The remaining unknown is
 * what a real key returns, which each service's Test button settles.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TTS_PROVIDERS, STT_PROVIDERS, languageOfGoogleVoice, describeFailure,
         ELEVENLABS_VOICES, ELEVENLABS_RETIRED, currentElevenLabsVoice }
    from '../app/js/speech-catalog.js';
import { transcribeClip } from '../app/js/stt-rest.js';
import { verifyKey } from '../app/js/tts-rest.js';

const KEY = 'test-key';

test('every voice provider builds a complete request', () => {
    for (const [id, p] of Object.entries(TTS_PROVIDERS)) {
        const url = p.url({ key: KEY, voice: p.defaultVoice });
        assert.match(url, /^https:\/\//, `${id}: must be https`);
        // ⚠ A CREDENTIAL MUST NEVER TRAVEL IN THE ADDRESS. The provider bench passes the
        // Google key as ?key=, and the app deliberately does not: a key in a URL reaches
        // proxy logs, browser history and any error text quoted into a bug report.
        assert.ok(!url.includes(KEY), `${id}: the key must not be in the URL`);

        const headers = p.headers({ key: KEY });
        assert.ok(Object.values(headers).some((v) => String(v).includes(KEY)),
            `${id}: the key must be sent in a header`);

        const body = p.body({ voice: p.defaultVoice, text: 'Hello.', model: p.defaultModel });
        assert.equal(typeof body, 'string', `${id}: body is already serialized`);
        assert.ok(body.includes('Hello.'), `${id}: the text must reach the body`);
    }
});

test('the voice id reaches the request, wherever that provider puts it', () => {
    // ElevenLabs addresses a voice in the URL; the others name it in the body. Getting
    // this wrong would silently speak in the default voice whatever the user picked.
    const el = TTS_PROVIDERS.elevenlabs;
    assert.match(el.url({ key: KEY, voice: 'VOICE-ID' }), /VOICE-ID/);

    const go = TTS_PROVIDERS.google;
    assert.match(go.body({ voice: 'en-GB-Neural2-A', text: 'x' }), /"name":"en-GB-Neural2-A"/);
});

test('Google language code is derived from the voice, never assumed', () => {
    // ⚠ Google refuses a voice whose languageCode disagrees with its name, so a fixed
    // "en-US" would make every non-American voice unusable while looking like a bad key.
    assert.equal(languageOfGoogleVoice('en-GB-Neural2-A'), 'en-GB');
    assert.equal(languageOfGoogleVoice('de-DE-Neural2-B'), 'de-DE');
    assert.equal(languageOfGoogleVoice('nonsense'), 'en-US', 'falls back rather than throwing');
    assert.match(TTS_PROVIDERS.google.body({ voice: 'de-DE-Neural2-B', text: 'x' }),
        /"languageCode":"de-DE"/);
});

test('every voice list uses the shape the Settings picker reads', () => {
    // The picker renders `${name} — ${detail}`. A {id,label} entry renders as
    // "undefined — undefined", which is exactly how this was found in the browser: the
    // list had the right LENGTH and every row was blank.
    for (const [id, p] of Object.entries(TTS_PROVIDERS)) {
        assert.ok(p.voices.length, `${id}: needs a starter list`);
        for (const v of p.voices) {
            assert.ok(v.id, `${id}: a voice needs an id`);
            assert.equal(typeof v.name, 'string', `${id}: a voice needs a name`);
            assert.equal(typeof v.detail, 'string', `${id}: a voice needs a detail`);
        }
        assert.ok(p.voices.some((v) => v.id === p.defaultVoice),
            `${id}: the default voice must be in the starter list`);
    }
});

test('every voice provider can check a key without speaking', async () => {
    // ⚠ THE KEY TEST MUST NOT SPEAK (Ken, September 8 2026). All three used to call the
    // speaking test, so the button beside the key box said a phrase aloud and billed for
    // it, while the same button beside Deepgram and Azure checked the key silently.
    for (const [id, p] of Object.entries(TTS_PROVIDERS)) {
        assert.ok(p.verify, `${id}: needs a way to check a key`);

        const url = p.verify.url({ key: KEY });
        assert.match(url, /^https:\/\//, `${id}: must be https`);
        assert.ok(!url.includes(KEY), `${id}: the key must not be in the URL`);

        // Same host as the speech call, so the credential being checked is the one the
        // app actually presents. A check against some other host can pass while the
        // request the app makes is refused - which is what made Deepgram's Test
        // misleading on the iPad in August 2026.
        assert.equal(new URL(url).host, new URL(p.url({ key: KEY, voice: p.defaultVoice })).host,
            `${id}: the check must use the same host as the speech call`);

        // ...and the same auth header, for the same reason.
        const speak = p.headers({ key: KEY });
        const check = p.verify.headers({ key: KEY });
        const authName = Object.keys(speak).find((h) => String(speak[h]).includes(KEY));
        assert.ok(check[authName] === speak[authName],
            `${id}: the check must send the key the same way the speech call does`);
    }
});

test('a refused key is reported as refused, and a dead network is not', async () => {
    const p = TTS_PROVIDERS.elevenlabs;
    const realFetch = globalThis.fetch;
    try {
        globalThis.fetch = async () => ({ ok: false, status: 401 });
        await assert.rejects(() => verifyKey(p, KEY), /did not accept the key/);

        // ⚠ A DROPPED CONNECTION MUST NEVER READ AS A BAD KEY. Telling somebody their
        // key is wrong when the wifi is down costs them an hour making a new one.
        globalThis.fetch = async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }); };
        await assert.rejects(() => verifyKey(p, KEY, 5), /took too long|connection dropped/);
    } finally {
        globalThis.fetch = realFetch;
    }
});

test('a fetched catalog is mapped into that same shape', () => {
    const go = TTS_PROVIDERS.google.catalog.read({
        voices: [{ name: 'en-US-Neural2-F', ssmlGender: 'FEMALE', languageCodes: ['en-US'] }],
    });
    assert.deepEqual(go, [{ id: 'en-US-Neural2-F', name: 'en-US-Neural2-F', detail: 'female, en-US' }]);

    const el = TTS_PROVIDERS.elevenlabs.catalog.read({
        voices: [{ voice_id: 'abc', name: 'Rachel', category: 'cloned', labels: { accent: 'american' } }],
    });
    assert.deepEqual(el[0], { id: 'abc', name: 'Rachel', detail: 'american' });
});

// ElevenLabs switched its old built-in voices off on December 31 2026. Measured December
// 18 2026: the account listing carries those ("premade") and never the replacements.
test('the ElevenLabs list drops retired voices and always offers the replacements', () => {
    const el = TTS_PROVIDERS.elevenlabs.catalog.read({
        voices: [
            { voice_id: 'cjVigY5qzO86Huf0OWal', name: 'Eric', category: 'premade' },
            { voice_id: 'mine', name: 'My clone', category: 'cloned' },
        ],
    });
    const ids = el.map((v) => v.id);
    assert.equal(ids[0], 'mine', "the account's own voices come first");
    assert.ok(!ids.includes('cjVigY5qzO86Huf0OWal'), 'a retired voice is not offered');
    for (const v of ELEVENLABS_VOICES) assert.ok(ids.includes(v.id), `${v.name} is offered`);
    assert.equal(new Set(ids).size, ids.length, 'no voice twice');

    const empty = TTS_PROVIDERS.elevenlabs.catalog.read({ voices: [] });
    assert.equal(empty.length, ELEVENLABS_VOICES.length, 'an account with no voices still has a list');
});

test('every retired ElevenLabs voice maps to a voice the app offers', () => {
    const offered = new Set(ELEVENLABS_VOICES.map((v) => v.id));
    for (const [old, now] of Object.entries(ELEVENLABS_RETIRED)) {
        assert.equal(currentElevenLabsVoice(old), now);
        assert.ok(offered.has(now), `${old} -> ${now} is in the list`);
    }
    assert.ok(!ELEVENLABS_RETIRED[TTS_PROVIDERS.elevenlabs.defaultVoice], 'the default is not retired');
    assert.ok(offered.has(TTS_PROVIDERS.elevenlabs.defaultVoice));
    assert.equal(currentElevenLabsVoice('mine'), 'mine', 'any other voice is left alone');
    assert.equal(currentElevenLabsVoice(null), null);
});

test('transcription builds the right body for each service, and reads the reply', async () => {
    const wav = new Blob([new Uint8Array(64)], { type: 'audio/wav' });
    const seen = {};
    const fakeFetch = (url, opts) => {
        seen.url = url;
        seen.headers = opts.headers;
        seen.body = opts.body;
        return Promise.resolve({
            ok: true,
            json: async () => ({ text: 'hello there',
                                 results: [{ alternatives: [{ transcript: 'hello there' }] }] }),
        });
    };

    for (const [id, p] of Object.entries(STT_PROVIDERS)) {
        const text = await transcribeClip(p, KEY, wav, { fetchImpl: fakeFetch });
        assert.equal(text, 'hello there', `${id}: the transcript is read back`);
        assert.ok(!String(seen.url).includes(KEY), `${id}: the key must not be in the URL`);
        assert.ok(Object.values(seen.headers).some((v) => String(v).includes(KEY)),
            `${id}: the key must be sent in a header`);
        // Multipart for the file services, JSON for the ones taking audio inline.
        if (p.form) {
            assert.ok(seen.body instanceof FormData, `${id}: sends a multipart body`);
            // ⚠ NO Content-Type: the browser must set it so the multipart boundary is
            // included. Setting it by hand omits the boundary and the request is refused.
            assert.ok(!Object.keys(seen.headers).some((h) => /content-type/i.test(h)),
                `${id}: must not set Content-Type on a FormData body`);
        } else {
            assert.equal(typeof seen.body, 'string', `${id}: sends a JSON body`);
        }
    }
});

test('Google is asked for punctuation, which it does not add by default', () => {
    // Without this the transcript is one unbroken run of words while every other service
    // returns sentences — which reads as Google being worse and is really us asking it
    // for something different. Found in the provider bench.
    const body = STT_PROVIDERS.google.body('BASE64', { model: 'latest_long', sampleRate: 16000 });
    assert.match(body, /"enableAutomaticPunctuation":true/);
    assert.match(body, /"sampleRateHertz":16000/);
});

test('a failure explains itself, and 400 is not read as our bug', () => {
    assert.match(describeFailure(401, 'Azure'), /did not accept the key/);
    // ⚠ GOOGLE REPORTS A BAD KEY AS 400, measured both in the bench and from inside the
    // app. Reading it as "malformed request" sends somebody hunting a bug in the app
    // when the answer is almost always the key.
    assert.match(describeFailure(400, 'Google Cloud'), /key is wrong/);
    assert.match(describeFailure(429, 'ElevenLabs'), /rate limiting|out of credit/);
    assert.match(describeFailure(503, 'Azure'), /at their end/);
});

/*
 * ⚠ THE SERVICE'S OWN WORDS ARE THE HALF THAT SOLVES ANYTHING.
 *
 * Before September 30 2026 the refusal body was read only to be thrown away, so every
 * failure came out as our guess about the key. Ken's OpenAI voice was refused on every
 * utterance with a demonstrably good key, and the app told him to check the key. The
 * guidance is still useful, so the service's explanation is appended rather than
 * replacing it.
 */
test('a refusal carries what the service itself said', () => {
    const body = JSON.stringify({ error: { message: "Invalid value: 'nova'. Supported values are: 'alloy'." } });
    const msg = describeFailure(400, 'ElevenLabs', body);
    assert.match(msg, /key is wrong/, 'the guidance stays');
    assert.match(msg, /ElevenLabs said:/, 'and names who is speaking');
    assert.match(msg, /Invalid value: 'nova'/, 'and quotes the real reason');
});

test('the shapes the five services actually use are all read', () => {
    const cases = [
        [JSON.stringify({ error: { message: 'the error.message shape' } }), /the error\.message shape/],
        [JSON.stringify({ detail: { message: 'elevenlabs nested shape' } }), /elevenlabs nested shape/],
        [JSON.stringify({ detail: 'elevenlabs flat shape' }), /elevenlabs flat shape/],
        [JSON.stringify({ err_msg: 'deepgram shape' }), /deepgram shape/],
        [JSON.stringify({ message: 'a plain message field' }), /a plain message field/],
        ['a bare sentence with no JSON at all', /a bare sentence with no JSON at all/],
    ];
    for (const [body, expected] of cases) {
        assert.match(describeFailure(400, 'Service', body), expected, body);
    }
});

/*
 * ⚠ A KEY MUST NEVER RIDE OUT IN AN ERROR MESSAGE.
 *
 * These messages reach the error log, the saved conversation, the problem report the
 * tester sends, and the weekly report. Several services quote the credential back in
 * their refusal; most redact it themselves, and that is their choice rather than a
 * guarantee. Losing a word from an error message costs nothing. Printing a key costs
 * the user their key.
 */
test('anything key-shaped is removed before the message travels', () => {
    const secrets = [
        'Incorrect API key provided: sk-ant-api03-REALKEYMATERIALHERE1234567890',
        'bad credential xi-9f8e7d6c5b4a39281706152433221100aabbccdd',
        'rejected: gsk_AbCdEfGhIjKlMnOpQrStUvWxYz0123456789',
        'token AbCdEfGhIjKlMnOpQrStUvWxYz0123456789abcdefghij was not accepted',
    ];
    for (const s of secrets) {
        const msg = describeFailure(401, 'Service', JSON.stringify({ message: s }));
        assert.match(msg, /<key removed>/, `should redact: ${s}`);
        for (const token of s.split(/\s+/)) {
            if (token.length >= 24) {
                assert.ok(!msg.includes(token), `leaked a secret-shaped token: ${token}`);
            }
        }
    }
});

test('an unreadable body leaves the generic reason intact', () => {
    // A body that is absent, empty, or markup rather than a sentence must never produce
    // a mangled fragment in front of the user - the generic sentence is better.
    for (const body of ['', null, undefined, '<html><body>502</body></html>', '{"nothing":"useful"}']) {
        const msg = describeFailure(400, 'ElevenLabs', body);
        assert.match(msg, /key is wrong/);
        assert.ok(!msg.includes('ElevenLabs said:'), `should not quote: ${body}`);
    }
});

test('a very long explanation is cut rather than burying the guidance', () => {
    // Real words with spaces, not one long run of characters - a 2000-character token
    // is key-shaped and is correctly eaten by the redaction above before it gets here.
    const long = 'the supplied value is not permitted for this account '.repeat(40);
    const msg = describeFailure(400, 'ElevenLabs', JSON.stringify({ message: long }));
    assert.ok(msg.length < 500, `message ran to ${msg.length} characters`);
    assert.match(msg, /\.\.\.$/);
});
