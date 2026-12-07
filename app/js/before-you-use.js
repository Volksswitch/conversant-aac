/* The "Before you use Conversant" notice (Ken, December 7 2026).
 *
 * Shown once on each device to everyone who hasn't said "I understand" yet: on the first
 * launch after the release that switches it on, existing users and testers included, not
 * only on a first launch. It is the short form of the document "Before You Use It".
 *
 * A NOTICE, NOT A GATE. Anyone can use Conversant and Volksswitch never decides who may.
 * "I understand" is an acknowledgment, not "I agree"; nothing leaves the device. "I have
 * a question" shows how to reach Volksswitch and lets the person carry on at once; the
 * notice then comes back at each launch until they tap "I understand".
 *
 * SHOWN AGAIN ONLY IF THE NOTES REALLY CHANGE: the device remembers which NOTES_VERSION
 * was understood. Raise the number for a change in substance, never for a wording tweak.
 *
 * ⚠ SWITCHED OFF until a lawyer has reviewed the wording and "Before You Use It" is on
 * the documents page, since "Read more" leads there. Set SHOW_NOTICE to true then. A
 * "?before-you-use" in the address shows it anyway, for testing.
 */

export const SHOW_NOTICE = false;
export const NOTES_VERSION = 1;
export const READ_MORE_URL = 'https://volksswitch.org/index.php/conversant-documents/';
export const CONTACT_EMAIL = 'ken@volksswitch.org';

// Whether to show the notice on this launch. `understood` is the NOTES_VERSION this device
// last answered "I understand" to (null when never).
export function shouldShow({ enabled = SHOW_NOTICE, forced = false, understood = null } = {}) {
    if (forced) return true;
    if (!enabled) return false;
    const n = Number(understood);
    return !(Number.isFinite(n) && n >= NOTES_VERSION);
}

// A "?before-you-use" in the address shows the notice whatever the switch says.
export function forcedByAddress(search) {
    try { return new URLSearchParams(search || '').has('before-you-use'); } catch { return false; }
}
