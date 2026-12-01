/* Respelling listening test - November 30 2026.
 *
 * Says each example from the Pronunciation Guide (Documents/Conversant AAC Pronunciation
 * Guide.docx) on the four paid voices, once as written and once respelled, and builds a
 * listening page where a person marks whether each respelling sounds right.
 *
 * WHY A PERSON AND NOT A TRANSCRIPTION. Speech-to-text turns a respelled name back into
 * the real word (measured August 8 2026: "rahn-day-voo" came back "Rendezvous"), so it
 * cannot confirm a respelling. Each clip's transcription is shown on the page as a rough
 * hint only.
 *
 * Voices: the one each service starts with in the app (tts-azure.js, speech-catalog.js,
 * tts-deepgram.js). Each example sits in a short sentence, because the app substitutes a
 * respelling inside whatever sentence it is saying.
 *
 *   node scripts/respelling-listening-test.mjs [--keys <file>] [--out <dir>]
 *
 * Keys come from environment variables (AZURE_SPEECH_KEY, AZURE_SPEECH_REGION,
 * GOOGLE_TTS_KEY, DEEPGRAM_API_KEY, ELEVENLABS_API_KEY) or the keys file, as in
 * ipa-pronunciation-probe.mjs. About 3 cents a run.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const arg = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const KEYS_FILE = arg('--keys', 'Other/voices/Speech Providers - keys.txt');
// Local time, not universal time: an evening run in America is already tomorrow in UTC.
const NOW = new Date();
const pad = (n) => String(n).padStart(2, '0');
const LOCAL_DAY = `${NOW.getFullYear()}-${pad(NOW.getMonth() + 1)}-${pad(NOW.getDate())}`;
const LOCAL_TIME = `${LOCAL_DAY} ${pad(NOW.getHours())}:${pad(NOW.getMinutes())}`;
const OUT = arg('--out', `Reports/respelling-listen-${LOCAL_DAY}`);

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

// The examples, exactly as the guide's table gives them.
const EXAMPLES = [
    { written: 'Siobhan',  said: 'Shiv-awn',   sentence: (w) => `This is my friend ${w}.` },
    { written: 'Joaquin',  said: 'Wah-keen',   sentence: (w) => `${w} is coming over later.` },
    { written: 'Nguyen',   said: 'Win',        sentence: (w) => `Doctor ${w} will see you now.` },
    { written: 'Worcester', said: 'Wuss-ter',  sentence: (w) => `We drove to ${w} on Saturday.` },
    { written: 'Hermès',   said: 'Air-mez',    sentence: (w) => `She bought a ${w} scarf.` },
    { written: 'lol',      said: 'L O L',      sentence: (w) => `That was so funny, ${w}.` },
    { written: 'btw',      said: 'by the way', sentence: (w) => `${w}, I will be late.` },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const SERVICES = [
    { id: 'azure', name: 'Azure', voice: 'Ava', run: async (text) => {
        const r = await fetch(`https://${KEYS.azureRegion}.tts.speech.microsoft.com/cognitiveservices/v1`, {
            method: 'POST',
            headers: { 'Ocp-Apim-Subscription-Key': KEYS.azure, 'Content-Type': 'application/ssml+xml',
                       'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'conversant-respelling-test' },
            body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><voice name="en-US-AvaMultilingualNeural">${esc(text)}</voice></speak>`,
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return Buffer.from(await r.arrayBuffer());
    } },
    { id: 'google', name: 'Google Cloud', voice: 'Neural2-F', run: async (text) => {
        const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
            method: 'POST', headers: { 'X-Goog-Api-Key': KEYS.google, 'Content-Type': 'application/json' },
            body: JSON.stringify({ input: { text }, voice: { languageCode: 'en-US', name: 'en-US-Neural2-F' }, audioConfig: { audioEncoding: 'MP3' } }),
        });
        const t = await r.text();
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return Buffer.from(JSON.parse(t).audioContent, 'base64');
    } },
    { id: 'deepgram', name: 'Deepgram', voice: 'Thalia', run: async (text) => {
        const r = await fetch('https://api.deepgram.com/v1/speak?model=aura-2-thalia-en', {
            method: 'POST', headers: { Authorization: `Token ${KEYS.deepgram}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return Buffer.from(await r.arrayBuffer());
    } },
    { id: 'elevenlabs', name: 'ElevenLabs', voice: 'Rachel (Multilingual v2)', run: async (text) => {
        const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM', {
            method: 'POST', headers: { 'xi-api-key': KEYS.elevenlabs, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
            body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }),
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return Buffer.from(await r.arrayBuffer());
    } },
];

async function transcribe(audio) {
    try {
        const r = await fetch('https://api.deepgram.com/v1/listen?model=nova-3&smart_format=false', {
            method: 'POST', headers: { Authorization: `Token ${KEYS.deepgram}`, 'Content-Type': 'audio/mpeg' }, body: audio,
        });
        if (!r.ok) return '';
        const j = await r.json();
        return j.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';
    } catch { return ''; }
}

mkdirSync(OUT, { recursive: true });
const clips = [];
for (const ex of EXAMPLES) {
    for (const svc of SERVICES) {
        const row = { example: ex.written, said: ex.said, svc: svc.id };
        for (const form of ['written', 'said']) {
            const text = ex.sentence(form === 'written' ? ex.written : ex.said);
            try {
                const audio = await svc.run(text);
                const file = `${ex.written.replace(/[^A-Za-z]/g, '')}-${svc.id}-${form}.mp3`;
                writeFileSync(join(OUT, file), audio);
                row[form] = { text, b64: audio.toString('base64'), heard: await transcribe(audio) };
            } catch (e) {
                row[form] = { text, error: String(e.message || e) };
            }
            console.log(`${ex.written} ${svc.id} ${form}: ${row[form].error || row[form].heard}`);
        }
        clips.push(row);
    }
}

const data = { made: LOCAL_TIME, examples: EXAMPLES.map(({ written, said }) => ({ written, said })),
    services: SERVICES.map(({ id, name, voice }) => ({ id, name, voice })), clips };
const page = readFileSync('scripts/respelling-listening-page.html', 'utf8').replace('/*@@DATA@@*/null', JSON.stringify(data));
writeFileSync(join(OUT, 'respelling-listening-test.html'), page);
console.log('Wrote ' + join(OUT, 'respelling-listening-test.html'));
