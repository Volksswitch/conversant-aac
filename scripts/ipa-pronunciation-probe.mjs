/* IPA pronunciation probe — November 30 2026
 *
 * Asks each paid voice to say a sentence containing one word ("tomato", "cat") while
 * supplying the IPA for a DIFFERENT real word ("potato", "dog"), in whatever way that
 * service documents. The audio is then transcribed by Deepgram's speech-to-text.
 *
 *   transcript says "potato"/"dog"   -> the service used the IPA
 *   transcript says "tomato"/"cat"   -> the service ignored the IPA and read the word
 *   transcript has "phoneme", "word", "pronounce", "alphabet" -> the markup was read aloud
 *
 * Substituting a different REAL word is what makes this objective. A respelling of the
 * same word cannot be checked this way, because a recogniser snaps what it hears back
 * to the real word (see CLAUDE.md, the August 8 2026 Deepgram probe). Here the two
 * outcomes are different words, so the recogniser has nothing to snap to.
 *
 * Usage:  node scripts/ipa-pronunciation-probe.mjs [--keys FILE] [--repeat N] [--out DIR] [--only azure,google,...]
 *
 * Keys come from environment variables (AZURE_SPEECH_KEY, AZURE_SPEECH_REGION,
 * GOOGLE_TTS_KEY, DEEPGRAM_API_KEY, ELEVENLABS_API_KEY) or from a keys file laid out
 * as a label line followed by the key ("Azure Speech" / key / region, "Google Cloud",
 * "Deepgram", "ElevenLabs"). Keys are never printed or written to the output.
 *
 * Cost: a few US cents a run. Every clip is saved so an ear can overrule the numbers.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const arg = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const KEYS_FILE = arg('--keys', 'Other/voices/Speech Providers - keys.txt');
const REPEAT = Number(arg('--repeat', '1'));
const OUT = arg('--out', `Reports/ipa-probe-${new Date().toISOString().slice(0, 10)}`);
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);

// ── keys ─────────────────────────────────────────────────────────────────────
function loadKeys() {
    const k = {
        azure: process.env.AZURE_SPEECH_KEY, azureRegion: process.env.AZURE_SPEECH_REGION,
        google: process.env.GOOGLE_TTS_KEY, deepgram: process.env.DEEPGRAM_API_KEY,
        elevenlabs: process.env.ELEVENLABS_API_KEY,
    };
    let lines = [];
    try { lines = readFileSync(KEYS_FILE, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean); } catch { /* env only */ }
    const after = (label, n = 1) => { const i = lines.findIndex((l) => l.toLowerCase() === label.toLowerCase()); return i >= 0 ? lines[i + n] : undefined; };
    k.azure ||= after('Azure Speech'); k.azureRegion ||= after('Azure Speech', 2) || 'eastus';
    k.google ||= after('Google Cloud'); k.deepgram ||= after('Deepgram'); k.elevenlabs ||= after('ElevenLabs');
    return k;
}
const KEYS = loadKeys();

// ── the two substitutions ────────────────────────────────────────────────────
// Each service gets the IPA in the form its own documentation asks for.
const WORDS = [
    { id: 'potato', written: 'tomato', sentence: (w) => `I would like a ${w}, please.`, expect: 'potato', wrong: 'tomato',
      ipa: { plain: 'pəˈteɪtoʊ', dotted: 'pə.ˈteɪ.toʊ', vowelStress: 'pətˈeɪtoʊ' } },
    { id: 'dog', written: 'cat', sentence: (w) => `We saw a ${w} in the yard.`, expect: 'dog', wrong: 'cat',
      ipa: { plain: 'ˈdɔɡ', dotted: 'ˈdɔɡ', vowelStress: 'dˈɔɡ' } },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BS = String.fromCharCode(92);   // a backslash, built rather than typed

// ── services ─────────────────────────────────────────────────────────────────
async function azure({ voice, body }) {
    const r = await fetch(`https://${KEYS.azureRegion}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST',
        headers: { 'Ocp-Apim-Subscription-Key': KEYS.azure, 'Content-Type': 'application/ssml+xml',
                   'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'conversant-ipa-probe' },
        body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><voice name="${voice}">${body}</voice></speak>`,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
    return { audio: Buffer.from(await r.arrayBuffer()), mime: 'audio/mpeg' };
}

async function google({ voice, input }) {
    const lang = voice.split('-').slice(0, 2).join('-');
    const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
        method: 'POST',
        headers: { 'X-Goog-Api-Key': KEYS.google, 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, voice: { languageCode: lang, name: voice }, audioConfig: { audioEncoding: 'MP3' } }),
    });
    const t = await r.text();
    if (!r.ok) throw new Error(`HTTP ${r.status} ${t.slice(0, 300)}`);
    return { audio: Buffer.from(JSON.parse(t).audioContent, 'base64'), mime: 'audio/mpeg' };
}

async function deepgramRest({ voice, text }) {
    const r = await fetch(`https://api.deepgram.com/v1/speak?model=${voice}`, {
        method: 'POST',
        headers: { Authorization: `Token ${KEYS.deepgram}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 300)}`);
    return { audio: Buffer.from(await r.arrayBuffer()), mime: 'audio/mpeg', warnings: r.headers.get('dg-warnings') || '' };
}

// The app speaks Deepgram over a websocket, so the same text is also sent that way.
function deepgramSocket({ voice, text }) {
    return new Promise((resolve, reject) => {
        const rate = 24000;
        const ws = new WebSocket(`wss://api.deepgram.com/v1/speak?model=${voice}&encoding=linear16&sample_rate=${rate}`, ['token', KEYS.deepgram]);
        ws.binaryType = 'arraybuffer';
        const chunks = []; const notes = [];
        const timer = setTimeout(() => { try { ws.close(); } catch {} reject(new Error('timed out')); }, 20000);
        ws.onopen = () => { ws.send(JSON.stringify({ type: 'Speak', text })); ws.send(JSON.stringify({ type: 'Flush' })); };
        ws.onmessage = (ev) => {
            if (typeof ev.data !== 'string') { chunks.push(Buffer.from(ev.data)); return; }
            const m = JSON.parse(ev.data);
            if (m.type === 'Flushed') { clearTimeout(timer); ws.close(); resolve({ audio: wav(Buffer.concat(chunks), rate), mime: 'audio/wav', warnings: notes.join(' | ') }); }
            else if (m.type === 'Warning' || m.type === 'Error') notes.push(`${m.type}: ${m.description || m.warn_msg || m.err_msg || JSON.stringify(m)}`);
        };
        ws.onerror = (e) => { clearTimeout(timer); reject(new Error('socket error ' + (e.message || ''))); };
        ws.onclose = (e) => { if (e.code !== 1000 && e.code !== 1005) notes.push(`closed ${e.code} ${e.reason}`); };
    });
}

function wav(pcm, rate) {
    const h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
    h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
    h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
    return Buffer.concat([h, pcm]);
}

async function elevenlabs({ voice, model, text }) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}`, {
        method: 'POST',
        headers: { 'xi-api-key': KEYS.elevenlabs, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text, model_id: model }),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 300)}`);
    return { audio: Buffer.from(await r.arrayBuffer()), mime: 'audio/mpeg' };
}

async function transcribe(audio, mime) {
    const r = await fetch('https://api.deepgram.com/v1/listen?model=nova-3&smart_format=false', {
        method: 'POST', headers: { Authorization: `Token ${KEYS.deepgram}`, 'Content-Type': mime }, body: audio,
    });
    if (!r.ok) throw new Error(`listen HTTP ${r.status}`);
    const j = await r.json();
    return j.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';
}

// ── the cases ────────────────────────────────────────────────────────────────
const AZ_VOICE = 'en-US-AvaMultilingualNeural';
const G_NEURAL = 'en-US-Neural2-F';
const G_CHIRP = 'en-US-Chirp3-HD-Achernar';
const DG_VOICE = 'aura-2-thalia-en';
const EL_VOICE = '21m00Tcm4TlvDq8ikWAM';

function cases(w) {
    const s = w.sentence;
    const phon = (ipa) => `<phoneme alphabet="ipa" ph="${ipa}">${w.written}</phoneme>`;
    const dgInline = `${BS}{"word": "${w.written}", "pronounce": "${w.ipa.vowelStress}"${BS}}`;
    const googleCustom = (encoding) => ({ text: s(w.written), customPronunciations: { pronunciations: [
        { phrase: w.written, phoneticEncoding: encoding, pronunciation: w.ipa.plain }] } });
    return [
        { svc: 'azure', name: 'control, plain text', run: () => azure({ voice: AZ_VOICE, body: esc(s(w.written)) }) },
        { svc: 'azure', name: 'SSML phoneme, syllables marked', run: () => azure({ voice: AZ_VOICE, body: s(phon(w.ipa.dotted)) }) },
        { svc: 'azure', name: 'SSML phoneme, no syllable marks', run: () => azure({ voice: AZ_VOICE, body: s(phon(w.ipa.plain)) }) },
        { svc: 'azure', name: 'SSML phoneme, Jenny voice', run: () => azure({ voice: 'en-US-JennyNeural', body: s(phon(w.ipa.dotted)) }) },

        { svc: 'google', name: 'Neural2: control, plain text', run: () => google({ voice: G_NEURAL, input: { text: s(w.written) } }) },
        { svc: 'google', name: 'Neural2: SSML phoneme', run: () => google({ voice: G_NEURAL, input: { ssml: `<speak>${s(phon(w.ipa.plain))}</speak>` } }) },
        { svc: 'google', name: 'Neural2: custom pronunciations field', run: () => google({ voice: G_NEURAL, input: googleCustom('PHONETIC_ENCODING_IPA') }) },
        { svc: 'google', name: 'Chirp 3 HD: SSML phoneme', run: () => google({ voice: G_CHIRP, input: { ssml: `<speak>${s(phon(w.ipa.plain))}</speak>` } }) },
        { svc: 'google', name: 'Chirp 3 HD: custom pronunciations field', run: () => google({ voice: G_CHIRP, input: googleCustom('PHONETIC_ENCODING_IPA') }) },

        { svc: 'deepgram', name: 'control, plain text', run: () => deepgramRest({ voice: DG_VOICE, text: s(w.written) }) },
        { svc: 'deepgram', name: 'inline pronounce, one request', run: () => deepgramRest({ voice: DG_VOICE, text: s(dgInline) }) },
        { svc: 'deepgram', name: 'inline pronounce, streaming (the app\'s route)', run: () => deepgramSocket({ voice: DG_VOICE, text: s(dgInline) }) },

        { svc: 'elevenlabs', name: 'multilingual_v2: control', run: () => elevenlabs({ voice: EL_VOICE, model: 'eleven_multilingual_v2', text: s(w.written) }) },
        { svc: 'elevenlabs', name: 'multilingual_v2: phoneme tag', run: () => elevenlabs({ voice: EL_VOICE, model: 'eleven_multilingual_v2', text: s(phon(w.ipa.plain)) }) },
        { svc: 'elevenlabs', name: 'flash_v2: phoneme tag', run: () => elevenlabs({ voice: EL_VOICE, model: 'eleven_flash_v2', text: s(phon(w.ipa.plain)) }) },
        { svc: 'elevenlabs', name: 'flash_v2_5: phoneme tag', run: () => elevenlabs({ voice: EL_VOICE, model: 'eleven_flash_v2_5', text: s(phon(w.ipa.plain)) }) },
        { svc: 'elevenlabs', name: 'v3: IPA between slashes', run: () => elevenlabs({ voice: EL_VOICE, model: 'eleven_v3', text: s(`/${w.ipa.plain}/`) }) },
        { svc: 'elevenlabs', name: 'v4: IPA between slashes', run: () => elevenlabs({ voice: EL_VOICE, model: 'eleven_v4', text: s(`/${w.ipa.plain}/`) }) },
        { svc: 'elevenlabs', name: 'multilingual_v2: IPA between slashes', run: () => elevenlabs({ voice: EL_VOICE, model: 'eleven_multilingual_v2', text: s(`/${w.ipa.plain}/`) }) },
    ];
}

function verdict(w, transcript) {
    const t = transcript.toLowerCase();
    if (/phoneme|alphabet|pronounce|\bslash\b/.test(t)) return 'MARKUP READ ALOUD';
    const yes = new RegExp(`\\b${w.expect}e?s?\\b`).test(t), no = new RegExp(`\\b${w.wrong}e?s?\\b`).test(t);
    if (yes && !no) return 'IPA USED';
    if (no && !yes) return 'IPA IGNORED';
    return 'UNCLEAR';
}

// ── edge cases (--edges): what a mistake does ────────────────────────────────
// "potato" with the stress mark where the docs say not to put it, and with a symbol
// that is not IPA at all ("$"), which is the kind of slip a person typing IPA makes.
function edgeCases(w) {
    const s = w.sentence;
    const bad = 'pə$teɪtoʊ';
    const phon = (ipa) => `<phoneme alphabet="ipa" ph="${ipa}">${w.written}</phoneme>`;
    const dg = (ipa) => `${BS}{"word": "${w.written}", "pronounce": "${ipa}"${BS}}`;
    return [
        { svc: 'deepgram', name: 'stress mark before a consonant', run: () => deepgramRest({ voice: DG_VOICE, text: s(dg(w.ipa.plain)) }) },
        { svc: 'deepgram', name: 'invalid symbol', run: () => deepgramRest({ voice: DG_VOICE, text: s(dg(bad)) }) },
        { svc: 'deepgram', name: 'invalid symbol, streaming', run: () => deepgramSocket({ voice: DG_VOICE, text: s(dg(bad)) }) },
        { svc: 'azure', name: 'invalid symbol', run: () => azure({ voice: AZ_VOICE, body: s(phon(bad)) }) },
        { svc: 'google', name: 'Neural2: invalid symbol', run: () => google({ voice: G_NEURAL, input: { ssml: `<speak>${s(phon(bad))}</speak>` } }) },
        { svc: 'google', name: 'Chirp 3 HD: invalid symbol', run: () => google({ voice: G_CHIRP, input: { ssml: `<speak>${s(phon(bad))}</speak>` } }) },
        { svc: 'elevenlabs', name: 'flash_v2: invalid symbol', run: () => elevenlabs({ voice: EL_VOICE, model: 'eleven_flash_v2', text: s(phon(bad)) }) },
        { svc: 'elevenlabs', name: 'v4: invalid symbol', run: () => elevenlabs({ voice: EL_VOICE, model: 'eleven_v4', text: s(`/${bad}/`) }) },
    ];
}
const EDGES = args.includes('--edges');

// ── run ──────────────────────────────────────────────────────────────────────
mkdirSync(OUT, { recursive: true });
const results = [];
for (const w of (EDGES ? WORDS.slice(0, 1) : WORDS)) {
    for (const c of (EDGES ? edgeCases(w) : cases(w))) {
        if (ONLY.length && !ONLY.includes(c.svc)) continue;
        for (let n = 1; n <= REPEAT; n++) {
            const row = { svc: c.svc, word: w.id, name: c.name, run: n };
            try {
                const { audio, mime, warnings } = await c.run();
                const file = `${c.svc}-${w.id}-${c.name.replace(/[^a-z0-9]+/gi, '_')}-${n}.${mime === 'audio/wav' ? 'wav' : 'mp3'}`;
                writeFileSync(join(OUT, file), audio);
                row.file = file; row.transcript = await transcribe(audio, mime);
                row.verdict = c.name.includes('control') ? `control: ${verdict(w, row.transcript)}` : verdict(w, row.transcript);
                if (warnings) row.warnings = warnings;
            } catch (e) { row.verdict = 'REFUSED'; row.error = String(e.message || e).replaceAll(KEYS.google || '@@', '<key>'); }
            results.push(row);
            console.log(`${row.svc.padEnd(10)} ${w.id.padEnd(6)} ${c.name.padEnd(46)} ${String(row.verdict).padEnd(22)} ${row.transcript ?? row.error}${row.warnings ? '  [' + row.warnings + ']' : ''}`);
        }
    }
}
writeFileSync(join(OUT, 'results.json'), JSON.stringify(results, null, 2));
console.log(`\nSaved ${results.length} results and the audio to ${OUT}`);
