/*
 * time-limit.js - one time limit for a request to an outside service, kept in force until
 * the WHOLE answer has arrived.
 *
 * WHY IT EXISTS (December 28 2026). fetch() finishes when a service STARTS to answer; the
 * answer itself is read afterwards. The paid voices switched their time limit off in
 * between, so a download that stalled part-way had no limit and could not be stopped.
 * Voice sentences are said one at a time, so every later one waited behind it: the app
 * went silent, still believed it was talking, and never fell back to the device's voice.
 *
 * Use: `signal` goes to fetch, every wait goes through `within`, `limit` may be called
 * again to give the next step its own time, and `done` is called in a finally. Once the
 * limit passes, or `controller.abort()` is called, `within` rejects at once whether or not
 * the thing it was waiting for ever settles.
 */
export function timeLimited(ms) {
    const controller = new AbortController();
    let timer = null;
    const limit = (next) => {
        clearTimeout(timer);
        timer = setTimeout(() => controller.abort(), next);
    };
    limit(ms);
    return {
        controller,
        signal: controller.signal,
        limit,
        done: () => clearTimeout(timer),
        within: (promise) => new Promise((resolve, reject) => {
            const stop = () => {
                const err = new Error('The time limit passed.');
                err.name = 'AbortError';
                reject(err);
            };
            if (controller.signal.aborted) stop();
            else controller.signal.addEventListener('abort', stop, { once: true });
            Promise.resolve(promise).then(resolve, reject);
        }),
    };
}
