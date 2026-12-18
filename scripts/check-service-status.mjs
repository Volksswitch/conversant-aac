// Checks that every paid service still works the way Conversant uses it: the key is
// accepted, it speaks, it hears, and what the account shows about its plan or balance.
//
// Why (December 18 2026): the monthly provider review read the services' web pages and
// prices, but nothing asked the services themselves. This uses the app's own request
// builders, so a request the app makes is the request that is checked.
//
// Key files at the project root (all git-ignored); a missing one skips that service:
//   .azure-key        the key on line 1, the region on line 2
//   .google-key       the key on line 1
//   .deepgram-key     the key on line 1
//   .elevenlabs-key   the key on line 1
//   .anthropic-key    the key on line 1 (checked only: is it accepted)
//
//   node --no-warnings scripts/check-service-status.mjs
//
// How hearing is checked: one service speaks a test sentence as a 16 kHz recording
// (Azure, or Google if there is no Azure key), and every service transcribes that same
// recording. A transcript that does not match the sentence word for word is reported.
//
// Cost: one short sentence spoken by each service and about four seconds heard by each,
// a fraction of a cent in all. Keys are never printed. It reports and changes nothing.
// Deepgram's speaking and hearing are checked with its plain requests, which use the
// same voices and model as the streaming connection the app uses.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const { TTS_PROVIDERS, STT_PROVIDERS } = await load('app/js/speech-catalog.js');
const azTts = await load('app/js/tts-azure.js');
const azStt = await load('app/js/stt-azure.js');
const dgTts = await load('app/js/tts-deepgram.js');

const PHRASE = 'Checking that every speech service still works today.';
const words = (s) => String(s || '').toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean).join(' ');

function keyFile(name) {
    const p = path.join(ROOT, name);
    if (!fs.existsSync(p)) return null;
    const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/).map((s) => s.trim());
    return lines[0] ? lines : null;
}
const keys = {
    azure: keyFile('.azure-key'), google: keyFile('.google-key'), deepgram: keyFile('.deepgram-key'),
    elevenlabs: keyFile('.elevenlabs-key'), anthropic: keyFile('.anthropic-key'),
};

let problems = 0;
const line = (svc, what, ok, detail) => {
    if (ok === false) problems++;
    const mark = ok === true ? 'ok ' : ok === false ? 'BAD' : '   ';
    console.log(`${mark}  ${svc.padEnd(12)} ${what.padEnd(8)} ${detail}`);
};
const snip = async (r) => (await r.text()).replace(/\s+/g, ' ').slice(0, 200);
const heard = (svc, model, text) => {
    const match = words(text) === words(PHRASE);
    line(svc, 'hear', match, `"${text}"${model ? ` (${model})` : ''}${match ? '' : ' - does not match the test sentence'}`);
};
const guard = async (svc, what, fn) => {
    try { await fn(); } catch (err) { line(svc, what, false, err.message); }
};

// ---- Speaking. Azure and Google also make the test recording for the hearing checks.
let wav = null;

if (keys.azure) await guard('Azure', 'speak', async () => {
    const [key, region] = keys.azure;
    const r = await fetch(azTts.synthesisUrl(region), { method: 'POST', headers: {
        'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'riff-16khz-16bit-mono-pcm' }, body: azTts.ssmlFor(azTts.DEFAULT_VOICE, PHRASE) });
    if (!r.ok) return line('Azure', 'speak', false, `${r.status} ${await snip(r)}`);
    wav = Buffer.from(await r.arrayBuffer());
    line('Azure', 'speak', true, `${azTts.DEFAULT_VOICE}, region ${region || azTts.DEFAULT_REGION}`);
});
else line('Azure', 'skipped', null, 'no .azure-key');

if (keys.google) await guard('Google', 'speak', async () => {
    const key = keys.google[0];
    const p = TTS_PROVIDERS.google;
    const r = await fetch(p.url({ key }), { method: 'POST', headers: p.headers({ key }), body: p.body({ voice: p.defaultVoice, text: PHRASE }) });
    if (!r.ok) return line('Google', 'speak', false, `${r.status} ${await snip(r)}`);
    const j = await r.json();
    line('Google', 'speak', !!j.audioContent, j.audioContent ? p.defaultVoice : 'no audio came back');
    if (!wav) {
        // No Azure key: ask Google for the test recording instead, in the same format.
        const r2 = await fetch(p.url({ key }), { method: 'POST', headers: p.headers({ key }), body: JSON.stringify({
            input: { text: PHRASE }, voice: { languageCode: 'en-US', name: p.defaultVoice },
            audioConfig: { audioEncoding: 'LINEAR16', sampleRateHertz: 16000 } }) });
        if (r2.ok) wav = Buffer.from((await r2.json()).audioContent, 'base64');
    }
});
else line('Google', 'skipped', null, 'no .google-key');

if (keys.elevenlabs) await guard('ElevenLabs', 'speak', async () => {
    const key = keys.elevenlabs[0];
    const p = TTS_PROVIDERS.elevenlabs;
    const r = await fetch(p.url({ key, voice: p.defaultVoice }), { method: 'POST', headers: p.headers({ key }), body: p.body({ text: PHRASE, model: p.defaultModel }) });
    if (!r.ok) return line('ElevenLabs', 'speak', false, `${r.status} ${await snip(r)}`);
    await r.arrayBuffer();
    const name = (p.voices.find((v) => v.id === p.defaultVoice) || {}).name || p.defaultVoice;
    line('ElevenLabs', 'speak', true, `${name}, ${p.defaultModel}`);
});
else line('ElevenLabs', 'skipped', null, 'no .elevenlabs-key');

if (keys.deepgram) await guard('Deepgram', 'speak', async () => {
    const r = await fetch(`https://api.deepgram.com/v1/speak?model=${dgTts.DEFAULT_VOICE}&encoding=linear16&sample_rate=24000&mip_opt_out=true`, {
        method: 'POST', headers: { Authorization: `Token ${keys.deepgram[0]}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: PHRASE }) });
    if (!r.ok) return line('Deepgram', 'speak', false, `${r.status} ${await snip(r)}`);
    await r.arrayBuffer();
    line('Deepgram', 'speak', true, dgTts.DEFAULT_VOICE);
});
else line('Deepgram', 'skipped', null, 'no .deepgram-key');

// ---- Hearing: every service transcribes the same recording.
if (!wav) {
    console.log('     (hearing not checked: needs an Azure or Google key to make the test recording)');
} else {
    // A WAV file's sound starts after its 44-byte header.
    const pcm = wav.subarray(44);
    if (keys.azure) await guard('Azure', 'hear', async () => {
        const [key, region] = keys.azure;
        const r = await fetch(azStt.recognitionUrl(region), { method: 'POST', headers: {
            'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'audio/wav; codecs=audio/pcm; samplerate=16000' }, body: wav });
        if (!r.ok) return line('Azure', 'hear', false, `${r.status} ${await snip(r)}`);
        const got = azStt.readRecognition(await r.json());
        if (got.error) return line('Azure', 'hear', false, got.error);
        heard('Azure', '', got.text);
    });
    if (keys.google) await guard('Google', 'hear', async () => {
        const key = keys.google[0];
        const p = STT_PROVIDERS.google;
        const r = await fetch(p.url(), { method: 'POST', headers: p.headers({ key }), body: p.body(pcm.toString('base64'), { model: p.defaultModel, sampleRate: 16000 }) });
        if (!r.ok) return line('Google', 'hear', false, `${r.status} ${await snip(r)}`);
        heard('Google', p.defaultModel, p.read(await r.json()));
    });
    if (keys.elevenlabs) await guard('ElevenLabs', 'hear', async () => {
        const key = keys.elevenlabs[0];
        const p = STT_PROVIDERS.elevenlabs;
        const r = await fetch(p.url(), { method: 'POST', headers: p.headers({ key }), body: p.form(new Blob([wav], { type: 'audio/wav' }), { model: p.defaultModel }) });
        if (!r.ok) return line('ElevenLabs', 'hear', false, `${r.status} ${await snip(r)}`);
        heard('ElevenLabs', p.defaultModel, p.read(await r.json()));
    });
    if (keys.deepgram) await guard('Deepgram', 'hear', async () => {
        const r = await fetch('https://api.deepgram.com/v1/listen?model=nova-3&language=en&punctuate=true&smart_format=true&mip_opt_out=true', {
            method: 'POST', headers: { Authorization: `Token ${keys.deepgram[0]}`, 'Content-Type': 'audio/wav' }, body: wav });
        if (!r.ok) return line('Deepgram', 'hear', false, `${r.status} ${await snip(r)}`);
        const j = await r.json();
        heard('Deepgram', 'nova-3', j.results && j.results.channels[0].alternatives[0].transcript);
    });
}

// ---- Accounts, where the key can see them.
if (keys.elevenlabs) await guard('ElevenLabs', 'account', async () => {
    const r = await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: { 'xi-api-key': keys.elevenlabs[0] } });
    if (!r.ok) return line('ElevenLabs', 'account', false, `${r.status} ${await snip(r)}`);
    const s = await r.json();
    const reset = s.next_character_count_reset_unix ? new Date(s.next_character_count_reset_unix * 1000).toDateString() : 'unknown';
    line('ElevenLabs', 'account', s.status === 'active',
        `plan ${s.tier}, ${s.status}, ${s.character_count} of ${s.character_limit} credits used, resets ${reset}`);
});
if (keys.deepgram) await guard('Deepgram', 'account', async () => {
    const H = { Authorization: `Token ${keys.deepgram[0]}` };
    const r = await fetch('https://api.deepgram.com/v1/projects', { headers: H });
    if (!r.ok) return line('Deepgram', 'account', false, `${r.status} ${await snip(r)}`);
    for (const p of (await r.json()).projects || []) {
        const b = await fetch(`https://api.deepgram.com/v1/projects/${p.project_id}/balances`, { headers: H });
        if (!b.ok) { line('Deepgram', 'account', null, 'this key cannot read the balance; see the Deepgram console'); continue; }
        const list = ((await b.json()).balances || []).map((x) => `${x.amount} ${x.units}`).join(', ');
        line('Deepgram', 'account', null, `balance ${list || 'none listed'}`);
    }
});
if (keys.azure) line('Azure', 'account', null, 'a speech key cannot see the account; see the Azure portal');
if (keys.google) line('Google', 'account', null, 'an API key cannot see billing; see Billing in the Google Cloud console');
if (keys.anthropic) await guard('Anthropic', 'key', async () => {
    const r = await fetch('https://api.anthropic.com/v1/models?limit=1', { headers: { 'x-api-key': keys.anthropic[0], 'anthropic-version': '2023-06-01' } });
    line('Anthropic', 'key', r.ok, r.ok ? 'accepted' : `${r.status} ${await snip(r)}`);
});
else line('Anthropic', 'skipped', null, 'no .anthropic-key');

console.log(problems ? `\n${problems} problem(s).` : '\nEvery service checked is working.');
