// Checks that every voice Conversant names still exists at its service.
//
// Why (December 18 2026): ElevenLabs switched its old built-in voices off on December
// 31 2026 and the monthly provider review did not notice, because it checked models and
// prices and never the voices. This asks each service directly, using the key files at
// the project root (all git-ignored), and skips a service whose key file is missing:
//
//   .elevenlabs-key   the key on line 1
//   .azure-key        the key on line 1, the region on line 2
//   .deepgram-key     the key on line 1
//   .google-key       the key on line 1
//
//   node --no-warnings scripts/check-service-voices.mjs
//
// It only reads lists, except for ElevenLabs: its replacement voices are never in the
// account's voice list, so each is asked to say "Hi." (a few characters each). Keys are
// never printed. It reports and changes nothing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const { TTS_PROVIDERS, ELEVENLABS_VOICES } = await load('app/js/speech-catalog.js');
const azure = await load('app/js/tts-azure.js');
const deepgram = await load('app/js/tts-deepgram.js');

// Voices the videos use that the app does not offer (Ken's own clone narrates the demo).
const VIDEO_ELEVENLABS = [{ id: 'UjNdMHnAjJXQL1HGr4ry', name: "Ken's cloned voice (demo video)" }];
// The how-to videos read theirs from voices.json; the ATIA video names four in its script.
const howTo = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/video/voices.json'), 'utf8'));
const VIDEO_AZURE = [
    ...['narrator', 'partner', 'user'].map((r) => ({ id: howTo[r].azure, name: `${howTo[r].name} (how-to videos)` })),
    ...['en-US-BrandonNeural', 'en-US-EchoTurboMultilingualNeural', 'en-AU-KenNeural', 'en-US-CoraNeural']
        .map((id) => ({ id, name: 'ATIA video' })),
];

function keyFile(name) {
    const p = path.join(ROOT, name);
    if (!fs.existsSync(p)) return null;
    const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/).map((s) => s.trim());
    return lines[0] ? lines : null;
}

let problems = 0;
const report = (ok, line) => { if (!ok) problems++; console.log(`${ok ? '  ok ' : '  BAD'}  ${line}`); };

async function elevenlabs() {
    const k = keyFile('.elevenlabs-key');
    if (!k) return console.log('ElevenLabs: skipped, no .elevenlabs-key');
    console.log('ElevenLabs');
    const H = { 'xi-api-key': k[0] };
    const voices = [...ELEVENLABS_VOICES, ...VIDEO_ELEVENLABS];
    for (const v of voices) {
        const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.id}`, {
            method: 'POST', headers: { ...H, 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: 'Hi.', model_id: TTS_PROVIDERS.elevenlabs.defaultModel }),
        });
        await r.arrayBuffer();
        report(r.ok, `${v.name} (${v.id}) ${r.ok ? 'speaks' : 'refused: ' + r.status}`);
    }
    const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: H });
    if (r.ok) {
        const premade = ((await r.json()).voices || []).filter((v) => v.category === 'premade');
        console.log(`  note  the account still lists ${premade.length} old built-in voices`
            + (premade.length ? ' (switched off December 31 2026)' : ''));
    }
}

async function azureVoices() {
    const k = keyFile('.azure-key');
    if (!k) return console.log('Azure: skipped, no .azure-key');
    const region = k[1] || azure.DEFAULT_REGION;
    console.log(`Azure (${region})`);
    const r = await fetch(azure.catalogUrl(region), { headers: { 'Ocp-Apim-Subscription-Key': k[0] } });
    if (!r.ok) return report(false, `voice list refused: ${r.status}`);
    const have = new Set((await r.json()).map((v) => v.ShortName));
    for (const v of [...azure.VOICES, ...VIDEO_AZURE]) report(have.has(v.id), `${v.name} (${v.id})`);
}

async function deepgramVoices() {
    const k = keyFile('.deepgram-key');
    if (!k) return console.log('Deepgram: skipped, no .deepgram-key');
    console.log('Deepgram');
    const r = await fetch('https://api.deepgram.com/v1/models', { headers: { Authorization: `Token ${k[0]}` } });
    if (!r.ok) return report(false, `model list refused: ${r.status}`);
    const listed = JSON.stringify((await r.json()).tts || []);
    for (const v of deepgram.VOICES) report(listed.includes(`"${v.id}"`), `${v.name} (${v.id})`);
}

async function googleVoices() {
    const k = keyFile('.google-key');
    if (!k) return console.log('Google Cloud: skipped, no .google-key');
    console.log('Google Cloud');
    const r = await fetch('https://texttospeech.googleapis.com/v1/voices', { headers: { 'X-Goog-Api-Key': k[0] } });
    if (!r.ok) return report(false, `voice list refused: ${r.status}`);
    const have = new Set(((await r.json()).voices || []).map((v) => v.name));
    for (const v of TTS_PROVIDERS.google.voices) report(have.has(v.id), `${v.name} (${v.id})`);
}

for (const check of [elevenlabs, azureVoices, deepgramVoices, googleVoices]) {
    try { await check(); } catch (err) { report(false, `${check.name}: ${err.message}`); }
}
console.log(problems ? `\n${problems} problem(s).` : '\nEvery voice checked is still there.');
