/*
 * topic-docs.js - keeps the documents the AI is given in step with the topic switched on.
 *
 * ⚠ THE NEWEST CALL WINS, WHATEVER ORDER THE READS FINISH IN (December 28 2026). Reading
 * documents takes time, and the topic can be switched off or changed meanwhile. Each call
 * used to store whatever it had read when it finished, so a slow read that began before
 * the switch put the old topic's documents back afterwards, and they went with every
 * later request although nothing on screen said the topic was on.
 *
 * In a file of its own because app.js cannot be loaded by a test.
 *
 *   activeTopic()      the topic lending its documents ({ id, sources }), or null
 *   listSources()      every document the app holds
 *   readSources(ids)   their text
 *   setDocs(docs)      hand them to the AI's instructions ([] for none)
 */
export function createTopicDocs({ activeTopic, listSources, readSources, setDocs }) {
    // What the AI holds now: the topic, its documents and each one's version, so most
    // requests read nothing. '' is "nothing, or not known": the next call reads again.
    let loaded = '';
    let calls = 0;
    let newest = null;

    const nothing = () => { if (loaded) setDocs([]); loaded = ''; };

    async function load(mine) {
        const t = activeTopic();
        if (!t || !t.sources.length) { nothing(); return; }
        // Another topic's documents never stay while this one's are being read.
        if (loaded && !loaded.startsWith(`${t.id}|`)) nothing();
        try {
            const index = await listSources();
            if (mine !== calls) return;
            const used = t.sources.map((id) => index.find((d) => d.id === id)).filter(Boolean);
            const key = `${t.id}|${used.map((d) => `${d.id}@${d.updated || ''}`).join(',')}`;
            if (key === loaded) return;
            const docs = await readSources(used.map((d) => d.id));
            if (mine !== calls) return;
            setDocs(docs);
            loaded = key;
        } catch { /* could not be read: what this topic already had stays, and the next request tries again */ }
    }

    /** Bring the documents up to date. Resolves once the newest call has finished, so a
     *  request that waited here never goes out with an older topic's documents. */
    return async function sync() {
        newest = load(++calls);
        let waited;
        do { waited = newest; await waited; } while (waited !== newest);
    };
}
