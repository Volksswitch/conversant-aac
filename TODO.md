# Deferred work — the list

**This file exists because "it's on the list" was said when there was no list (Ken,
September 8 2026: *"It's statements like these that make me worried that things fall
through the cracks. Eliminating cracks is one of the things I rely on you to ensure!"*).**

That was worse than forgetting. Forgetting leaves the item visible to Ken; asserting a
mechanism that does not exist tells him the item is held somewhere and stops him tracking
it himself. **A deferral is not recorded until it is written down, and it is not reported
as recorded until it is in this file.**

## The rule

- **Never say "recorded", "on the list", "tracked", "noted" or "deferred" without naming
  where.** If it is not in a file, the honest sentence is *"I have not recorded this"* —
  then record it.
- **Write the entry BEFORE reporting it**, not after. The report is what Ken acts on.
- **A comment cleared from a document because it belongs elsewhere gets an entry here
  first.** `resolve-review.py` refuses to clear a comment without a stated disposition.
- **Deleting an entry is a decision**, so say which one and why: done, dropped, or
  superseded.

## What belongs here

Work that has been identified, is not being done now, and would otherwise live only in a
sentence somebody has to remember. **Not** a duplicate of things that already have a
home: a shipped decision belongs in `CLAUDE.md`, a released change in `CHANGELOG.md`, a
document's state in `DOC-SYNC.md`.

## Format

Each entry carries the date it was raised, where it came from, what is wanted, and why it
is not being done now — the last one because an item with no stated reason for waiting is
the one that quietly waits forever.

**Every open entry also carries a priority line, right under its heading (Ken, December 7
2026).** Three levels, plus a milestone where one applies:

- **High:** affects testers or the public now (safety, privacy, legal, or a published page
  that is wrong), or Ken has put it near the top.
- **Medium:** a real fault, or work that must happen before a milestone, but not urgent today.
- **Low:** ideas, explorations, polish, and work waiting on a later phase.
- **Milestones:** "Before more testers join", "Before ATIA (January 2027)", "Before public
  release", "When the beta ends", "When younger users are supported".

A new entry gets its priority when it is written. "At a glance" at the top of Open repeats
the high and medium entries; update it whenever a priority changes or an entry closes.

---

## Open

### At a glance: what to do first
- **Ranked December 7 2026 (Ken: "rank it").** Every open entry below carries a priority line; this list repeats the high and medium ones. Low ones are listed only in their entries.
- **High:**
  - Beta tester agreement: review, then have every tester accept it (before more testers join)
  - Weekly reports must become opt-in at public release (before public release)
  - Partner Privacy: decide what replaces it publicly, and fix the internal record
  - Stale statements found while writing the FAQ
- **Medium:**
  - iPads below iPadOS 26 can't save: documents, iPadOS 27, and a possible fix (before more testers join)
  - Question sessions after a talk: open items from the November 8-9 2026 tests (before ATIA, January 2027)
  - iPhone: run the test plan, then decide on support
  - Uninstall instructions in the User Manuals: check the steps on real devices (before public release)
  - "Delete Conversant from this device": built, still to try on the devices (before public release)
  - Video: creating an Anthropic account and copying the API key (before public release)
  - Video: setting up an Azure speech account and copying the key and region (before public release)
  - Security and privacy review, October 25 2026: files from outside, and the rest (before public release)
  - Beta: put at least one tester on Azure (before public release)
  - The amber error box in the response area: decide before public release
  - A full check of the documents against the app before general release
  - Security items for beta and public release (before public release)
  - Public-facing documents move to a user-manual tone, with no justification (before public release)
  - Delete the weekly reports when the beta ends (promised in writing) (when the beta ends)
  - The Beta page promises testers credit on the About tab (when the beta ends)
  - Beta record: connect the inputs and run it every Monday
  - Pronunciation Guide examples: Ken to listen on the four paid voices
  - Keyguard layout file: manuals, and a first real request
  - iPad ignored touch with "Use switches" on: confirm the fix on the iPad
  - Apple Switch Control on the iPad: working well with it
  - iPad Switch Control (Apple's own scanning) lands on the wrong things in Conversant
  - Overhearing a conversation between others: the app acts as if it is being spoken to
  - Role as its own dimension: open questions before building
  - iPad listening: check the November 13 fixes on a real iPad
  - Switch access: run the device test plan
  - Switch access: try the prototype with the therapists, then settle section 10
  - A holding-phrase test fails now and then
  - OpenAI removed as a speech service: what is left
  - A typed first reply turns listening back on; a tapped one does not
  - An intermittent test failure, not yet identified
  - Listening on an iPad misses the other person's first words
  - Documents that read as though eye gaze does not work yet
  - The User Manuals: today's speech and fill-in features, with "how can I use it"
  - Check whether an opener tap can speak from the set that was just replaced
  - Fix the problems found in the October 5 2026 code review
  - The keyboard's number page has no decimal point or comma
  - Side Layout 10 has no key to reach the symbols
  - The monthly provider review, running on the desktop rather than this laptop
  - Check that OpenAI, Google Cloud and ElevenLabs hearing are really used where hearing must be paid for
  - Sounds like me: what the October 6 2026 evaluation left to do

### The Beta page promises testers credit on the About tab
- **Priority: medium.** When the beta ends.
- **Raised 2026-12-19, during "sync docs" for the web pages.** The Beta sign-up page lists, under "What testers get": "Recognized as a contributor on the About tab when it goes public." Nothing in the app, the Beta Test Plan or the beta record backs this: the About tab has no list of contributors, and there's no record of which testers want to be named.
- **What is wanted:** Ken decides whether to keep the promise. If so: ask each tester whether and how they want to be named (a name in a public app is their choice), keep the answer in the beta record, and add a contributors list to Settings > About before public release. If not, take the line off the Beta page before more testers sign up.
- **Why not now:** it's Ken's promise to keep or withdraw, and nothing is due until the app goes public.

### Possible: remembering what was said in past conversations with a person
- **Priority: low (waits on Phase 3, cross-session memory).**
- **Raised 2026-12-19 (Ken), from asking whether the AI sees past conversations with the selected partner.** It doesn't. Within a conversation the AI sees everything said so far; afterwards, only these carry over: review rewrites made with that person (newest 12), Reframe requests repeated with that person, what About Me holds about them, and the user's own sentences as general examples of how they talk. What was talked about does not carry over, so if Mom mentioned a doctor's appointment last week, the AI can't suggest "How did your appointment go?" this week.
- **What is wanted:** decide whether, and how, the AI should be told what was said in earlier conversations with the person the user is talking with, so the suggestions can pick up where those conversations left off.
- **Questions to settle first:**
  - **Privacy:** the other person's words would be sent to the AI again, possibly weeks later. They never agreed to that, and "Don't save this conversation" must keep a conversation out of it.
  - **Cost:** every conversation with that person sends more text. A short summary per conversation would cost far less than whole transcripts.
  - **Honesty:** something said months ago may no longer be true. The app must not present it as current, or fill in an outcome nobody stated (the no-fabricated-events rule).
  - **Mishearing:** a misheard sentence would be remembered as said, unless the user can see and correct what is kept.
- **Why not now:** it is the cross-session memory the worldview plan puts in Phase 3, and the questions above need Ken's decisions before any design. In the meantime the user can type what they want to bring up in "In my own words" and tap Reframe.

### Possible: a Deepgram key that can read the account balance
- **Priority: low.**
- **Raised 2026-12-18 (Ken), from the first run of `scripts/check-service-status.mjs`.** The check speaks and hears through Deepgram with the key in `.deepgram-key`, but asking for the balance came back refused (403): that key isn't allowed to read it. Azure and Google accounts can't be seen with their keys at all, so Deepgram is the one where a different key would help.
- **What is wanted, if Ken chooses:** in the Deepgram console, make a key with wider access (one allowed to read the project's balance) and put it in `.deepgram-key`. The check then shows the balance in the monthly review, and nothing else needs changing.
- **Why not now:** it's optional. Ken can read the balance in the Deepgram console, and a key with wider access can do more if it leaks, so it's his call whether the convenience is worth it.

### Beta record: connect the inputs and run it every Monday
- **Priority: medium.**
- **Raised 2026-12-03 (Ken): take over as much of the beta and grant work as possible.** Step 1, the record and the page, is built (CLAUDE.md, "The beta record").
- **What is wanted, in order:**
  1. DONE 2026-12-03: the beta and grant mail for ken@volksswitch.org is read through Outlook on Ken's computer, and replies are left as drafts.
  2. DONE 2026-12-03: the beta Sheet is read through the Google Sheets connection. Reading only; nothing in it is moved or changed.
  3. First run together on Monday, December 7, 2026: Ken says "beta review" (steps in CLAUDE.md, "The beta record").
  4. After two good runs, a scheduled task every Monday. It runs only while that computer is on with the Claude app open, so set it up on one of the two computers only.
  5. From February 1, 2027, a short weekday check, because sign-ups need an answer within 2 business days.
- **Why not now:** steps 3 to 5 have dates.

### Partner Privacy: decide what replaces it publicly, and fix the internal record
- **Priority: high.** Ken, December 7 2026: "I suspect that this document would sit near the top."
- **Raised 2026-12-07 (Ken), while answering a care organization's privacy questions.** Partner Privacy was on the public documents page but is an internal decision record: the decisions taken and rejected, open questions, and our own unchecked reading of recording and medical privacy law. It was also out of date. The same day it came off the documents page, its PDF was deleted, and the pointers to it in the FAQ and in "Your Security and Privacy" were removed. The Word file stays as the internal record.
- **What is wanted:**
  1. Decide whether to write a short public document for the person on the other side of the conversation, and for organizations like the one that asked: what happens to their words, in plain terms, with no design history and no legal reading. Today only the FAQ's "Is the other person being recorded?" entry and the Partner Card cover it.
  2. Fix the internal record at its next sync: section 7.1 (an iPad closes the microphone while the app speaks, since November 13 2026), sections 6 and 12 (the diagnostic tool was rebuilt), and section 12 (the FAQ now has a partner entry).
- **Why not now:** item 1 is Ken's decision; item 2 waits for a sync.

### Beta tester agreement: have every tester accept it
- **Priority: high.** Before more testers join.
- **Raised 2026-12-07 (Ken), after a care organization asked privacy and legal questions about a tester.** Volksswitch has no lawyers on staff, and nothing a tester receives says what the beta is, what Volksswitch can't promise, or that they should keep another way to communicate. Draft: `Documents/Conversant AAC Beta Tester Agreement.docx`.
- **One agreement for every tester, paid or not (Ken, 2026-12-07).** The grant's planned "paid-tester agreement and consent" (grant task T11) is merged into this draft: the Payment section (with the income notice) and the line that an AI assistant helps read what testers send. Beta record decision D8.
- **Split in two the same day (Ken, 2026-12-07; beta record D9).** Anyone can use Conversant and Volksswitch never gatekeeps, so the notes for everyone (as is, keep another way to communicate, you decide what is said, follow the rules where you are, your information) moved to `Documents/Conversant AAC Before You Use It.docx`, which nobody signs. The agreement now covers only what is different about the beta: the accounts Volksswitch owns and pays for, what is collected about a named tester, the AI that reads it, pay, and leaving. "Before You Use It" is the starting point for terms of use at public release.
- **NO LAWYER REVIEW (Ken, 2026-12-08; beta record D10).** Business & Technology Legal Group quoted a $3,000 flat fee, mostly for written answers to the 24 questions; Ken declined. His reasoning: Volksswitch will handle the little data it collects ethically and carefully, and the beta is a short interval before these testers become public users like everyone else. Both documents go out as drafted. Ken has sent the insurance questions to his State Farm agent; **if the agent's answers raise a concern, change the approach then** (a document-only quote or a one-hour call on the benefits and recording questions were the cheaper options discussed). The USSAAC grant couldn't have paid a lawyer anyway: its award letter allows only stipends for AAC users.
- **What is wanted, in order:**
  0. **Read the insurance agent's answers** when they arrive (questions: `Documents/Conversant AAC Questions for a Lawyer and an Insurance Agent.docx`, insurance section). Ken has professional liability with State Farm; general and cyber liability unknown. Reopen the no-lawyer decision only if something there is concerning.
  0a. **Section 1 of the agreement stays as drafted:** 18 or older, makes their own legal decisions, a helper may help but only the tester accepts. (This was going to the lawyer.)
  0b. Settle whether the $150 paid to up to three testers for helping write the report goes in the agreement or in a separate note; the agreement doesn't mention it yet.
  1. Confirm one fact before it goes out: that the Anthropic console doesn't show the text of API requests to the account holder. The agreement only says Conversant never *sends* conversations to Volksswitch, which is true either way, but a tester or care organization may ask whether Volksswitch can see them.
  2. Publish "Before You Use It" on the documents page before the agreement goes out, since the agreement points to it there. Not on the website yet: ask Ken first. Drop "(draft)" from both file names when they go out.
  3. Send the agreement to every current tester, not only new sign-ups, and record each "I agree" reply in the beta record.
  4. Add it to the sign-up steps ("Bringing in a new tester" in `How the beta record works.md`) and to the welcome emails, before keys are sent.
  5. Send it to the care organization that asked, as the reply to them promised. (That reply was sent 2026-12-07 and passed on to the organization's management, so the promise is made.)
  6. **Switch on the in-app notice** once "Before You Use It" is published. It is BUILT and switched off (2026-12-07): "Before you use Conversant" shows four short lines at Start, once per device until "I understand", existing users included; "I have a question" shows the email address and lets the person carry on, and the notes come back next launch. To turn it on: set `SHOW_NOTICE = true` in `app/js/before-you-use.js` (which also shows the "Before you use Conversant" button in Settings > About), make the four lines match the published document, add a CHANGELOG bullet, and add it to the User Manuals. On a phone held upright the card needs a scroll to reach the buttons (the transcript area is too short); on tablets and computers it fits.
- **Why not now:** items 1-5 are next; item 6 waits on publishing "Before You Use It", which waits on Ken's OK.

### Delete the weekly reports when the beta ends (promised in writing)
- **Priority: medium.** When the beta ends.
- **Raised 2026-12-07 (Ken), in the reply to a care organization's privacy questions about a tester.** The reply says Volksswitch keeps the weekly reports until the beta ends, then deletes them. That covers the beta Google Sheet (all tabs) and any exported copies of it (Downloads, `Reports/`).
- **The same reply also stated:** Volksswitch won't sign a BAA, and the beta's Anthropic and Deepgram accounts aren't enrolled in any program that shares data for training. Keep both true, or tell that organization if either changes.
- **Why not now:** the beta hasn't ended.

### Table first columns in about 35 documents use the wrong font
- **Priority: low.**
- **Raised:** 2026-12-04, while making the Switch Control key modes test plan.
- **What is wrong:** the house table style names its first-column font in a way that only works in documents made in Word. In documents made by our generators that column comes out in a fallback font beside Arial everywhere else. The Switch Control Comparison draft sent to the SLPs is one of them.
- **What is wanted:** run `scripts/doc-generators/apply-table-style.py` on each affected document when it is next synced. The script was fixed 2026-12-04, so running it is the whole repair.
- **Why not now:** it changes about 35 documents for looks only, and each is easier to do with its next sync.

### "Gaps between buttons" moved to the Keyguard Design tab: one review document
- **Priority: low.**
- **Raised 2026-12-01.** The app, spoken help, User Manuals, Architecture Overview and videos 4.1 and 4.6 are all updated. The Settings Defaults Review, an October review document outside the sync set, still describes the spacing slider on Screen Layout.
- **To do:** correct it only if it is used again.
- **Why not now:** it is a record of an October review.

### Pronunciation Guide examples: Ken to listen on the four paid voices
- **Priority: medium.**
- **Raised 2026-11-30 (Ken: "are we confident that the examples in the document work properly with all paid services and voices?").** No: they were never tested. `node scripts/respelling-listening-test.mjs` recorded the guide's seven examples as written and respelled on each service's starting voice (Azure Ava, Google Neural2-F, Deepgram Thalia, ElevenLabs Rachel on Multilingual v2), and built `Reports/respelling-listen-2026-11-30/respelling-listening-test.html` for Ken to mark each respelling right or wrong.
- **To do:** Ken listens and sends the copied results; change or remove any example that fails, then republish the guide. Device voices would need the same pairs played on each device.
- **Why not now:** it needs Ken's ear; a transcription turns a respelled name back into the real word, so it can't judge.

### A "sound key": simple respellings the app turns into IPA, plus emphasis marks
- **Priority: low.**
- **Raised 2026-11-30 (Ken, after the IPA manual): "could we come up with a 'simplified' translation scheme of our own for most of the high runner phonemes and emphasis situations."** The user guide for today's respelling is written (`Documents/Conversant AAC Pronunciation Guide.docx`); this is the next step, not yet decided.
- **The idea:** a short key of sound spellings ("ay" as in day, "ee" as in see, "zh" as in measure, "dh" as in this, a capitalized syllable for stress: "puh-TAY-toh"), marked by a checkbox beside the "How to say it" box. The app turns it into IPA for the voices that take it, and into a plain lowercase respelling for the device's own voice and for ElevenLabs' current model (where IPA makes the word vanish). A speech therapist could type real IPA in the same box.
- **Why it beats raw IPA:** nobody has to learn IPA; the app writes the IPA, so it is always well formed (a bad symbol makes Azure refuse the whole sentence); and one spelling works on every voice. Its real gain over respelling is stress.
- **Check first:** whether a published respelling key (dictionaries, news style guides) can be adopted rather than inventing one.
- **To build:** the translation (small, fully testable), the checkbox, the per-service wiring, and a re-run of `scripts/ipa-pronunciation-probe.mjs` to confirm the sounds and the stress land.
- **Emphasis, a separate question:** asterisks around a word ("Speak *as* me!") to stress it in a sentence, in "In my own words" and Express Panel phrases. Measured so far: capitals lengthen a word on Deepgram (August 8 2026); Azure's emphasis tag works on only a few voices; Google's and ElevenLabs' are unmeasured; the device's own voice has nothing. **Needs a short test before deciding**, measured by word length and by ear, since a transcription can't hear emphasis. The asterisks would have to be removed before any voice that can't use them, and from the screen and the saved conversation.
- **Why not now:** Ken chose the respelling guide first; building this is his decision once the guide is in use.

### IPA pronunciations: a few device voices still to hear, and whether to build it
- **Priority: low.**
- **Raised 2026-11-30 (Ken asked for a manual on using IPA with each speech service).** Written: `Documents/Conversant AAC IPA Pronunciation Manual.docx`, every service form tested (`scripts/ipa-pronunciation-probe.mjs`).
- **Heard November 30 2026 on six devices** (results in the manual's section 9): only the iPad mini 6 on iPadOS 27 with Samantha used the IPA; a Mac in Safari and a Chromebook read the tags aloud.
- **Still to do:** (1) on the test page (volksswitch.org/index.php/conversant-ipa-device-voice-test/): Samantha on the iPad 9 (iPadOS 18) and Shelley on the iPad mini (iPadOS 27), to tell whether the iPadOS version or the voice made the difference; Edge with an "Online (Natural)" voice; Chrome on a Mac. (2) The Speech Provider Guide's pronunciation section still says Deepgram offers nothing; correct it at the next "sync docs". (3) Ken's decision on whether to build an IPA box beside "How to say it"; section 11 of the manual lists the questions (who writes it, ElevenLabs' model, catching mistakes, the device-voice fallback).
- **Why not now:** the listening needs the devices, and building it is a product decision nobody has made.

### Safari's version number may show the real iPadOS version after all
- **Priority: low.**
- **Raised 2026-11-30, noticed in Ken's IPA test results.** CLAUDE.md says no page can learn the exact iPadOS version, because the "CPU OS" number Safari reports is frozen (the iPad mini on iPadOS 27 says 18_7). But the same reports carry a "Version/" number that matched the system: Version/27.2 on the iPad mini (iPadOS 27) and Version/18.4 on the iPad 9 (iPadOS 18), in both the desktop-style and the mobile-style report.
- **What it might change:** `platform.osVersion()` answers only "26 or later" or "before 26" from a feature check, and testers are asked for their version by hand. If the Version/ number holds, the problem report could name the version itself.
- **Why not now:** two devices is not enough to rely on it; check it against more iPads (and an iPhone) and an installed Home Screen app before changing anything.

### Should the choice buttons cover the Context band's More button?
- **Priority: low.**
- **Raised 2026-12-02 (Ken, watching the ATIA video at 1:18).** "At 1:18 the choice options cover the More button in the Context band. Don't change the video but it makes me wonder if that's what we really want." It is what the app does on purpose (Ken, September 14 2026): the choices take the band's last positions, More included, for one exchange.
- **What it costs today:** a choice covering a feeling hides that one button; a choice covering More hides every person, place and feeling behind it until the exchange ends. **Since 2026-12-02 that can be several exchanges**, because the choices stay up while the user asks about them, so this matters a little more than when it was raised.
- **Suggested change:** put the choices just before More when the band has one, so More stays where it always is. One more button is covered instead. In a band too small to hold the choices and More, the choices win, as now. The change is in `choiceSlots` (express-bands.js compose). "What do you mean by...?" buttons cover the Flex band's More the same way (`overlayFlexEnd`); decide both together.
- **Open question; left as is for now (Ken, 2026-12-02).** Come back to it if a tester mentions it: that they could not reach a person, place or feeling while choices were showing, or that More disappeared. If it changes, 1:18 in the ATIA video no longer matches the app.

### Without the AI, feeling and goal buttons do nothing: show that
- **Priority: low.**
- **Raised 2026-12-02 (Ken, third review of the ATIA video script).** "Only 'reframing' actions like feelings and goals don't work - I suppose we could disable those buttons if we knew that Conversant couldn't connect to the AI for some reason." Checked in the code: phrases speak, people and places change the Flex band before the AI is asked, and "In my own words" speaks; feelings, goals, the partner's choice buttons, New 4 and Reframe only ask the AI.
- **What it might be:** when the last AI request failed (or there is no key), draw those buttons as unavailable, and put them back as soon as a request succeeds. Same cells and sizes, paint only, so a keyguard still fits.
- **Why not now:** it was a "could" beside a video correction, and it needs a decision: the app learns that the AI is unreachable only when a request fails, and a button that cannot be pressed cannot be the thing that discovers the connection is back.

### No holding phrases with people the user knows well
- **Priority: low.**
- **Raised 2026-11-29 (Ken, reviewing the ATIA video script).** "I don't think that Marc needs these placeholders with people he knows well. That may be a feature we should add to the to do list." A close partner already knows a pause means Marc is choosing, so the holding phrase mostly gets in the way. The ATIA video now shows none with Ramon.
- **What it might be:** a per-person setting in About Me > People ("How I talk with them"), such as "Holding phrases with this person: as usual / later / none", read when that person is the active partner.
- **Why not now:** it is a feature request, not part of the video fix, and it needs Ken's decision on its shape (on/off per person, or a longer delay, which the ease-off setting already does for everyone).

### Keyguard layout file: manuals, and a first real request
- **Priority: medium.**
- **Raised 2026-11-26 (Ken, first request for a Conversant keyguard).** Built: "Keyguard layout file" on the Keyguard Design tab (save and load; keyguard-layout.js; checked in the real app by `node scripts/keyguard-layout/browser-check.mjs`).
- **Still to do:**
  1. *(Done, confirmed 2026-12-24: the manuals describe “Save keyguard design”, which replaced it.)* **Manuals:** describe the section in all three User Manuals' Keyguard Design part (the device box, Save, Load, and the "matches" line), and how to email the file on each device.
  2. **Try it with the person who asked**, then adjust from what happens, especially whether they can find the file to attach it (iPad: the Files app; a computer: the data folder or Downloads).
- **Why not now:** documents wait for "sync docs" (Ken's timing), and the feature may still change after its first real use.

### Role as its own dimension: open questions before building
- **Priority: medium.**
- **Raised 2026-12-20 (Ken).** Decided: the user's role in a conversation (being spoken to, overhearing, taking questions, presenting) is its own Context dimension, and a topic only picks the material. Decision and reasoning in CLAUDE.md, "The user's role in a conversation is its own dimension".
- **A fault this fixes, found the same day and not yet fixed:** with an in-depth topic and "Just listening" both on, the app writes four paragraph answers to an overheard conversation every 8 seconds, and the AI is never told the user is overhearing.
- **Settled 2026-12-20 (Ken):** one button per role; a fixed set built into the app; roles go in the Context band, not Flex; the in-depth topic setting is dropped quietly; taking questions switches off at End conversation; presenting and the other behavior buttons are postponed. Details in CLAUDE.md.
- **Also settled 2026-12-20 (Ken):** names Joining in, Chatting, Taking questions; answer length by role; a topic stays on at End conversation. Details in CLAUDE.md.
- **Built 2026-12-20.** What remains:
  1. **Taking questions with no topic** (an interview, where About Me is the material). It gives ordinary options for now. The tested answer prompt uses only documents; answering from About Me needs its own live test.
  2. *(Done 2026-12-20, "sync docs": the three User Manuals, the Product Overview, "Taking Questions After a Talk" and the design records now describe the role.)*
  4. *(Done 2026-12-20: videos 3.11 and 3.12 re-made for the “Taking questions” button and published with their guides; the FAQ gained a question on using your own documents, linking both.)*
  3. **Not checked with the real AI:** the shorter join-in wording, with and without a topic's documents.
- **Presenting, postponed (Ken):** not really conversation. Done well it would work with other apps, such as Google Slides in slide-show mode. Needs its own design.
- **Why not now:** item 1 needs a live test; item 3 waits on a real conversation to test with.

### Should a person or place shape the NATURE of a topic's responses?
- **Priority: low.**
- **Raised 2026-11-26 (Ken).** For now, brief or in depth is an explicit setting on each topic, never inferred from who the user is with or where they are (CLAUDE.md, "everyday conversation with a topic's documents"). In future, the person or place might need to shape topic responses more fundamentally, for example operational answers for SLPs against evidence-based answers for academics. That distinction could also be a topic setting instead.
- **Already true today, and different:** a group audience's "How I talk with them" (formality, length, warmth, a note such as "tie it to their clients") already adjusts the WORDING of in-depth answers. What is open is letting a person or place change WHAT KIND of answer is given.
- **Why not now:** Ken: "Allowing other dimensions to fundamentally shape the nature of topic responses is functionality that requires careful thought." It needs a rule for when two dimensions disagree (the topic's setting against the person's), and a way for the user to see what is deciding. Revisit once brief and in-depth topics have been used for real.

### iPads below iPadOS 26 can't save: documents, iPadOS 27, and a possible fix
- **Priority: medium.** Before more testers join.
- **Raised 2026-11-23 (Ken's iPad mini 6 on iPadOS 18.4.1; his problem reports).** Safari before 26 can't write files the way Conversant does, in a tab or a Home Screen app (Ken tried both). 0.15.23 detects it, stops using the storage, and warns at Start and in Settings. Details in CLAUDE.md, iPad section.
- **Still to do:**
  1. *(Done, confirmed 2026-12-24.)* **Documents:** state "iPadOS 26 or later" as a requirement in the iPad User Manual (What You Need), the Beta Test Plan, the Product Overview and the Speech Provider Guide's device notes where relevant, and describe the new start-screen warning in the iPad manual. Possibly a Known Issues entry for iPads that can't update (the 7th-generation iPad and older).
  2. **iPadOS 27: DONE on the iPad mini (Ken, 2026-11-23, 27.2.1).** Saving works (report: "canSave: yes"), and hearing, speaking and holding phrases all work. Not yet tried on 27: switch access (Switch Control entry, item 5) and the iPad 10.
  3. **Saving on iPadOS 18 (not built):** Safari 18 can write through `createSyncAccessHandle` inside a Worker. A real change to every save path.
- **Why not now:** documents wait for "sync docs" (Ken's timing); 27 needs Ken's device; the Worker path is only worth building if real testers are stuck below 26.

### Uninstall instructions in the User Manuals: check the steps on real devices
- **Priority: medium.** Before public release.
- **Raised 2026-11-21 (Ken asked for uninstall and clean-up instructions in each User Manual).** Added as section 11, "Uninstalling Conversant AAC", in all three manuals; Glossary and More Information became 12 and 13. The steps come from Google's, Microsoft's and Apple's help pages and from the button wording in Chrome's own source code. None was tried on a device, and the website copies were not republished.
- **Check on each device, stopping before any last tap that would delete real data:**
  1. **iPad, Home Screen app:** what the touch-and-hold menu offers for the Conversant icon, and whether deleting it really removes what the app stored. Apple says deleting an app removes its data, but doesn't say so for one added to the Home Screen from Safari. The manual says it does. If it doesn't, the manual is wrong; the About tab's delete button (next entry) now clears it either way.
  2. **iPad, Safari:** Settings, then Apps (iPadOS 18 and later), Safari, Advanced, Website Data. Is there a search box, and is the entry listed as volksswitch.org, deleted by swiping left?
  3. **Android:** Chrome's Settings, Site settings, All sites. How the entry is listed (volksswitch.org or conversant.volksswitch.org), and that "Delete & reset" is on its page. Also the Settings app route to uninstall the Home screen app.
  4. **Windows:** Chrome's app menu reads "Uninstall Conversant AAC" and offers "Also delete data from Chrome"; Edge's uninstall from edge://apps and how its delete-data choice is worded; the Chrome and Edge settings routes to delete one site's data.
  5. **Chromebook:** right-click in the launcher, Uninstall, with "Also delete browsing data".
- **Why not now:** needs Ken's devices. The manuals reach the website at the next publish; a same-day republish needs `python scripts/wordpress/publish-documents.py --apply --force --only "User Manual"`.

### "Delete Conversant from this device": built, still to try on the devices
- **Priority: medium.** Before public release.
- **Built 2026-11-22 (Ken: "add support for complete uninstall to the About tab along with a couple of 'are you sure' checkpoints").** Settings > About > "Delete Conversant from this device". How it works, and why, is in CLAUDE.md under "Delete Conversant from this device".
- **Still to do:**
  1. **Try it on each device.** The automatic check (`node scripts/uninstall/browser-check.mjs`) drives it in Chrome only, and its data folder is one the browser keeps privately, not a real folder on disk. Worth seeing: on an iPad, in the Home Screen app and in Safari, that Safari's Website Data list no longer shows the app afterwards; on Android, that the folder permission question doesn't get in the way; on a computer with a real data folder and the box checked, that only Conversant's files go and the folder's other files stay.
  2. **Rewrite section 11 of all three User Manuals around the button:** back up, tap the button, remove the app, delete the data folder if the button kept it, delete the keys. On an iPad, use the button in the Home Screen app before deleting the icon, so clearing that copy no longer depends on iOS. Also a line in the Security and Privacy document's practical advice.
- **Why not now:** needs Ken's devices, and the manuals wait until it has been tried there, in case it changes.

### iPad ignored touch with "Use switches" on: confirm the fix on the iPad
- **Priority: medium.**
- **Raised:** 2026-12-04, Ken's iPad 10 on iPadOS 27 (0.15.39): turning "Use switches" on left the whole app dead to a finger, the start screen included, after closing and reopening.
- **Fixed in the code 2026-12-04, not yet released or tried on an iPad.** The fault was reproduced in a desktop browser by imitating the taps; that the iPad was sending one of those is a conclusion from the problem report, not seen directly.
- **What is wanted:** after the next release, turn "Use switches" on with "Mouse buttons also act as switches" checked, and tap Start, Settings and a phrase with a finger. If touch is still dead, send a problem report: its SWITCH PRESSES list now shows each finger press.
- **Until then:** left click moves and right click chooses with a mouse, or a switch sending 1 and 2 works.

### iPad: mouse switch releases stopped arriving, and the highlight raced
- **Priority: medium.**
- **Raised:** 2026-12-09, Ken's iPad 10 (0.15.42), problem report "The highlight started advancing rapidly and I couldn't stop it." Two switches, step scanning, middle and right mouse buttons (the TRRS Trinkey board).
- **What the report showed:** the first presses in the session were normal. From about 21:15:36 UTC on, every mouse switch press came with a finger-type press in the same tenth of a second, and no release followed. Each press counted as a hold and raced; the next press stopped it but lost its release too, so no press could stop it.
- **Fixed in the code 2026-12-09, not yet released or tried on the iPad:** once a switch's release goes missing, its presses act at once and never race, until a release from it arrives (CLAUDE.md, under switch access). The report now names the kind of each finger-type press and any finger-type release while a mouse switch is down.
- **Still unknown: why the iPad started doing it.** One lead, from one session: it began about two seconds after the app first closed and reopened the microphone around its own speech (21:15:32 to 21:15:34), which only happens on an iPad. Also unknown: whether that extra finger-type press taps whatever is under the pointer (it is passed to the app).
- **What is wanted:** after the next release, the same setup on the iPad, with listening on. If it happens again the highlight should stop at the next press; send a problem report either way, since it will now say what the extra press was and whether the release arrives under another name.
- **Why not now:** the cause needs a report from the device with the new records.

### Switch interface test plan, Ken's results (2026-12-24, iPad, latest release)
- **Priority: medium.** Results and five comments are in `Documents/Conversant AAC Switch Interface Test Plan.docx`. Parts A, B, E and F have no failures except B6 (not possible); D4 (a sleep of 15 minutes or more) is marked N/A, so it is not answered.
- **1. The highlight still runs away, on several occasions, and Select does not stop it (comment on Part C).** Reproduced 2026-12-24 in the real app: when Next's release goes missing the highlight races, and a press of Select chooses while the race carries on (rawDown for switch 2 never calls stopRace). Also, one release that does arrive makes the app trust that switch again, so the next lost release starts another race. **FIXED in the code 2026-12-24 (Ken: "Fix the runaway - if you can"), released in 0.15.50, not yet tried on the iPad:** any press of any switch stops a race and does nothing else; after a second lost release in a session, that switch never races again. A first runaway can still happen. **ONE CAUSE FOUND AND FIXED 2026-12-24 (released in 0.15.51, not yet tried on the iPad):** when two mouse switches overlap, the browser sends no separate down or up for the second button, so Select's press and Next's release were both lost and Next looked held. Reproduced in Chrome with real mouse buttons. Whether that is the whole of it on the iPad is not known: the December 9 report showed releases missing on every press. Ken offered to try a different switch, but the board, not the switch, sends the clicks, so an ordinary mouse (hold its set button) or another switch interface is the test that would tell board from iPad. No problem report was sent.
- **2. After about 7 seconds the iPad hides the pointer, and the next press only brings it back (B3; probably also C2 and the comment on A7).** Try first: iPad Settings > Accessibility > Pointer Control > Automatically Hide Pointer, off. If that cures it, it goes in the setup instructions. If not, have the board nudge the pointer just before a click. Worth watching whether it also ends the lost releases.
- **3. "Focused Item After Tap" set to "Current Item" is the setting to recommend (F4, Ken's comment).** Three neighboring phrases: 5 presses (Next 2, Select 3) against 17 (Next 10, Select 7) on "First Item". Goes in the iPad User Manual; the press counts in the Switch Control Comparison draft for the SLPs need redoing.
- **4. Switch Control went into Settings by itself after a moment (F6),** instead of going round the old screen first as in November. Not known whether iPadOS 27 or "Current Item" made the difference: repeat F6 on "First Item". It also bears on the open Apple case.
- **5. When the options changed, Switch Control's highlight went to the transcript (F5),** where it could select the last partner statement, though choosing it does nothing useful (Ken).
- **6. No way was found to leave Conversant by switch (B6).** Apple documents a Home action in Switch Control's own menu, under Device. Ken will try it in the blue mode, and does not want the menu to cover Conversant's controls or conflict with the keyguard.
- **7. In F7, "Use switches" could be reached only after selecting its section heading.** Conversant's scanning was off then, so this was Switch Control's grouping, not a Conversant region.
- **8. The microphone question comes back (A3).** Already measured 2026-11-15: allow it in Safari's website settings before adding Conversant to the Home Screen. Ken will check whether that was done on this iPad.
- **9. D2's result says "Red".** Conversant's highlight is a red-orange in the Default color scheme, and Ken confirmed that is what he saw: the switches survive a one-minute sleep. **D4 (15 minutes or more) was missed and is still to run.**
- **Why not now:** all of it is in `Documents/Conversant AAC Switch Interface Follow-Up Test Plan.docx` (2026-12-24), which needs 0.15.51 or later; 2 waits on Ken's check of the pointer setting.

### Apple Switch Control on the iPad: working well with it
- **Priority: medium.**
- **Raised 2026-11-18 (Ken, testing Switch Control with Conversant on the iPad).** Ken expects most switch users to run Conversant inside the switch system they use for every app (Switch Control on an iPad, Switch Access on Android and Chromebooks), so working well with it comes ahead of more work on Conversant's own scanning. Windows has nothing comparable built in, so Conversant's own scanning still matters there.
- **What was found:** item mode works throughout Conversant. With "Group Items" on, Switch Control splits the Command Bar and Express Panel rows in half, ignoring Conversant's groups (likely a size limit, unconfirmed); with it off, every button is its own stop and there is no speed-up while held, only "Move Repeat" at one fixed speed. Ken: the half rows are the lesser problem.
- **Open, in order:**
  1. **Settings opens but Switch Control keeps scanning the screen behind it** until it has gone round once. Test page published: https://volksswitch.org/index.php/conversant-switch-control-screen-test/ (five ways of opening a panel; `prototypes/switch-control-screen-test.html`). **Result (Ken's recording, 2026-11-18): all five behaved the same.** Switch Control kept scanning the old screen until it had gone round once, whether the cursor moved, the screen behind was hidden or removed, or no dialog was used. Closing the panel showed the same lag in reverse. Switch Control also stopped on plain text (the page heading, the panel titles). So nothing tried on the page makes Switch Control notice sooner; it looks like Switch Control or Safari, and is worth reporting to Apple (Feedback Assistant). Tested in Safari, inside the website's frame; the installed Conversant showed the same lag earlier. **Reported to Apple Accessibility by email (2026-11-18, Case-ID 23614616). Apple replied 2026-11-23 asking for two things:** a sysdiagnose from the iPad, started from the link in their email opened in Safari on that same iPad right after reproducing the lag, and a video of the switch use. Ken then replies with the exact time he reproduced it, keeping the Case-ID line. A reply draft is in the 2026-11-23 session. **Sent (Ken, 2026-11-26): the sysdiagnose and a link to the video.** Ken is unsure how Apple ties them to the case; the reply on the case's email thread, with its Case-ID line, is what connects them.
  2. **The Settings title is a Switch Control target** because the app parks the cursor on it (`#settingsHeader` has tabindex -1, focused in `openSettings`). Fix with item 1: park the cursor on a real button.
  3. **Check the 0.15.14 key-row grouping** (Settings > General > API Key): does Switch Control now offer Paste, Clear and Test? If the box and buttons come up as one group, small groups are kept and only large ones split.
  4. **The iPad User Manual's switch section** should say when to use Switch Control and when Conversant's own scanning (the latter for speed-up while held and for Conversant's own grouping).
  5. **Repeat the November 18 tests on iPadOS 27** (Ken, 2026-11-23, updating his iPad mini to 27.2.1): the test page, whether Group Items still splits the rows, whether plain text is still a stop, and whether Move Repeat speeds up. If 27 fixes the lag, item 1 may not need an Apple report. **The November 18 tests were on the iPad 10 on iPadOS 26**, so the mini differs in model as well as version: run the same tests on both iPads the same day, or on the iPad 10 again after it moves to 27, before crediting a difference to 27. Ken is moving the iPad 10 to 27 too, and keeps an **iPad 9 on iPadOS 26** as the side-by-side for anything that seems to differ. **Ken's next test (2026-11-23): the iPad 10 on 27.** Ken ran the tests 2026-11-23 (results under item 6); which iPad and iPadOS they ran on goes in the Apple reply, and here.
  6. **Two more ways on the test page, F and G (added and published 2026-11-23), to try in the same sitting.** A to E all change the page that is showing; F and G load a new page instead. **F** loads the whole site page again and shows only the panel. **G** loads the panel as a separate page laid over the screen, inside the dialog: the shape Conversant could use, since the conversation screen would carry on underneath Settings. If G is noticed at once, Settings in a frame is a possible fix (a big change to the app); if only F is, a page load helps but Conversant cannot use one; if neither is, the Apple report is what remains. **Neither has been tried on iPadOS 26**, so if either works on 27, try it on the iPad 9 before crediting the load rather than 27. **Result (Ken, 2026-11-23): F and G lag just like A to E, and so does Conversant; Switch Control still splits the groups too.** So not even loading a whole new page makes Switch Control notice. Settings in a frame (G) would not help, and the Apple report is what remains.
  7. **The lower Settings tabs hide under the Express Panel (Ken, 2026-11-23, iPad screenshot).** The tab column holds 15 tabs; with the Express Panel at the bottom only about 8 fit, so the column scrolls. Switch Control moves its highlight onto the tabs scrolled out of view, drawn where they would be (over the Express Panel), without scrolling them into view, so the user can't see what is highlighted. A web page is not told where the highlight is, so Conversant can't scroll to follow it. (The tabs can take keyboard focus, which Safari scrolls into view, so Switch Control very likely doesn't move focus either.) The same will happen in any Settings tab whose content is longer than the panel. Options: (a) show all the tabs without scrolling, for example in two columns when one doesn't fit; (b) hide items scrolled out of view from Switch Control and leave its own scroll action to reach the rest (untested); (c) report it to Apple. **Test H built and published 2026-11-23** ("Scroll test H" on the test page; `?sctest=H` in the address opens it directly, for Apple). Ken runs it in the same sitting as the Apple recording. It settles: whether the readout's keyboard focus moves with the highlight (if it never does, a page cannot follow the highlight); and, with the checkbox on, whether Switch Control skips the hidden tabs, and whether its own scroll action or the page's Scroll up and Scroll down then reach the rest without the full-cycle lag. Related: the 2026-11-17 entry "iPad Switch Control (Apple's own scanning) lands on the wrong things in Conversant". **Result (Ken, 2026-11-26): the highlight does go onto the hidden tabs, drawn over the Express Panel; the box does not scroll; and the page is told nothing while the highlight moves (no red outline, keyboard focus empty). Only pressing Select moves keyboard focus to the tab, and then the box scrolls it into view.** So a page cannot follow the highlight, and choosing a hidden tab works, but blind. **Option (b), the checkbox: with it on, Switch Control skips the hidden tabs (Ken, 2026-11-26).** Not yet known: whether the rest can then be reached (Switch Control's own scroll action, or the page's Scroll up and Scroll down), and whether newly shown tabs are picked up at once or only after a full cycle. **DECIDED (Ken, 2026-11-26): option (b) is rejected, and so is any fix that needs scroll buttons.** *"Switch Control already requires too many extraneous button presses. I don't want to introduce even more for a simple user interface."* That leaves option (a): every tab visible without scrolling. **Test page published 2026-11-26:** https://volksswitch.org/index.php/conversant-settings-tabs-test/ (`prototypes/settings-tabs-test.html`). It copies the app's Settings at iPad size and puts the tabs in as many columns as it takes to fit, filled top to bottom so the order is the same list as today. Measured in the browser at 1180 x 763: 2 columns with the Express Panel at the bottom or the side, 3 with larger buttons; one column hides 8 tabs. The cost is 140 px of width per extra column. **Recorded as an OPTION, not decided (Ken, 2026-11-26)**: whether to build it depends on how much Switch Control matters, which the SLPs have been asked (see below). Still open after this: a tab whose content is longer than the panel has the same problem.
  8. **Two sets of keys from one switch interface (Ken's idea, 2026-12-04).** **RUN 2026-12-04, AND IT FAILED WITH KEYS (Ken's results are in `Documents/Conversant AAC Switch Control Key Modes Test Plan.docx`, Parts A and B).** With Switch Control off the keys reached Conversant; with it on, none did, assigned or not, in the installed app and in a Safari tab. So Parts C to E are not worth running with keys. iPad 10, iPadOS 27; Apple's Notes app behaved the same way, so it is the iPad, not Conversant or Safari. **Mouse buttons (Ken, 2026-12-04):** with Switch Control OFF, the board's clicks sent him to the Home Screen, because the board never moves the pointer; a real mouse with its pointer over Conversant worked as both switches. **CHECKED 2026-12-04: WITH SWITCH CONTROL ON, CONVERSANT GETS MOUSE CLICKS** (USB mouse receiver, pointer over Conversant, Switch Control's highlight on a button; "External switch not found" was only a notice). **So the idea lives, with clicks instead of keys:** the board sends Switch Control's keys in its first mode, and in its Conversant mode moves the pointer to the middle of the screen and sends left and right clicks. **Still to find out:** (a) that a click never also acts as a Switch Control press (Switch Control's highlight should not move or select); (b) whether the board can move the iPad's pointer to a reliable spot (pin it to a corner, then move a set distance; the iPad speeds pointer moves up, so test it); (c) whether the pointer stays put while the iPad is idle or Switch Control scans. **BUILT 2026-12-05: `hardware/trrs-trinkey/`** (code.py, config.py, README.md with Ken's steps, and check.py, which runs the board code on a computer with stand-in hardware: 17 checks pass, and 5 fail on the original code). Two modes: blue = Switch Control (Select A, Move B), green = Conversant (Select right click, Move middle click, pointer parked on entry). Select acts on release and only after a short press; a hold sends nothing. An unknown button name presses nothing (the original fell back to a left click). **WORKS ON KEN'S iPAD (2026-12-05):** with Switch Control on, Move and Select scan and choose in Conversant after the hold; the starting distance (600 right, 420 down) put the pointer well inside Conversant. The first version ran out of memory on the board and the second opened Notification Center by pushing the pointer up into the corner; both fixed. **Still to try:** (1) hold Select again to go back to blue, and check Switch Control gets the switches; (2) whether the pointer stays put through a long session, Switch Control scanning, and the iPad sleeping and waking; (3) whether the board keeps its mode when the iPad sleeps (if it goes back to blue, the user holds Select after waking); (4) a one-switch setup (one switch can't both scan Switch Control and change mode with holds unless Switch Control's Long Press is off); (4b) **a three-switch setup (Ken, 2026-12-05)**: Conversant supports a third switch (move back), but with Switch Control on it has to be a mouse button, and the board avoids the left one (a left click is an ordinary tap when switch access is off or the pointer is not over Conversant). Candidates: the back and forward mouse buttons (buttons 4 and 5; Conversant's "Set" takes any button). Unknown: whether the iPad passes them to Conversant, whether Safari treats them as going back a page, and whether the board can send them. A mouse with side buttons answers the first two ("Set" beside switch 3, then the "Last press" line). Three switches also need the three-switch splitter, not the two-socket one. If none of this works, the fallback is a left click for the third switch, accepting the risk above (Ken's call); (5) Part F of the test plan. Then decide whether this goes in the iPad User Manual and how a user gets the board set up. **All of these, plus the 0.15.40 touch check, are in `Documents/Conversant AAC Switch Interface Test Plan.docx` (2026-12-05), Parts A to F; one switch is left out until it is worked out.** **Use the right and middle buttons, never the left (Ken, 2026-12-05).** Checked in the code: while "Use switches" and "Mouse buttons also act as switches" are on, Conversant stops every mouse click, so a left click never presses the button under the pointer. But with switch access off, or with the pointer outside Conversant, a left click is an ordinary tap and could speak something. A right or middle click never presses a button. So the board sends middle for switch 1 (set it with "Set" beside switch 1) and right for switch 2. (a2) **The iPad does pass a middle click to Conversant (Ken, 2026-12-05: a mouse wheel press, set as switch 1, named on the "Last press" line).** **Scanning with middle and right works with Switch Control on (Ken, 2026-12-05), and a click does not move or select with Switch Control's highlight.** **Where the pointer is (Ken, 2026-12-05):** whenever a mouse or the board is plugged in, the iPad puts the pointer in the TOP-LEFT corner, over the status bar, and a click there opens Notification Center (it looks like the Lock Screen and needed the passcode to get back). That is why the board's clicks seemed to lock the iPad. Pushing the pointer hard against every edge opened nothing, inside and outside Conversant. **So the board's move:** the first time it enters Conversant mode after getting power, move the pointer right and down a set distance to about the middle, with no click until it has arrived; after that leave it, since nothing else moves it. **NOT a push into the corner first:** the board's push up into the top-left corner opened Notification Center (looked like the Lock Screen) on 2026-12-05, although Ken pushing a mouse against the edges by hand had opened nothing. Use many small steady moves, because the iPad speeds the pointer up on fast moves and the distance would vary. Part F (item 9) does not depend on any of this and is still to run. *The idea as first recorded:* Switch Control stays on. An Adafruit TRRS Trinkey (https://www.adafruit.com/product/5954, set up at https://loretod.github.io/TRRS-Configurator/) sends one pair of keys for Switch Control and, after a long hold of the Select switch, a different pair that only Conversant uses. A second long hold goes back. This would also answer how a user gets out of Conversant. **Read from the board's code:** it starts in its first mode whenever it gets power, so that must be the Switch Control one; a long hold still sends Select once, at the moment of the press, in the mode being left; the hold time can be set. **Nothing Apple publishes answers these, so Ken tests them:** (a) with Switch Control on, do keys not assigned to it reach Conversant (Settings > Switch Access, the "Last press" line); (b) does Switch Control's highlight stay out of the way; (c) does the board go back to its first mode when the iPad sleeps. If (a) works, change the board's code so a long hold sends no Select, and perhaps so that going back also sends a key assigned to Home in Switch Control. **Scanning style in Switch Control (Ken, 2026-12-04):** recommend manual scanning with two switches, so nothing moves while Conversant is in use. A one-switch user needs automatic scanning; set Loops to its lowest number, so the highlight hides soon after the keys change. Also test: whether a still highlight in manual scanning ever hides, and that nothing is selected by Switch Control while its keys are not being sent (avoid its "Single Switch Step Scanning", which selects an item when no press comes). With one switch, Conversant must use automatic scanning too, since inverse and hold to move both use a long hold.
  9. **Try Switch Control's "Focused Item After Tap" setting (found 2026-12-04, not tried).** Apple describes it as choosing whether scanning resumes at the item tapped or from the beginning. That is Ken's 2026-11-26 complaint that the highlight goes back to the start of the page after every selection. If it helps, the press counts in the Switch Control Comparison draft need redoing.
- **Decided (Ken, 2026-11-18):** keyboard (Tab) and screen-reader order are low priority; useless stops for switch users are not. One order shared by Switch Control, Tab and screen readers; change the page order only for a specific order Ken wants.
- **The full record of what was measured** is in CLAUDE.md, "Apple Switch Control with Conversant".
- **Ken's verdict (2026-11-26): Switch Control's handling of Conversant is "terrible", and he has asked the SLPs to comment on how critical it is.** Besides the full cycle before it notices a new screen, it stops on every block of text that does nothing (very likely not in any tab order), and after every selection the highlight jumps back to the start of the page, so the user must select their way back into the group they were in. His estimate: over half of all switch presses are extraneous. **Press count, estimated 2026-11-26** (two switches; Conversant's figures from its scanning rules and the iPad screen at 1180 x 763; Switch Control's from Ken's recording of the test page, with guesses named): a 10-turn conversation (6 response options, 3 Express phrases, 1 "Ask them to repeat") takes about 54 presses with Conversant's scanning, about 75 with Switch Control's Group Items on (about 105 if new options need the full-cycle lag), and about 180 with Group Items off. Switch Control is cheaper for Command Bar buttons and Settings, because it returns to the top, where the Command Bar is; Conversant puts the Command Bar last. Written up for the SLPs in `Documents/Conversant AAC Switch Control Comparison (draft for SLP review).docx` (and PDF). Until the SLPs answer, the November 18 priority (working well with Switch Control ahead of Conversant's own scanning) is in question, not reversed.
- **Why not now:** waiting on the SLPs' answer, Ken's test (item 3), and Apple's case (item 1).

### Apple Switch Control on a Mac: could not reach Conversant
- **Priority: low.**
- **Raised 2026-11-19 (Ken, MacBook Air, USB switch interface sending Tab and Enter).** He could not get Switch Control to scan Conversant's window and stopped for now. What was found is in CLAUDE.md, "Apple Switch Control on a Mac".
- **Open, in order:**
  1. **Get the scan past Conversant's title bar into the page.** The scan reaches only the title bar's buttons, then returns to the Home panel, so the page itself is probably not being offered to Switch Control. Try, in order: the same page in Safari (if Safari's content is scanned, the problem is the browser Conversant was installed with); in Chrome or Edge, `chrome://accessibility` (or `edge://accessibility`) and turn on the page-reading options, since these browsers build the page's list of controls only when they detect assistive software; a simple app such as TextEdit, to confirm the scan reaches window content at all.
  2. **A switch-only way to turn Switch Control off and on**: try Siri, a Shortcuts action, and the panel's X in pointer mode. (A mouse works alongside Switch Control, so a helper can always turn it off.)
  3. **The Mac instructions** (in the Windows/computer manual or a Mac note) should say: letter and number keys are refused as switches, so the interface needs a mode sending keys like Tab, Enter or Space, and Conversant's Switch keys must match; Switch Control has no shortcut to toggle it, but a mouse still works while it is on.
- **Why not now:** Ken has put it down; Mac is not a beta platform, and (Ken, 2026-11-19) it is not known how important switch access on a laptop is at all. Settle that before more work here.

### Android tablet: Conversant's own switches went dead after switch 1 was held down
- **Priority: low.**
- **Raised 2026-11-21 (Ken, Android tablet, Conversant's own scanning, Android Switch Access off).** Holding switch 1 raced the highlight at first, then nothing responded: switches, mouse clicks or touch, and the highlight stayed put. After closing and reopening the app it was the same on the start screen (Start highlighted, switches 1 and 2 doing nothing), and the start screen's report link did not respond either.
- **Not reproduced:** in a desktop browser and in one set up like the tablet (touch screen, Android browser name, the folder warning showing, a processor slowed six times), holding switch 1 raced and stopped cleanly with every scanning method, including inside Settings, and Start worked by switch. The cause is not known.
- **Built 2026-11-21:** a switch whose release never arrives is let go (pressed again, its key stops repeating, the app loses focus or is hidden, the browser cancels a mouse press); a failure in one scan step no longer stops the scan; and the problem report lists the recent switch presses and what each did, for this session and the one before it.
- **Decided and built the same day (Ken):** touch works alongside the switches until switch access is finished ("That 'rule' has to wait for switch support to be comprehensive and not error prone"); "Switches not working? Turn switch access off" on the start screen, asking first; and, for when touch blocking returns, the report link and that link keep taking touch and an ignored touch shows a note saying touch is off. Details in CLAUDE.md, under switch access.
- **What is wanted:** **Ken repeats it on the Android tablet** (after a release, since the tablet runs the published app), **then taps the report link and sends the report.** Its "SWITCH PRESSES" section says whether presses still arrived and why they were ignored, or stopped arriving at all. Also worth noting: whether the switch interface's light or mode changed after the long hold, and whether the switch still types in another app.
- **Why not now:** the cause needs the report from the device.

### Video: creating an Anthropic account and copying the API key
- **Priority: medium.** Before public release.
- **Raised 2026-11-17 (Ken).** For users outside the beta, who get no key from us. Video 1.3 "Adding Your AI Key" starts from a key already in hand.
- **What it covers:** sign up at the Anthropic Console, verify the email, add credit (the API is pay-as-you-go and needs credit before a key works), create an API key, copy it, and where it goes next (1.3). Say plainly that Conversant never sees the password or the credit card; only the key is pasted into Conversant.
- **How it is made:** a picture video (`pictures: true`) from Ken's screenshots, like the install videos, because the program cannot sign up for an account. Goes at the END of Getting started (1.8), since published video numbers never change. Narration must not name positions on the screen.
- **Needs from Ken:** one screenshot per step, taken while signing up with a fresh email address on a computer, at full size (not resized), saved to `Videos/hand-captured screenshots/Anthropic/` and numbered in order. Claude blurs the email address, the card details and the key. A note of anything that surprised him along the way.
- **Why not now:** waiting for the screenshots.

### Video: setting up an Azure speech account and copying the key and region
- **Priority: medium.** Before public release.
- **Raised 2026-11-17 (Ken).** Azure is the recommended speech service after the beta.
- **What it covers:** sign up for Azure pay-as-you-go (never the free trial, which switches off the free speech service after 30 days), create the free (F0) speech service through the pre-filled link in `setup/azure-speech-free-LINK.txt`, copy Key 1 and the region, and paste both into Settings > Speech. Same promise: Conversant never sees the password or credit card.
- **How it is made:** a picture video from Ken's screenshots, at the end of Getting started (1.9). **Decided (Ken, 2026-11-17): it uses the pre-filled "create my free speech service" link**, not the regular Azure screens.
- **Needs from Ken:** the same kind of screenshots, in `Videos/hand-captured screenshots/Azure/`, from a brand-new Microsoft account.
- **Why not now:** waiting for the screenshots.

### iPad Switch Control (Apple's own scanning) lands on the wrong things in Conversant
- **Priority: medium.**
- **Raised 2026-11-17 (Ken, trying it on his iPad):** the highlight often went to areas of a different screen, picked out explanatory text, or could not leave an area. Matters for switch users who already rely on Switch Control for their switches.
- **Found so far on a computer (2026-11-17), not yet on an iPad:** with "In my own words" open, the "New 4" button is hidden behind the text box but still reachable; on the Express Panel and Keyboard tab of Settings, the Express Panel shown beside the tab sits over the lower tab names. Tab descriptions and headings are plain text, which Switch Control may treat as items.
- **Why not now:** the iPad behavior cannot be seen from this computer; waiting for Ken to say which screens it happened on, and for his choice of direction.

### Overhearing a conversation between others: the app acts as if it is being spoken to
- **Priority: medium.**
- **Raised 2026-12-05, from a tester's problem report.** His wife was on a speakerphone call with their daughter; he wanted to join in. "Conversant is picking up both of them into one long sentence. Can't really jump into the conversation using the app." In 52 seconds: one partner turn holding everything both of them said, 13 pauses, 13 requests to the AI, and 6 sets of suggestions replaced before he could use one. The app also spoke a holding phrase ("I'm working on that.") into their call, because holding phrases assume the user owes a reply.
- **Built 2026-12-07 (Ken: "write it up and implement it"): a "Just listening" button** for the Context band. The decision and how it works are in CLAUDE.md, "Just listening". Offered to the tester as something to try.
- **Done 2026-12-07 (Ken: "Yes, stop them"):** a holding phrase played about 10 seconds after the user turned Listen off, in both of that day's reports. Turning Listen off now ends the holding phrases for that turn.
- **Still to do:**
  1. **Hear from the tester whether it helps**, and whether 8 seconds is right in a lively conversation (the setting offers 4 to 15).
  2. **Not checked with the real AI:** whether the join-in wording gives good options for an overheard conversation. Only a stand-in AI was used. Worth a live run with the tester's speakerphone transcript before anyone else is offered it.
  3. **Done 2026-12-07 ("sync docs"):** the three User Manuals and six design documents describe it.
  4. **Not built: the AI noting whether the user seems to be addressed**, recorded only, to learn whether it could ever switch the holding phrases by itself.
  5. **A video scene (Ken, 2026-12-07):** add a short scene to the existing video "Telling Conversant Who, Where and How You Feel" rather than making a new video: two people talking to each other, the user taps "Just listening", then joins in. Its address stays the same, so the course order and the manual links don't change; "sync videos" regenerates it. Record the AI's join-in options from a real run first, so the video shows answers the app actually produces. Make a separate video only if it turns out to be used often.
- **Why not now:** items 1 and 2 wait on the tester; 4 and 5 wait on 1 (the default and the wording may change once he has tried it, and a published video can't be taken back).

### A tester's iPad heard the other person only up close
- **Priority: low.**
- **Raised:** 2026-11-13. The whole history (measurements, reports, decisions, next steps) is in the private tester notes, `Other/Beta Testing/Tester notes/`, because this file is public (moved 2026-12-03).
- **What is wanted:** read the tester's first report from their other iPad, then decide whether to lower the speech gate's 0.004 minimum in a very quiet room. Ken said "not yet" on 2026-11-23.
- **The other iPad's report arrived 2026-12-05, and it heard her.** Two reports seven minutes apart, same speaker in the same place (about 6 feet in front, a little to the right): the beta iPad's loudest sound was 0.017 and 1 piece of speech came back; the other iPad's loudest was 0.140 (about 8 times louder) and 46 pieces came back. The beta iPad also lost its audio five times in eight minutes and reloaded the app twice. So the cause is the beta iPad (its iPadOS beta or the iPad itself), not Conversant's hearing.
- **Why not now:** nothing to build for this tester; the speech-gate question is moot on the iPad that works. Close this entry once a second report from the working iPad confirms it.
- **Also untried (2026-12-05, the tester asked):** an external microphone, such as a wireless clip-on whose receiver plugs into the iPad's USB-C port. Conversant asks for no particular microphone, so it should hear through whatever the iPad is using. Check two things when someone tries it: that Conversant's voice still comes out of the iPad's speaker (some receivers also take the iPad's sound), and what the problem report's `levels:` line shows.

### iPad listening: check the November 13 fixes on a real iPad
- **Priority: medium.**
- **Raised:** 2026-11-13 - the bug hunt of 0.15.2 to 0.15.8 found eight problems in how the microphone closes and reopens around the app's own speech (iPad, paid hearing), plus smaller items. **All were fixed the same day in the 0.15.9 dev build (Ken: "fix all eight")**, with tests in `tests/ipad-listening.test.mjs` and `tests/vad.test.mjs`, each checked to fail on the code from before the fixes. The old entry "iPad listening: fix the problems found in the November 13 changes" and its findings folder are deleted because the work is done. The tests use a pretend microphone, so these questions about the real device remain.
- **What is wanted:** on Ken's iPad, with a paid service hearing:
  1. How long the iPad takes to hand the microphone back after a holding phrase. It decides how often the fixed problems 1, 3 and 5 would have struck, and how long the partner goes unheard after each phrase. **First answer, from Ken's 0.15.9 problem report (2026-11-13, Deepgram):** each holding phrase closed the microphone for about 3 seconds: the phrase itself, then about a second and a half before the microphone was back. The report gives times only to the second, so this is rough.
  2. What the iPad does with a microphone request when Conversant goes to the background: finish it, hold it, or refuse it. Both outcomes are now handled; this says which one users meet.
  3. Whether the iPad refuses a microphone request made just after Conversant sets its audio to "playback".
  4. What stops the listening audio by itself (a phone call, Siri, an alarm, the lock screen, another app's sound) and whether it starts again on its own. A reply tap now wakes it, as well as Start and Listen.
  5. Whether reopening the microphone after every holding phrase ever brings back the permission question, on other iPads or iOS versions.
  6. Real quiet voices against the speech bar: a tester's reports (the `levels:` line).
  7. AirPods or another Bluetooth headset connected partway through a session.
  8. That nothing else changed: Listen, holding phrases, Ask them to repeat, Hold on, End conversation, and leaving and coming back all sound and light up as before.
- **Left alone on purpose, so they are not mistaken for fixed:**
  - **The first listening of a session** (after Start, or after changing the hearing service) has no earlier room level to start from, so a quiet partner who is already talking steadily can still be missed for the first second. Every later reopen remembers the room.
  - **With Deepgram,** the last fraction of a second still on its way when the microphone closes for speech is not recovered. The findings called this optional; it would mean keeping the connection open briefly after the microphone closes.
  - **A trip to the home screen** still throws away an Azure, Google Cloud or ElevenLabs sentence that is being transcribed at that moment: the same cause as problem 3, at a different moment, and not part of the findings. The fix would be to use the new "pause" for that trip as well.
- **Why not now:** needs the device; nothing here can be checked on a computer. The three items left alone each need Ken's go-ahead before they are worth building.

### "Press again": rethink the cue for other languages and for users who do not read
- **Priority: low.**
- **Raised:** 2026-11-13 - Ken, approving the "Press again" tag on a button waiting for its second tap or press (End conversation and "Don't save" always; any button with "Two taps" chosen).
- **What is wanted:** decide whether words are still the right cue when (a) other languages arrive, where the same idea can take many more characters and the tag may not fit over a small button, and (b) the app serves users with lower literacy, who cannot read it. Alternatives to weigh: changing the button's background color while it waits, or a flashing or pulsing background. Caution on the second: the Listen button already pulses, and there it means the microphone is on, so a pulse here would give one look two meanings.
- **Why not now:** the app is English-only and its users must be able to read. Revisit with the Spanish work or the lower-literacy work, whichever comes first.

### Switch access: bring back the first-launch question when switch access is claimed
- **Priority: low.**
- **Raised:** 2026-11-21 - Ken hid the Start screen's "How will you use Conversant?" question (Direct select, One switch, Two switches, Three switches) because switch access is not ready to claim, and asked that it come back when it is.
- **What is wanted:** when switch access is officially supported, set `ASK_ACCESS_ON_FIRST_LAUNCH` to true in `app/js/app.js`. In the same pass: take "(in progress)" off the Switch Access tab in Settings, take `?ask-access` back out of `scripts/switch-access/browser-check.mjs` (it can stay, but is no longer needed), put back the paragraph about the question at the end of section 3.1 in each of the three User Manuals (taken out November 21 2026: "The first time you open Conversant on a device, it asks “How will you use Conversant?” Tap “Direct select”..."; the full text is in the Doc Backups copies of that date), and check the Switch Device Test Plan still describes the question.
- **Guard:** `tests/switch-settings.test.mjs` fails if the Switch Access tab stops saying "in progress" while the question is still hidden, so claiming support without bringing it back breaks the build.
- **Touch blocking comes back at the same moment (Ken, 2026-11-21):** "touch does nothing while switch access is on" waits until switch access is finished and reliable. Set `BLOCK_TOUCH_WITH_SWITCHES` to true in `app/js/switch-access.js`; the same test fails until it is. Then check what the User Manuals and the switch documents say about touch.
- **Why not now:** switch access is still being tried; the beta accepts only direct select users.

### Switch access: what the first build did not check
- **Priority: low.**
- **Raised:** 2026-11-12 - built from the Switch Access Design ("implement the design").
- **What is wanted:** browser checks (in `scripts/switch-access/browser-check.mjs`) for inverse scanning, hold to move, acting on release, the Leave outline in Settings, a drop-down opened as a list, and a newer set of options held while the highlight is inside the options; then the device checks. The three prototypes still show Leave buttons in Settings, where the app now uses the outline (Design section 3.2).
- **Why not now:** the core path is checked end to end (45 checks); these are variations, and the device checks need switch hardware.

### Switch access: device questions the switches cannot answer
- **Priority: low.**
- **Raised:** 2026-11-15 - Ken, on an iPad with keyboard-emulation switches: Safari's microphone question sits outside the switch scan, so "Allow" cannot be chosen. The data folder has the same problem, and on Android it comes back every launch.
- **Built 2026-11-15:** with switch access on, Listen warns first (once a session) when the microphone is not yet allowed; the start screen warns when pressing Start will make the device ask for the data folder; the folder-choice card says a helper must use the folder window. All three User Manuals say which questions need a helper. Not run in a browser: the start-screen folder warning, which needs a real remembered folder (Android).
- **Measured 2026-11-15 (Ken, iPad 10, 0.15.11, problem report):** allowing the microphone for the site in Safari does NOT reach the Home Screen app, which still asks. Consistent with the two being separate storage silos.
- **Measured 2026-11-15 (Ken):** allowing the microphone at the PROMPT in a Safari tab, and THEN adding the app to the Home Screen, carries the permission into the installed app. The iPad manual's install steps (3.1) now say to do it in that order, and the switch-access note says the question then won't come up.
- **Confirmed 2026-11-15 (Ken):** the carried-over permission survives fully closing and reopening the Home Screen app.
- **Confirmed 2026-11-17 (Ken):** setting Microphone to Allow in Safari's Website Settings, without ever tapping Start, then adding the app, also carries over. The iPad manual (3.1) and video 1.2 (iPad) now teach this route, and say not to tap Start in Safari when installing.
- **What is wanted:** Decide what Android switch users are told: a helper at every launch, or no data folder.
- **Why not now:** it is Ken's call, and switch access is not offered to beta testers yet.

### Switch access: run the device test plan
- **Priority: medium.**
- **Raised:** 2026-11-12 - Ken, reviewing the Switch Access Design: "Need a test plan for all the devices to ensure that all the outstanding questions and decisions are tested and answered." **Plan written 2026-11-13:** `Documents/Conversant AAC Switch Access Device Test Plan.docx` (Parts A to H; iPad in Safari and installed, Android tablet; a Chromebook and a MacBook are not tested separately because both run Chrome like the PC).
- **What is wanted:** Ken runs it with a real switch interface and sends back the filled-in Result column. The steps marked "Record" decide: whether "Act on release" (and inverse, hold to move, a long "ignore presses shorter than") can start sound on an iPad (Design issue 3; if not, gray it out there); whether presses reach Conversant with iPad Switch Control or Android Switch Access on (issue 2); whether a switch user is stuck at the browser's microphone or folder prompt; whether Android treats a mouse's right button as Back; and whether the iPad sends a middle mouse button.
- **Why not now:** it needs the devices, a switch interface, a keyboard and a mouse in hand.

### See which settings testers actually use
- **Priority: low.**
- **Raised:** 2026-11-12 - Ken, reviewing the Switch Access Design: "How can we report on whether particular settings - any setting in the Settings panel - are getting used or not?"
- **What exists:** each weekly report already carries the tester's full settings (keys left out, lists as counts) whenever they change, so the data is arriving in the Sheet.
- **What is wanted:** teach "evaluate beta" to list, per tester, every setting that differs from its starting value, and count across testers how many changed each one. For switch access, compare against the starting values for that number of switches. Limits to state in its output: it shows where settings ended up, not what a tester tried and put back, and a setting left at its default may be a deliberate choice.
- **Why not now:** nothing is broken, and it is most useful once switch access is built and testers have had time to change things.

### Question sessions: nothing checks the total size of a topic's documents
- **Priority: low.**
- **Raised:** 2026-11-09 - Ken asked how much material a topic can hold. Each document is capped at about 65,000 words (400,000 characters) and a topic at 20 documents, but nothing adds them up. Twenty long documents (about 1.3 million words) would be more than the AI can read in one request (about a million tokens, roughly 700,000 words), and every question would fail with an ordinary "couldn't get answers" error rather than saying why.
- **What is wanted:** a check on the topic's form that adds up the words in the documents checked, says when the total is too large, and ideally shows the running total so a presenter can see how much each question sends. Also measure the wait and the cost at about 30,000-50,000 words, which is beyond the 22,000 words tested.
- **Test where answers slow down or get worse (Ken, 2026-11-27):** run the question-session test (`scripts/qa-session-eval/`) with the same questions against growing amounts of material, for example 22,000 (today's tested set), 50,000, 100,000, 200,000 and 400,000 words, adding unrelated material as well as related. At each size record the wait for four answers, the cost per set, and the answer quality (wrong facts, facts missed, details pulled in from the wrong document). Do it for both in-depth topics (question sessions) and brief topics (everyday options, where the 3-second target makes the ceiling lower). The result sets the warning level for the check above. The 100,000-word row of the cost table in the Question Sessions Design document ("about 2 to 3 cents, and noticeably slower") is an estimate until this is run.
- **Why not now:** realistic sets (a paper, a web page, a pamphlet, some notes) are a small fraction of the ceiling. Ken asked about the limits, not for a change.

### Spacing in millimeters and Save keyguard design: manuals, video, real tablets
- **Priority: low.**
- **Raised:** 2026-11-27 - built the same day: "Your tablet" on the Keyguard Design tab, a millimeter reading under the four spacing sliders, a credit-card measurement for unlisted tablets, the layout-border circles made truly 10 mm, and "Save keyguard design", which writes a file the keyguard designer opens directly and replaces Generate Screen Openings, the layout file, and the Title Bar Height and Device make and model boxes. The tablet list comes from the keyguard designer (`scripts/make-tablet-table.mjs`, trigger "update tablet list"); the designer's defaults from `scripts/keyguard-design/make-defaults.mjs`; `scripts/keyguard-design/check-in-designer.mjs` (trigger "check keyguard design") runs sample designs through OpenSCAD.
- **What is wanted:** (1) DONE November 27 2026 ("sync docs"): the three User Manuals describe all of it. (2) DONE November 27 2026 ("sync videos"): video 4.6 re-made and published. (3) Try it on an iPad, a Surface and an Android tablet: does "This screen matches" appear for the right model, does a ruler agree with the readings, and do the openings in a saved design line up in the designer? Android is the least certain, because some browsers there report a screen size that is a few pixels off.
- **Why not now:** the device check needs the tablets in hand.

### Switch prototypes: looks to carry into the app
- **Priority: low.**
- **Raised:** 2026-11-10 - Ken: changes to the look made in the switch prototypes become part of the app's UI, not only for switch scanning (rule in CLAUDE.md, switch access section).
- **What is wanted, so far:** (1) the selected Settings tab gets the dark fill and white bold text (today it is a pale blue tint, `.settings-tab.active` in styles.css); (2) an open Settings section's heading gets the same dark fill (the `details[open] > summary` rules); (3) **not a setting (Ken, 2026-11-10):** when switch access is on, every list in Settings with Move up, Move down and Delete (the Express Panel bands, the Commands lists, any other list editor) puts those buttons, and every other button that acts on one item (for a phrase, "Insert: Their name" and "Insert: Time of day"), on each row, under the item (the "Add" buttons stay in the toolbar and add to the end of the list); with switch access off the app keeps today's toolbar above the list. Switch users always want the row, since the scan stays with an item after it moves. Each row is its own group, so it gets a "Leave" stop when leaving uses one. Shown in the Settings prototype (Ken, 2026-11-10: for switch access the row may be better, since the scan doesn't have to come back round to the toolbar). The app moved them into a fixed toolbar so a finger or pointer doesn't have to follow the phrase as it moves up or down. With a switch that doesn't apply: after a move, the scan stays on the moved phrase's own Move button. On a narrow screen the buttons wrap onto a second line under the phrase, which is how the Settings prototype shows them. Add to this list as the prototypes settle more.
- **Drop-down lists are already covered and need no change (Ken, 2026-11-10):** his concern was that opening a list leaves no reminder of the last choice, and each device's own list already marks the current value (check mark on iPad and Mac, filled dot on Android, highlight on Windows). Device differences are fine, since users rarely move between devices. The dark fill applies only where the app draws its own list, as switch scanning would.
- **Check on each device (Ken asked, 2026-11-10):** open a Settings drop-down in the app on Windows (Chrome or Edge), iPad, Android and Mac, and confirm the current value is visibly marked when the list opens. The marking described above is from memory, not tested; Windows is the least certain. If a device does not mark it, put the drop-down item back on this list.
- **To settle when building:** the dark fill needs a named color token with a value in all seven color schemes and contrast checks (UI Layout Rule 23 and `tests/theme.test.mjs`).
- **Why not now:** Ken asked for it to be noted. The switch prototypes are still changing, so carrying looks over one at a time would mean redoing them.

### Switch access: try the prototype with the therapists, then settle section 10
- **Priority: medium.**
- **Raised:** 2026-11-03 - Ken asked for research and a proposal on switch control. **Reviewed 2026-11-09:** Ken's 28 comments were acted on (scanning by regions in his order, Reframe buttons in place of "topic buttons", "direction buttons" folded into goals, numbered sources) and he asked for a web page prototype, now `prototypes/switch-access.html` (left mouse button = switch 1, right = switch 2; eight examples plus settings).
- **What is wanted:** (1) Ken and the therapists try the prototype; (2) Ken settles the seven decisions in section 10 (the seventh, added 2026-11-09, is whether switch access gets a separate layout drawn in scan order, section 4.3) of `Documents/Conversant AAC Switch Access Proposal.docx`, three of which (how to leave a region, holding new options, Reframe buttons) the prototype is meant to inform; (3) the device checks in section 8, which need to know which switches and interfaces are on hand; (4) Ken suggested recognizing the partner's voice sooner for switch users, who otherwise scan to the partner button in every conversation.
- **Review findings:** a separate review found sixteen problems on 2026-11-09; all were fixed the same day in the proposal and the prototype (section 12 records each). New design questions they raised now sit in the proposal: forgiving a late press, "Pause", and a separate gap between holding phrases for switch users.
- **Settings prototype:** `prototypes/switch-access-settings.html` (2026-11-09) scans six real Settings tabs in plain page order or grouped, with seven timed tasks. On the website at https://volksswitch.org/index.php/conversant-switch-access-settings-prototype/ (2026-11-09).
- **How the therapists get the prototype:** by email, and on the website at https://volksswitch.org/index.php/conversant-switch-access-prototype/ (2026-11-09). After changing the prototype, run `python scripts/wordpress/publish-switch-prototype.py --apply` to update the page.
- **Switch behaviors Ken raised 2026-11-12, still to decide or try in the prototypes:** (1+2, one method) hold to move, let go to stop, tap to choose, as a third one-switch method beside automatic and inverse; needs a setting for where a tap ends and a hold begins. (4) a separate speed while held, and in two-switch step scanning holding the move switch repeats the step at that speed. (5) three switches: forward, back, choose (back at a group's first stop leaves the group); keyboard keys 1, 2, 3 as switches in all three prototypes. (3) "one line, no groups" is decided (CLAUDE.md switch section). **Now in all three prototypes (2026-11-12)** for Ken and the therapists to try. **Still to do:** Ken's verdict on each, then the proposal (sections 3.2 and 8; the conversation prototype now has ten examples, the proposal says seven) and the app.
- **User documentation (Ken, 2026-11-10):** when switch access is built, the User Manuals need clear descriptions with examples of the four stray and mistimed press settings (act on press or release; ignore presses held for less than; ignore repeated presses within; act on the previous stop). The first version is in section 3.6 of the proposal; start from it. **Also (Ken, 2026-11-12):** list the starting switch keys (Space or 1, Enter or 2, and 3), because the user sets up their switch interface's keys before launching Conversant; and say that touch does nothing while switch access is on, so a supporter helps with a mouse or keyboard used as switches.
- **Why not now:** nothing is built until the decisions are made and face-to-face conversation is reliable (the proposal's recommendation). Decisions go in `CLAUDE.md` once made.

### Stale statements found while writing the FAQ
- **Priority: high.**
- **Raised:** 2026-11-03 - while checking the FAQ against the documents. Ken asked for these to stay on the list. The FAQ already avoids each of them, but the published pages still say them.
- **What is wanted:**
  1. *(Done: OpenAI and the one-copy item were gone by November 23 2026. On December 7 2026 the page was checked against the app and updated: "Backup settings" in place of Export, "New 4", the iPad microphone being off while the app speaks, "Just listening", iPadOS 26 for saving, Bluetooth speakers, and no more "the beta has only just started".)*
  2. *(Done November 8 2026: Private by Design now names the speech services.)*
  3. *(Done December 19 2026: the old Keeping Costs Down web page, unlinked since August, was moved to the WordPress trash with the two August copies of the User Manuals. The Keeping Costs Down document on the documents page is synced.)*
  4. **Cost wording:** (Home page and Product Overview fixed December 19 2026, At a Glance December 21 2026.) the home page, At a Glance and the Product Overview say a fraction of a cent per reply. The September 30 2026 measurement was about half a cent per set of options, and one turn can write several sets. The FAQ uses the measured figure.
  5. **Staying with text is now a hypothesis (Ken, November 3 2026):** (Product Overview fixed December 19 2026; the Staying With Text draft remains.) the Product Overview roadmap promises symbol support, and the Staying With Text draft says we plan to get there without symbols. Both should say the question is open and will be tested.
  6. *(Done December 19 2026: the home page and the Product Overview both say "no license fee", with the credit requirement.)* the home page and Product Overview say "no license", meaning no fee. Now that the code has an Apache 2.0 license, that should read "no license fee". The home page's "anyone is welcome to take it and build on it" could also mention the credit requirement.
  7. *(Done December 19 2026: all four places now say "In My Own Words".)* Original note: the heading, the paragraph under it, the feature list and the glossary still say "In your own words"; the app's button says "In my own words". (Items for the connection-drop sentence, picked replies, "first option" and not-ranked options were made November 8 2026; see DOC-SYNC.)
- **Checked December 7 2026:** items 4 to 7 are still in the Product Overview ("a small fraction of a cent per exchange", "No license", symbol support on the roadmap, "In Your Own Words"). Item 3 is the Keeping Costs Down web page, not checked.
- **Why not now:** Ken asked for them to be listed. Each changes a published page, and they fit the next "sync docs" pass.

### Question sessions after a talk: open items from the November 8-9 2026 tests
- **Priority: medium.** Before ATIA (January 2027).
- **Raised:** 2026-11-08 - Ken's comments on the October 11 question-session test, and the re-run (`scripts/qa-session-eval/2026-11-08/`).
- **What is wanted:**
  1. **Pronouns: DECIDED (Ken, 2026-11-09)** - an answer had said "a profile I've built about myself, my people, and my places", assuming the presenter uses Conversant. Ken doesn't, and the app can't tell from the material. Each talk carries a short note on how the presenter relates to the material; "I" only in that role, everyone the material describes in the third person, and with no note the presenter is assumed not to be one of them. Tested on four questions; recorded in CLAUDE.md and the design document (4.7).
  2. **Eight-card setting: DECIDED (Ken, 2026-11-08)** - always four; showing only the short label is suggested, and the user's own setting decides. Recorded in CLAUDE.md.
  3. **Tagline emphasis: SETTLED, nothing to build (Ken, 2026-11-09).** It is Ken's own phrase, not a typical user's, so it goes in his own "Words the voice gets wrong" list: "as the user, not for them" -> "AS the user, not FOR them" (checked to change only that phrase). Capitals stress a word on Deepgram; check by ear on the voice used at ATIA. Original note: Ken wants "as" and "for" stressed when the project's tagline ("speak as the user, not for them") is spoken - only in that phrase; everywhere else would be laughable (Ken). The paid voices can stress a word (Deepgram measurably stresses capitals; Azure takes emphasis markup); the device's own voices cannot.
  4. **Check answers after they are written: DECIDED and built (Ken, 2026-11-09)** - word check, then a rewrite of a flagged answer in the background; see CLAUDE.md. Earlier note: told plainly that self-commentary is formal and self-important, the AI stopped it, but runs vary (one run still flagged "client" as unclear after being told not to, and on November 9 a few answers said "I'll be careful here" and "I'd say plainly"). The mode needs a check after the answer is written, not only instructions. `scripts/qa-session-eval/british-check.mjs` is the start of one.
  5. **Clarifying buttons: DECIDED and built (Ken, 2026-11-09)** - at the end of the Flex band, for that question only; a tap reopens the microphone and the explanation is answered with the original question. Recorded in CLAUDE.md.
  6. **Source-material library (Ken, 2026-11-09):** one folder of documents, each kept once; places and people point to sets of them, so a newer version reaches everything at once. Adding documents DECIDED and the folder built (2026-11-09: pick a PDF, read by the app with Mozilla's PDF reader, or paste text). Where a talk is set up DECIDED and built (2026-11-09, on the place: documents, note and audience). Still to design: a person pointing to documents. Ken also raised pointing a doctor at past test results; that is everyday conversation, not a question session, and needs its own rules (what is sent to the AI, which honesty rules apply).
- **Why not now:** the mode is not built. These are decided when it is.

### "Talking about it": everyday conversation drawing on the user's own writing
- **Priority: low.**
- **Raised:** 2026-11-09 - Ken, while topics were being designed: "talking about it" with a colleague "may be a very different beast where humor, snarkiness, and some mild dishonesty may be natural components. It may also require other, less formal/structured sources like notes, emails, postings", and may be better done by searching the user's writing (RAG).
- **What is wanted:** everyday suggestions that can draw on a large, informal collection of the user's writing, found by search rather than sent whole. Design section 9 ("Later Work on a General Collection") covers the search, its cost and the devices. Settle first, as Ken's call: where "mild dishonesty" stops (joking and obvious exaggeration vs. a claim the listener would believe). Then a test like the November question-session tests: speed, quality, and whether tone comes through from the voice layer.
- **Why not now:** a topic was kept to taking questions so the ATIA work could finish; this needs an on-device meaning model, building on a laptop, choosing which emails to include (other people's words), and dating old writing.

### PIN or password when the app extends to younger users
- **Priority: low.** When younger users are supported.
- **Raised:** 2026-11-03 - Ken, on the Your Security and Privacy document: a PIN or password is still an issue for younger users.
- **What is wanted:** decide how settings and the profile are protected for a younger user, and who holds the PIN or password. It connects to guardian approval, which the per-partner vulgarity setting also needs.
- **Why not now:** the app is for adults who make their own decisions until younger users are supported.

### Voices for younger users: ElevenLabs is out, and what else could make one
- **Priority: low.** When younger users are supported.
- **Raised:** 2026-12-17 - Ken tried ElevenLabs' new Voice Design v4 with "Teen American boy Midwest" and it was refused as against their safety guidelines. He asked what other voice-making services could work with Conversant. Related: "Cloned voices: confirm in Conversant, then tell users and therapists" below.
- **What was found (2026-12-17, from the companies' own pages, plus one test from a browser with a made-up key):**
  - **ElevenLabs blocks child-sounding voices on purpose, and goes further:** its terms say no one under 18 may use the service, and its use policy bans products aimed at people under 18 without its written approval. So for a younger user ElevenLabs is out entirely, not only its voice design. "Young adult" or "in their 20s" is allowed, which suits today's adult users; a designed voice saved to the account should appear in Conversant's ElevenLabs voice list (not yet tried with a real key).
  - **Ready-made child voices:** Azure has Ana (an American girl) and Maisie (a British girl); no boy was found in American or British English. Microsoft's rules don't restrict child voices or users under 18. Google: none marked as a child in the part of its list that was read. Acapela makes child voices, including American English Ella and Emilio, but sells them through AAC apps and installed voices, not a service a web page can reach.
  - **Services that make a voice and that a browser can reach with the user's own key.** All five answered a made-up key with a readable refusal, as ElevenLabs does; a service known to block browsers was blocked, so the test works.

    | Service | How a voice is made | Rules about people under 18 | Speech price per million characters |
    |---|---|---|---|
    | MiniMax | From a description, $3 a voice | Its terms page could not be read | $60 to $100 |
    | Inworld | From a description, or cloned; its guide covers child voices | Users must be 18 or older; "don't build tools that may be inappropriate for minors" | $20 (70 free minutes) |
    | Fish Audio | Cloned from about 10 seconds of recording | Users 13 or older, younger with a parent or guardian; no ban on cloning a minor found | $15 |
    | Cartesia | Cloned only, on a $5 a month plan | Users must be 18 or older; output relating to people under 18 is banned | About $65 beyond the plan's allowance |
    | Speechify | Cloned; the person being cloned must read a consent phrase themselves | Not found | $6 to $15 |

    Cartesia, Inworld and Fish Audio advise against putting a key in a browser and offer short-lived passes made by a server instead. That advice is for apps that hold their own key; Conversant's key is the user's own, kept on their device, the same reasoning that let Deepgram and Azure in (September 2 2026). MiniMax reports a bad key as a success with the error written inside, so the app's failure messages would need to handle it. MiniMax is based in China, so whatever the user says would be sent there.
  - **Closed or not open to us:** Hume's speech service closed November 13 2026; LMNT has shut down; Resemble no longer sells voices; PlayHT's sites did not answer; Google's instant custom voice takes no new requests and needs a sign-in that only a server can do; Azure Personal Voice needs Microsoft's approval.
  - **Voice banking made for AAC:** Acapela My-Own-Voice ($99 a year or $999 once) delivers a voice installed on Windows or a voice for partner AAC apps. Chrome and Edge on Windows appear to list only Microsoft's own built-in voices (read from Chrome's source code, not tried), so an installed Acapela voice probably would not appear in Conversant. ModelTalker's site did not answer; CereProc and VocaliD now redirect to other companies' pages.
- **What is wanted when younger users come:**
  1. Decide which speech services a younger user may be offered. ElevenLabs and Cartesia are out by their own terms; Inworld's terms need a closer read.
  2. Check whether Microsoft Edge offers Ana for free as a device voice on Windows ("Microsoft Ana Online (Natural)"): open Conversant in Edge and look in the Voice list.
  3. A boy's voice: none was found ready-made. The candidates are a voice made from a description (MiniMax, or Inworld if its terms allow) or one cloned from a consenting older relative (Fish Audio). Try one with a real key before promising anything, and settle the consent and data questions first.
  4. Check this list again at that time: three of the services looked at have already closed or stopped selling voices.
- **Why not now:** the app is for users 18 and older until younger users are supported.

### Validate staying with text
- **Priority: low.**
- **Raised:** 2026-11-03 - Ken: "right now 'always text' is a hypothesis that will need to be validated."
- **What is wanted:** decide what evidence would validate it, starting with the SLP review of the Staying With Text draft, and test it before any lower-literacy build commits to it.
- **Why not now:** the first version is for people who read, and the SLP review has not happened.

### iPhone: run the test plan, then decide on support
- **Priority: medium.**
- **Raised 2026-12-24 (Ken: "I'd like to add iPhone to our list of supported devices").** The plan is `Documents/Conversant AAC iPhone Test Plan.docx`, with a Result column. The failures seen so far are in the next entry; Parts B and C retest them.
- **What is wanted, in order:**
  1. Ken runs the plan (one person, one phone) and sends a problem report at each failure. It asks what the other supported devices were asked (Ken, 2026-12-24): no Bluetooth, phone calls or overnight run.
  2. Ken decides whether an iPhone user is told to use the phone's own hearing or a paid service. On November 8 he chose paid; on November 26 the phone's own hearing worked well in one conversation.
  3. If it passes, the documents: the three User Manuals and the ATIA questions document say "iPhone: not supported", and iPhone users need instructions, in their own manual or shared with the iPad's. Check the website's device lists too.
  4. Wording in the app: the message for a device too old to save files says "this iPad" and "iPadOS" on an iPhone too (`saveCheckMessage` in app.js).
- **RUN December 26 2026 (iPhone 16 Pro, iOS 27.2.1, 0.15.51, installed). Not ready: B, C, D, E and F each had a failure. A, G, H and I passed.** Results are in the plan; the 11 problem reports were cleared from the Sheet's `problems` tab once 0.15.52 was live. What they show, checked against the code:
  1. **The app restarts itself (certain).** All three restarts line up with our own audio monitor (`monitorOnce`, audio-clock.js). It judged an idle audio connection stopped, replaced it, judged the replacement stopped too, and reloaded (`noteAudioReplaced`, `reloadForUpdateIfIdle`). On this iPhone the idle tone connection failed that check four times in two minutes with nothing wrong that the user could hear. Fix: on a phone an idle stopped clock must not cause a reload; reload only after a sound the user asked for has failed.
  2. **The monitor can also hit Listen while the microphone is opening (likely).** The listening audio counts as in use only once `isListening` is true, which on this phone is about a second after the tap. The 18:18:13 UTC restart came one second after a Listen tap. Fix: count a start still waiting as in use, in the monitor and in `conversationInProgress`.
  3. **A reply tapped as a holding phrase ends is lost (likely; C2).** The microphone starts reopening the moment the phrase ends. The card was tapped 0.3 s later, so recording and playback were asked for together: the Deepgram voice's clock stopped, then the device voice hung as well, 12 s in all. Fix: finish or cancel the reopen, and let playback settle, before speaking.
  4. **With the phone's own hearing, the start of a reply is quiet (certain in outline; E2).** `audioSession.forSpeaking()` runs only for paid hearing, so the reply starts while the phone is still leaving recording mode. The code left the device's own hearing out because nobody had reported it quiet; now somebody has. The click tones Ken heard are probably the phone's own dictation sounds, which a web page cannot turn off.
  5. **With the phone's own hearing AND own voice, holding phrases hang (certain that they hang, cause open; D4).** All three spoken while listening were given up on (`device_voice_stuck`), and one tapped reply. The Azure voice in the same position was fine. Choices: close the phone's own hearing while the app speaks, as paid hearing already does, or tell iPhone users to choose a paid voice.
  6. **After the Home Screen or a locked screen, listening does not come back (certain; F1, F2).** The microphone reopens but the listening audio's clock is stopped. The app replaces the connection, but the listening run stays attached to the old one and a new connection needs a tap. Holding phrases also go on playing while the app is out of sight. Fix: stop the holding phrases when the app is hidden; on return, show Listen off, so the next tap starts cleanly. Check the same thing on an iPad.
  7. **Part B's silence before it "began working" is NOT explained.** The Azure sentences ran their full length by the app's timing and nothing failed, but they were not heard. It cleared after the volume was changed outside the app and Conversant was reopened. Either could be the cure.
  8. **Silent mode mutes everything (J).** With the Azure voice the phrase is not recorded either. Instructions must say to turn silent mode off.
  9. **Small:** each saved error is listed twice in a problem report, once with its time and once with "?".
- **Not recorded:** Part F asked for a second round with the iPhone's own speech; the results mention only one. Sideways (H2) works, but the layout suits upright, so instructions should say to hold it upright or apply a layout.
- **FIXED December 26 2026 (Ken: "Fix all five"), released in 0.15.52 the same day, not yet tried on a phone:** items 1 to 6. On an iPhone the monitor only notes a resting connection and the next tap replaces it, so it can no longer reload the app; opening the microphone counts as in use; speech waits for the microphone to finish closing or opening (`stt.beforeSound`, asked by tts.js before any sound); the phone's own hearing closes while its own voice speaks; coming back from the Home Screen with no sound turns Listen off so the next tap starts clean; holding phrases stop while the app is out of sight. Tests: `tests/iphone-sound.test.mjs`.
- **Next:** Ken repeats Parts B to F on 0.15.52. Watch for:
  - After the Home Screen or a locked screen, Listen goes off after about 2 seconds and needs a tap. That is intended.
  - With the phone's own hearing and voice, what the other person says during a holding phrase is not heard, and there may be more click tones.
  - If replies still start quietly (E2), the 0.3 second wait after the phone stops recording is too short (`SETTLE_OWN_MS` in stt.js).
  - If Part B's silence returns (item 7), check the volume while Conversant is speaking, before closing the app.
  - Do Part F twice, the second time with the iPhone's own speech.
- **Why not now:** needs the phone.

### iPhone: tapping a response says nothing and records nothing
- **Priority: low.**

**Update November 24 2026, from a problem report sent from a borrowed iPhone (0.15.26,
Safari tab, not the Home Screen).** Deepgram hearing and the Deepgram voice both failed;
the phone's own hearing and voice both worked.

- **Deepgram was not the problem.** The one Deepgram listening start connected in 0.25 s
  (a bad key cannot connect), and 49 characters went to the Deepgram voice.
- **The phone's audio was.** The microphone was handed over and the listening audio said
  it was running, yet not one sound sample arrived in about 22 seconds. Both Deepgram
  paths play or capture through the browser's audio system; the phone's own hearing and
  voice do not use it, which is why switching fixed both.
- **Nothing was logged for either failure**, so the app could not tell anyone. **Done
  for listening (Ken, November 24 2026):** a paid listening run with no sound 5 seconds
  after the microphone opens now logs `stt-no-sound` (once per session) and turns the
  pane red. Silent playback still cannot be detected.
- **Not known yet:** whether the phone was set to silent (that silences the Deepgram
  voice but not the device voice, and would not explain the microphone), whether the
  listening tone played with Deepgram hearing on, and whether this is new since November
  1, when Deepgram hearing worked on an iPhone (installed app, 0.13.35, before the shared
  listening audio of 0.15.7 and the tone change of 0.15.26).
- **Next test, on that phone:** silent mode off; try the Deepgram voice with the phone's
  own hearing (to separate the two); then Deepgram hearing, noting whether the tone plays;
  send a problem report right after each failure while Deepgram is still selected.
- **Why not fixed now:** the cause is not known, and a guess would change the main
  listening path on every iPad and iPhone.
- **Same failure on Ken's own iPad 10, November 24 2026 (0.15.25, Home Screen app).**
  The Deepgram voice Test reported 36 KB of audio and Ken heard nothing; the listening
  tone was silent; two Deepgram listening starts connected and lit the button, and not one
  sound sample arrived. All three use the browser's audio system, through three separate
  audio contexts, and each said "running". **The app had been open about 7.7 hours**
  (opened 12:17, tried 19:58 local). After Ken reloaded, which also moved him to 0.15.26,
  he could not reproduce it. **Two things changed at once, so either could be the fix.**
  The reload is the likelier one: 0.15.26 changed only when the listening tone plays, and
  nothing about the paid voice, which was silent too. So it is not only the iPhone: the
  page's whole audio system went dead while reporting itself fine, most likely after the
  device slept or was interrupted.
- **REPRODUCED November 25 2026 (0.15.27, iPad 10, Home Screen app, left open
  overnight).** Listening worked at 8:12 pm; at 7:52 am Listen lit, iPadOS showed its
  microphone indicator, Deepgram connected, and no sound arrived. The new `stt-no-sound`
  error fired and the pane went red, as designed. The tone was silent, and the voice Test
  timed out after 15 seconds (the report's own voice check, which only fetches and never
  plays, timed out too: it waits behind any sentence still playing, so a stuck sentence
  blocks it).
- **Best explanation, unproven:** the page's audio clock stopped while still reporting
  "running". Sound into the app and sound out of it both run on that clock, and a sound
  played on a stopped clock never finishes, so the voice waits for ever. Measure it:
  compare the clock's time a fraction of a second apart.
- **Found while reading the code, whatever the cause:** a paid voice's sentence that
  never finishes playing has no time limit (the device voice has had one since November
  8). It holds the voice for every later sentence.
- **BUILT November 25 2026 (Ken: "Build all three"), not yet tried on a device**
  (`audio-clock.js`):
  1. **Measure:** the no-sound error and every problem report now say, for each audio
     connection (listening, each paid voice, tone), whether its clock is moving. A quiet
     `audio-check` entry is logged on returning to the app if one reads STOPPED.
  2. **Time limit on a paid voice's sound** (Deepgram, Azure, Google, ElevenLabs): a
     clock that has not moved 0.8 s after the sound starts fails the sentence, so the
     device voice says it; a sound that never reports its end is let go 3 s after it
     should have finished.
  3. **Recover:** a stopped connection found when a sound actually failed is closed and
     a new one made; every tap now wakes the audio, so the next tap starts it. If a
     replacement stops too, the app reloads once nothing is under way (`audio-restart`
     in the error log). The return-to-app check only LOOKS: whether an idle connection's
     clock keeps moving on every device is unverified, so nothing is replaced on it.
- **THE MONITOR, BUILT November 25 2026 (Ken: "Build the monitor"):** every 30 s while
  the app is on screen, and 1.5 s after coming back to it, `audioClock.monitorOnce`
  checks every audio connection NOT in use (listening counts as in use while Listen is
  on; a voice while a sentence is fetched or played; the tone while it sounds). A
  stopped clock gets half a second of pure silence played through it: if that wakes it,
  the device had only paused it (counted in the report as "idle pauses seen", never an
  error); if not, it is replaced and `audio-restart` is logged. This replaced the
  return-to-app check that only looked.
- **Found while checking it in a browser:** a NEW connection says "running" before its
  clock starts, about 0.6-0.8 s of currentTime 0 (measured in Chrome). The first build
  replaced a healthy brand-new tone connection that way. A clock that has never moved
  now reads "not started", is never replaced, and a sound on it gets 2.5 s before the
  voice time limit counts it stopped.
- **Next overnight test:** the report should show which connections read STOPPED, how
  many idle pauses the monitor saw, and whether listening and the voice came back
  without a reload.

### A holding-phrase test fails now and then
- **Priority: medium.**

- **November 25 2026:** `tests/placeholders.test.mjs` failed about 1 run in 5 ("the
  same holding phrase is never said twice in a row across pauses", and once "plays
  acknowledgment then thinking"). It does the same on the code from before that day's
  work, so it is an existing flaky test, likely timing or random choice. Not
  investigated yet: a flaky test teaches people to ignore failures, so it should be
  fixed, but it was out of scope for the audio work.
- **December 5 2026, a second one:** `tests/storage-transcript.test.mjs`, "the last
  write is the newest one", failed once in a full `npm test` (outcome read as null) and
  passed in the next full run and in 8 runs on its own. It waits a fixed 60 ms for
  delayed writes to finish, which is likely too short when the whole suite is running.
  Fix: wait for the writes to finish rather than for a fixed time.
- **Candidate fix, not built (proposed to Ken):** when a paid listening run gets no sound
  (the 0.15.27 check), throw away all three audio contexts (listening, paid voice, tone)
  and make new ones on the next tap. Only runs when audio is already broken. Unknown
  whether a new context in the same page works or only a reload does.

**Update November 8 2026, from three problem reports sent from the iPhone (version
0.13.37).** Two causes found and fixed in the next version; one problem still open.

- **Fixed: the device voice hung.** A holding phrase spoken while the microphone was open
  never reported that it had finished, and the next sentence, started in the same instant
  the stuck one was stopped, was dropped. Every device-voice phrase now has a time limit
  (about twice normal speaking time), and nothing starts until 150 ms after a stop. A
  give-up is counted as `device_voice_stuck` in the reports.
- **Fixed: the listening tone came out over the user's reply.** On an iPhone or iPad the
  tone now plays at the Listen tap and the microphone opens about half a second later.
  Unchanged on every other device. Accepted cost: on those two devices, the first half
  second of the partner's reply after an opener can be missed.
- **Still open: Listen taps that "did not take".** The reports do not show it: every
  Listen tap that reached the app worked first time. Two things seen instead: the iPhone's
  own listening stopped by itself twice, and the first words took 20-25 seconds to appear
  on both the iPhone's listening and Deepgram. **Ken's answer: both happened.** Once the
  button turned red and nothing he said was heard; other times, starting a conversation,
  the button did not light at all. Worth knowing for the second: with Deepgram hearing the
  button lights only once the connection is up, so a slow or failed connection looks like
  a tap that did nothing. Next test: note which hearing service is on when each happens,
  whether the iPhone's microphone indicator is lit, and whether the tone sounds at the tap.
- **Not yet verified on the iPhone.** Both fixes were checked in tests only.
- **Decided (Ken, November 8 2026): an iPhone gets the iPad's recommendation.** Install it
  as a Home Screen app and use a paid service for hearing, never the device's own. The
  app's warning about Home Screen listening already shows on an iPhone. The documents say
  nothing about iPhones yet; whatever is written for one must say this.


**Raised November 1 2026, from Ken's remote test** on an iPhone 16 Pro, iOS 26.6.2,
version 0.13.35, installed on the Home Screen, Deepgram hearing and voice. iPhone is not
a supported platform; this was a first look.

- **What worked:** install, both keys, the Deepgram voice Test, hearing the partner,
  four response options, holding phrases.
- **What failed:** tapping a response option or an Always phrase was not heard and did
  not reach the transcript. Stopping Listen and pressing it again recorded nothing.
- **Best guess, unproven:** every failure comes after the microphone closes, so the
  iPhone's sound may stall at that moment. The app writes a turn only after the speech
  ends, and nothing limits that wait, so a stalled voice loses the turn and leaves the
  app believing it is still talking, which by itself stops new options. The Listen
  failure may be that same stall or a separate fault reopening the microphone.
- **Test wanted on his phone, no new version needed:** send a problem report; try the
  "This device" voice with Listen on; try Deepgram after a fresh start without pressing
  Listen. Also ask whether the Listen button went off and the options cleared on the tap.
- **Likely fix, once the test says which:** a time limit on speech so a stall can never
  lose the turn (the same watchdog already considered in CLAUDE.md for the device voice),
  and waking or rebuilding the sound on the tap.
- **Why not now:** a fix built before that test would be a guess on the app's main speech
  path, which every platform uses.
- **Also watch on the next run:** in Ken's photo the response options read as cut off
  ("Sure, I'll grab a… screenshot of"). He and the tester were talking over each other,
  so the sentence itself may have been unfinished. Not treated as a fault yet.

### OpenAI removed as a speech service: what is left
- **Priority: medium.**

**Raised October 31 2026.** Ken dropped OpenAI entirely (decision in CLAUDE.md, "OpenAI
was dropped as a speech service"). The app change is done; these are not.

- *(Done, confirmed 2026-12-24.)* **Documents, at the next "sync docs":** the three User Manuals, the Speech Provider
  Guide (it still prices OpenAI hearing at $0.36 an hour and ranks it), and any other
  document that lists the speech services. The order is now Azure, Google Cloud,
  Deepgram, ElevenLabs.
- **Check that nobody was using it:** a device that had OpenAI chosen logs a quiet
  `openai-retired` entry the first time the new version starts. It rides in the weekly
  report and the problem report, so "evaluate beta" will show it if any tester had it.
  If one did, tell them which service to move to.
- **Done October 31 2026:** the monthly provider review (a scheduled task on this
  computer) no longer checks OpenAI's voices or speech prices, and now checks every
  vendor's retirement notices (Anthropic, Azure, Google, Deepgram, ElevenLabs) for
  the models and voices the app uses, at the top of its report.
- **Why not now:** the documents wait for a sync, and the tester check needs a weekly
  report from the new version.

### Watch: a pasted key that shows in the box but Test says is missing (iPad)
- **Priority: low.**

**LIKELY CAUSE FOUND AND FIXED 2026-12-03 (0.15.39).** A tester's report logged
`key-not-saved` with "entered 107 chars, saved copy 106 chars". The copied key had a line
break in the middle. The box drops a line break, so the key was saved correctly, but the
app compared it with the uncleaned text, said it could not be saved, and tested the broken
copy. Reproduced in the real app with the same numbers. Keys are now cleaned first
(`storage.cleanKey`). That tester's later "rejected" was a separate problem, probably a VPN.

**Raised October 28 2026, Ken, on his iPad (iPadOS 26.7.1, 0.13.32).** He pasted his
Anthropic key, the box showed it, and Test said "Enter your key first, then tap Test."
It worked after 0.13.33, and he has not seen it again.

- **Probable cause, NOT confirmed:** Paste shortened the box to "sk-ant-...xxxx" whether
  or not the save had stuck, and Test reads the saved copy. A silent save failure gives
  exactly this. The device was never examined, so the real cause is unknown.
- **What 0.13.33 added** (`checkKeySaved` in app.js): every paste or typed key is read
  back from storage. If it did not stick, the key is kept for the session (Test still
  works), the user is told under the box, and the error log gets a `key-not-saved` entry
  with lengths and the settings-store size, never the key. If Test finds no key while the
  box shows text, it logs `key-test-empty` with the box's state.
- **If it comes back:** look for `key-not-saved` or `key-test-empty` in that tester's
  weekly report or problem report ("evaluate beta" / "evaluate reports"). A
  `key-not-saved` entry means storage refused the write; check the settings-store size
  it records against the browser's storage limit. A `key-test-empty` entry means the box
  and the saved copy disagree for another reason, and its flags say which.
- **Why nothing more now:** it has not recurred, and the logging is what is needed to
  tell what happened if it does.

**Related, unchanged:** the Paste buttons on an iPad are unreliable. Sometimes they
paste at once, sometimes Safari shows its own Paste bubble (the app now says "Tap the
Paste bubble."), and sometimes only the box's own touch-and-hold Paste works. The rule
Safari uses is not published. Ken can live with it.

### Lower literacy: what staying with text needs
- **Priority: low.**
- **Raised:** 2026-10-27 - Ken, after the Closing the Gap 2026 talk "Rethinking Symbols in AAC": widen to younger and less literate users without ever adding picture symbols (decision in CLAUDE.md, "Lower literacy: stay with text").
- **What is wanted:**
  1. **Send the SLP note and fold in their answers.** `Documents/Conversant AAC Staying With Text (draft for SLP review).docx`, written 2026-10-27. Ken sends it; their answers may change items 2 to 4.
  2. **A spoken short label before choosing a response option** (the unbuilt "auditory hint" under Response Option Display). This is the main build: a non-reader cannot read four new sentences.
  3. **A private preview on the first of two taps**, so the user hears a button before the other person does. First check whether a browser can send speech to an earphone only.
  4. **An optional outline around each word on a button**, off by default. Ask the SLPs first; the reading research gives reasons for caution.
- **Why not now:** the target user is still a literate adult, the SLPs' view comes first, and items 2 and 3 change how the core palette works, which needs Ken's design decisions.

### Website: what the broken-link repair on October 26 2026 left
- **Priority: low.**
- **Raised:** 2026-10-26 - Ken asked for the site's broken links to be fixed after the "Disable URL Autocorrect Guessing" plugin (installed 2026-10-25) started showing "Page not found" for old addresses WordPress used to guess.
- **Done the same day:** 536 links on 78 pages repointed (old page addresses, files later re-uploaded under another month's folder, and the main address of 198 Blissymbol pictures). Every link to the site's own pages and files now opens except the three files below. WordPress keeps the previous version of each page in its history.
- **Left, needing Ken:**
  1. **Three files were never uploaded:** `Fintie-NM-TC-WordPower-108-merged-LC.png` (Fintie Case Laser-Cut page), `Rug-Ed-ST-TC-WordPower-108-LC.png` (Rug-Ed Case Laser-Cut page), and `my-openings-and-additions.txt` (Providing Special Instructions to the Maker World Designer). Upload them under those names in the month folders the pages expect (2023/07, 2023/07, 2025/08), or say to drop the links.
  2. **Links from OUTSIDE the site to old addresses now show "Page not found".** Found: 8 of Ken's 33 Thingiverse designs, 28 of his YouTube videos, two event listings (Neil Squire / Makers Making Change, Meetup), and very likely the main Printables keyguard design. Seven old addresses cover all of it; the old main keyguard address is most of it. Redirects would fix them without editing any outside page (needs a redirect plugin, Ken's call); otherwise Ken edits each description. The full old-to-new list for the site is `Reports/site-old-addresses-2026-10-26.json`.
  3. **About 36 links to other websites are broken** (pages those sites removed, sites gone, a typing slip on MAKING Assistive Technology). 40 more (Printables, DigiKey, ChipQuik, PubMed) could not be checked because those sites put up a robot check; they almost certainly work.
- **The full list, with page names, link wording and addresses for 1 to 3:** `Reports/website-broken-links-2026-10-26.md` (written 2026-10-26 at Ken's request).
- **Why not now:** 1 and 2 are Ken's decisions; 3 is research per link, not asked for yet.

### Security and privacy review, October 25 2026: files from outside, and the rest
- **Priority: medium.** Before public release.
- **Raised:** 2026-10-25 - Ken asked for a review of places where outside data enters the app (practice scenario files, backups, settings profiles), and then for a full review. Found by reading the code; nothing below was run in the app.
- **Already sound, so the risk is bounded:** the page runs only its own code, everything shown is shown as plain text, nothing the AI writes is spoken without a tap, the app can only reach the listed services, keys never travel in any file or report, a file cannot redirect reports or switch them back on, and backup file names are checked. The 12 security and privacy items from the October 5 code review are all fixed.
- **Findings, most serious first:**
  1. **The weekly report sends the "Words the voice gets wrong" list.** It rides in the settings block of the system information, which leaves out key values and nothing else. The list is meant for names, medicines and brand names, and the report's own description says "counts only". This is the same kind of leak as CR-013 (names of people and places), through a door that fix did not cover.
  2. **A backup import replaces everything with no automatic way back.** The confirmation shows counts, but if the file was the wrong one, or damaged, About Me, people, places, the Express Panel and settings are gone. The Configuration Model calls revertibility "the one absolute".
  3. **A practice scenario file goes straight in, unseen, and has no size limit on its text** (only the whole file is held to 1 MB). Its words are sent to the AI on every exchange of a practice: roughly a dollar an exchange for a file at the limit (estimate). Its text can also tell the practice partner how to behave, and the user meets it mid-practice rather than before it is added. Therapists sending scenarios to clients is the expected use, so this door matters.
  4. **Settings read from a file are not all range-checked.** A damaged or hand-edited silence period (a negative number or a word) makes the app ask the AI after every fragment the recognizer delivers, which is many paid requests per sentence with nothing on screen to show it. Some settings are checked when read (double-tap time, button size); the silence period and the placeholder delays are not.
  5. **Two privacy choices travel silently in a backup or a profile:** "Don't save conversations by default" and the listening chime (which tells the other person the device is listening). Automatic reporting is already kept per device (CR-075); these two are not, and the restart card does not mention them.
  6. **The export notice steers a backup toward a cloud drive** ("keep it somewhere that is not only on this device") without saying that the file holds other people's words and private answers in readable form, with no password. The folder-choice note already says this for OneDrive; the export notice does not.
  7. **Anyone can post to the report address** (its password ships in the app and on the Spanish review page). Every problem report and Spanish review sends Ken an email, so junk could use up Google's daily email limit and hide a real problem report. Treat links inside those emails with suspicion, since whoever sent the report wrote them.
  8. **Small:** a sound file in a backup keeps whatever file type the backup claims rather than MP3/M4A; and learned typing words can be planted with huge counts so they come first as suggestions.
- **Still open from before, not new:** marking a response option that contains a private fact (SEC-5), and optional encryption of the data folder (SEC-6), both under "Security items for beta and public release" below.
- **What is wanted:** Ken decides which to fix. The proposed rule for every outside file: check its shape, limit the size of any text the AI will read, show what it contains and what it will change before applying it, keep a way back, and say plainly that the AI will read it as if the user wrote it.
- **Why not now:** a review only; Ken asked for findings and options first.
- **2026-10-25, the same day: findings 1 to 5 are FIXED** (local commits 5b63356, 1cbcd7f, 5d397f4, fde0809; not pushed). 1: every list setting becomes a count in the weekly report, and the profile name is left out. 2: an import saves a copy of what is on the device first, and the restart card says where it is. 3: an imported scenario is shown in full and added only on "Add it", and each part has a length limit. 4: settings from a file are checked, and an unusable one keeps this device's value and is named. 5: the restore and profile-load cards name any change to saving or the chime. All five ran in tests, and 2 to 4 ran in the browser on the no-folder path.
- **Not exercised, so check on a device:** the copy saved before an import, on a computer WITH a data folder and on an iPad (the backup list now appears on an iPad once it holds that copy); and the profile-load card's new wording (it needs a data folder).
- **Still open, Ken's call:** findings 6 (the backup notice should say the file holds other people's words with no password), 7 (the report address takes posts from anyone, and every problem report and Spanish review sends an email) and 8 (a restored sound file is not checked to be a real sound, so a fake one becomes a button that plays nothing; and a backup's learned words have no cap on their counts or on how many there are).
- **2026-10-25, later:** Settings > Express Panel and Keyboard > Typing suggestions now lists the learned words, with add, remove and "Clear the whole list" (confirmed first). So a planted word can be removed; the caps in finding 8 are still open. The suggestions also offer names from About Me, My Places and "Words the voice gets wrong" from the start, never anything marked Private. Accented names are supported too: "jos" offers "José" and accepting puts the accent in; an accent the user typed is never taken away.
- **Documents: DONE 2026-10-25 ("sync docs" for 0.13.27).** All three User Manuals (typing suggestions with names, accents and the list; the copy before a restore; the privacy line; the scenario preview), the Product Overview, Backup Compatibility, Practice Scenarios, Your Security and Privacy, Security Review, Weekly Report Handling, Language Support Design and Architecture Overview. The Practice Scenarios document mentions the shortening of a long imported scenario but not the editor's box limits.

### A typed first reply turns listening back on; a tapped one does not
- **Priority: medium.**
- **Raised:** 2026-10-24 - found while making how-to video 2.5. The partner speaks first, nothing has been answered yet, and the user replies. If the reply is a tapped option, Listen goes off. If it is typed in "In my own words" and spoken (or is an Express phrase), Listen comes back on by itself.
- **Cause:** `speakAsUserTurn` decides "this reply opens the conversation" from the conversation history being empty. The partner's first, unanswered words are not in the history yet, so a reply to them counts as opening the conversation, and opening one turns listening on (August 7 2026 decision). The option path has no such rule.
- **What is wanted:** Ken decides which behavior is right for a reply to the partner's first line, and both paths do the same. Turning listening on may be the better of the two (a reply is coming); the inconsistency is the fault.
- **Why not now:** found while working on videos; a behavior choice for Ken. Video 2.5 is written to work either way.

### Spanish: next steps after the first test
- **Priority: low.**
- **Raised:** 2026-10-18 - Ken asked to explore Spanish support. Decided: bilingual users first; Mexican / US Latino Spanish; Ken will find a native-speaking reviewer. First test run (`scripts/spanish-eval.mjs`, report in `Reports/spanish-eval-2026-10-18.md`): 16 turns, no failures; the app's rules carried over with one added line.
- **What is wanted, in order:**
  1. **A native speaker reviews the report** (Ken is finding one). Nobody on the project can judge whether the Spanish sounds natural. **Review page built 2026-10-25** (`scripts/spanish-review/build-review-page.mjs`, published by `scripts/wordpress/publish-spanish-review.py`; LIVE at https://volksswitch.org/index.php/conversant-spanish-review/ since 2026-10-25). Answers go to the Sheet's "spanish review" tab. Sheet script redeployed 2026-10-26 (version 2026-10-25a) and a test review accepted. **Waiting on Ken:** send the link to the reviewer.
  2. **Ask the user's gender in About Me, with more than two answers** (Ken, 2026-10-18). With no gender given, the AI guessed "cansada" from the name Marisol. A wrong guess speaks as the wrong person. Offer woman, man, nonbinary, and a box for their own words, plus a separate question on how to word things about them: feminine, masculine, the inclusive "-e" forms ("cansade"), or avoiding gendered words ("tengo sueño" instead of "estoy cansada"). Test each in Spanish before building; Spanish forces this choice far more often than English does.
  3. **Language per partner.** An English-speaking friend got Spanish replies; the language must follow the person, not the whole app.
  4. **Respectful address per partner** in "How I talk with them": usted in Spanish, and "sir" / "ma'am" in American English, which some families use with parents (Ken, 2026-10-18). One setting serves both languages. The AI already picks usted for a doctor and a stranger without being told; the setting is for family elders and others it cannot guess. The existing "More careful" choice says more formal but names no form of address.
  5. **Watch the decline option inventing reasons.** In Spanish, "no puedo" twice came with an invented excuse ("ando bien cansada"); in English the same turns gave no reason. Small sample; recheck with more runs.
  6. **Screen language** (Ken, 2026-10-18): on first launch the screens follow the device's language, once; after that a setting in Settings → General. No language choice before Start; the app opens in the device's language. The setting's own label is in the current language only (no "Language / Idioma"; that does not scale past two). Each choice is listed in its own language ("English", "Español"). Screen language and conversation language are separate settings.
  7. Then the staged build: Spanish holding phrases, Commands phrases, Express Panel starter phrases, keyboard accents (á é í ó ú ü ñ ¿ ¡), word list; later screens, spoken help, manuals.
- **Found in passing, not Spanish-specific:** the pain answer; now its own item, "Suggestions state facts about the user's body".
- **Why not now:** waits for the reviewer's verdict on the first test.

### Beta: put at least one tester on Azure
- **Priority: medium.** Before public release.
- **Raised:** 2026-10-13 - Ken agreed. Beta testers may be set up on Deepgram (simplest key, continuous hearing, the credit lasts), but public users are told to use Azure, so its sign-up and phrase-at-a-time hearing need trying by a real tester before release. Recorded in CLAUDE.md beside the Azure recommendation.
- **What is wanted:** at least one beta tester whose speech service is Azure. Also check whether Deepgram's $200 credit expires.
- **Why not now:** depends on which testers come on board and which devices they use.

### Cloned voices: confirm in Conversant, then tell users and therapists
- **Priority: low.**
- **Raised:** 2026-10-12 - Ken asked ElevenLabs' customer support assistant (an AI) whether a cloned voice can be used for live speech, and about the Impact Program. No testing has been done. Findings are in the new section 12 of the Speech Provider Guide.
- **Status (2026-10-12): research only, nothing tested.** Done so far: web reading (company pages, review sites, a developer forum) and three questions to ElevenLabs' automated customer support assistant. Not done: no cloned voice exists, no Impact Program account has been tried, no ElevenLabs key has been entered in Conversant, and no person at ElevenLabs has confirmed anything. Section 12 of the Speech Provider Guide says where each claim came from.
- **What is wanted:**
  1. **Make a cloned ElevenLabs voice and test it in Conversant** (not yet started): enter the key, find the voice in the Voice list, press Test Voice, then use it in a conversation. Note whether it is slow to start.
  2. **Confirm with ElevenLabs, in writing or from a person**, that an Impact Program voice may be used through another app's API key (so far only their automated assistant has said so), and **how many credits a month the program grants**.
  3. **Once 1 works**: add a short passage to all three User Manuals on using a cloned or Impact Program voice (create the key with text-to-speech and read-voices permissions, paste it, pick the voice), and update section 12 of the Speech Provider Guide to say what was confirmed. Consider telling the beta therapists about the free clinician license.
  4. **Only if a cloned voice is slow to start**: play ElevenLabs audio as it arrives, as was done for Deepgram on September 5 2026.
  5. **Not planned**: Azure Personal Voice and Google Instant Custom Voice need an approved account and changes to the app. Revisit only if a user has one.
- **Why not now:** nothing can be written for users until a cloned voice has actually worked in the app.

### The plain-speak check on chat replies is switched off
- **Priority: low.**
- **Raised:** 2026-10-11 - Ken: "Turn it off for now. I'm not seeing any difference in your responses prior to and after the hook." It also sent back a whole reply to fix two phrases, so Ken saw the reply twice.
- **What was done:** the `hooks` setting was removed from `.claude/settings.local.json` on this computer. The scripts in `scripts/writing-check/` are untouched; its README says how to switch it back on.
- **If it comes back:** have a second pass send only the corrected sentences, not the whole reply again.
- **Why not now:** Ken saw no improvement worth the repeated replies.

### An intermittent test failure, not yet identified
- **Priority: medium.**
- **Raised:** 2026-10-11 - during the 0.13.21 release. One test failed once (1,320 of 1,321 passed) and passed on the next seven runs; it did not come back long enough to be named.
- **What is wanted:** when `npm test` fails once and then passes, keep the failing run's output so the test can be named and fixed. A test that fails at random gets ignored, and then it stops catching anything.
- **Named 2026-11-13:** one full `npm test` run failed two tests, and each then passed on five reruns: `tests/placeholders.test.mjs`, "the same holding phrase is never said twice in a row across pauses" (failed with "repeat at 1"), and `tests/storage-transcript.test.mjs`, "ending a conversation mid-write cannot overwrite its file with "null" (CR-001)" (the last write had not landed when the file was read). A later run that day failed a third, `tests/storage-transcript.test.mjs`, "two errors logged together both reach errors.log, in order" (waits 80 ms), which also passed on five reruns. Two of the four full runs that day had one of these failures. All three wait a fixed short time for timers or slow writes to finish, which a busy machine can miss, and `npm test` runs its files side by side. Likely fix: wait for the event itself rather than a fixed time. Not known whether any of them is the October 11 failure.
- **During the 0.15.9 release (2026-11-13):** "two errors logged together" failed in two full runs in a row. In the first of those runs, two more failed once and then passed five times alone. One was `tests/storage-transcript.test.mjs`, "\"Don't save\" mid-conversation deletes the whole conversation from the folder". The other was a test new that day, `tests/ipad-listening.test.mjs`, "5 a phrase that starts while the microphone is still reopening keeps it closed until it ends", which waits fixed times (700, 500, 300 and 10 ms). The same code had passed every test in an earlier full run that day. Note for whoever fixes these: "two errors logged together" ALWAYS fails when run on its own, because it relies on an earlier test in the file to connect the data folder. That is a test that depends on running in order, not a fault in the app.
- **2026-11-21:** two full `npm test` runs each failed one of these once: "5 a phrase that starts while the microphone is still reopening keeps it closed until it ends", then "two errors logged together both reach errors.log, in order". Each file then passed three runs on its own. The change being tested that day was switch scanning, which neither test touches.
- **Why not now:** named during the November 13 iPad listening bug hunt, which was about other code; not fixed there.

### Let "evaluate beta" read the beta Sheet directly, and move handled rows aside
- **Priority: low.**
- **Raised:** 2026-10-11 - Ken. To review at a later date.
- **What is wanted:** Claude reads the beta reports Sheet itself instead of Ken exporting it, and afterwards moves the rows that have been dealt with out of the way.
- **What it would take:**
  - Two new abilities in the receiving script (`scripts/weekly-report-endpoint.gs`): "send me the rows" and "move these rows to a Handled tab".
  - A second password used only for those two. The current one is in the app's public code, so it can accept reports but must never read them. The new one lives in a file on this computer that never goes to GitHub, like `.wordpress-credentials`.
  - Ken pastes the updated script in and redeploys it.
- **Cleanup should MOVE rows to a Handled tab, never delete them:** deleting a tester's report cannot be undone. Claude lists the rows it considers handled and moves them after Ken says yes, unless Ken gives standing permission for moves.
- **Why not now:** Ken wants to review it later.

### A Bluetooth speaker cuts off the first tenth of a second of speech
- **Priority: low.**
- **Raised:** 2026-10-11 - Ken's problem report from the iPad (Home Screen app, 0.13.18, Deepgram voice).
- **Likely cause:** a Bluetooth speaker goes quiet when nothing has played for a few seconds and takes a moment to wake, so the start of the next sound is lost. The app's audio is ready; the speaker is not. The app's own "wake the audio first" fix (September 2 2026) cannot help, because it wakes the browser's audio, not the speaker.
- **Proposed fix:** play silence the moment the app starts to speak. While a fresh sentence is being fetched (a few tenths of a second) that silence costs nothing and gives the speaker time to wake. For a phrase already kept on the device, which plays at once, it would add about 0.2 seconds, and only after a quiet spell. Applies to every paid voice.
- **Why not now:** waiting on Ken's go-ahead, since it adds a small delay to the instant phrases. Only testable on the iPad with the Bluetooth speaker.
- **BUILT 2026-10-11 (Ken: "yes, build the Bluetooth fix"):** `app/js/speaker-wake.js`, used by the Deepgram, Azure and other paid voices. Still to do: Ken to try it on the iPad with the Bluetooth speaker. Not covered: the device's own voice and sound buttons.
- **Tuned 2026-10-11:** Ken found 0.2 s after 2 s of quiet better but not perfect, so 0.13.20 tried 0.4 s after 1 s of quiet. Ken: it did not improve enough to justify the longer wait. Back to 0.2 s after 2 s. Still not perfect; the rest may be the speaker itself.

### The iPad sometimes fails to load the app's offline helper at start-up
- **Priority: low.**
- **Raised:** 2026-10-11 - found in the same report.
- **What:** "Script https://conversant.volksswitch.org/sw.js load failed" at start-up, seven times between August 11 and October 10 2026, across many versions, all on the iPad.
- **Cause found and fixed, 2026-11-17 (not yet released, not yet tried on the iPad):** it is the launch's check for a NEWER version failing for a moment, not the app failing to load. The offline helper was already in place, so working offline was never affected, and Start checks for a new version again. The failure was not caught, so it reached the start-up failure handler and showed Ken the red "The app didn't start up properly" card on a working app (v0.13.20, November 17 2026). It is now caught and recorded quietly in the error log as `sw-update`, with no card and no red wash.
- **What is still wanted:** watch the error logs for `sw-update` to see how often it happens and whether it is the first launch after a release or a weak connection. Nothing to do unless Start's own check also starts failing.
- **Why not now:** needs time and real iPad use to collect.

### How long the app took to hear the first words
- **Priority: low.**
- **Raised:** 2026-10-11 - same report.
- **What:** in all three exchanges, 12 to 17 seconds passed between listening starting and the app first hearing the other person (Deepgram, iPad Home Screen app). The figure includes however long the other person waited before speaking.
- **Answered 2026-11-23 by Ken's problem report** (iPad 10, iPadOS 27, 0.15.24, Deepgram): "Listening has a several second delay which misses the beginning of the statement of the communication partner." Continued in the next entry.

### Listening on an iPad misses the other person's first words
- **Priority: medium.**
- **Raised:** 2026-11-23 - Ken's problem report (iPad 10, iPadOS 27, Home Screen app, 0.15.24, Deepgram hearing).
- **What the report showed:** the first Listen of the conversation took 2.5 to 3.5 seconds from the tap to "listening", and "1, 2, 3, 4" came back as "234": the "one" was lost. Later starts took under about 1.5 seconds.
- **Cause:** anything said before the microphone is actually open is lost; the look-back that protects the start of a word only reaches into sound the app already has. On an iPad the steps ran one after another: the listening tone, half a second's wait, the switch to recording, the microphone, and only then the connection to Deepgram. The tone tells the other person to talk before the microphone is ready. After every spoken reply the microphone has to reopen too, because the iPad keeps it closed while the app talks.
- **Released in 0.15.25:** Conversant connects to Deepgram during the tone and while the microphone opens, so the button lights and the first words come back sooner. Every start is timed in the problem report ("starts" lines under the microphone figures: the tone, the microphone, the first sound, the connection, the Listen button, the first words), and the listening check names a slow start.
- **Done 2026-11-23, in 0.15.26 (not yet released or tried on the iPad):** Ken: "By sounding the chime only when the system is ready to record, that may address the sense that the system is too slow." With a paid hearing service on an iPad or iPhone, the microphone now opens at once and the tone plays when the Listen button lights, on the audio the microphone uses. The device's own listening (Safari) keeps the tone first.
- **What is wanted:** Ken to try it on the iPad: does the tone play the moment the Listen button lights, or does it come out late (the November 8 iPhone let a tone out only when the microphone closed, over the next reply)? Is it loud enough? Then send a problem report, testing with ordinary sentences rather than counting (Deepgram joins spoken numbers, "two three four" became "234", and holds them back while it decides how to write them). With no tone wait, the "starts" lines show the microphone's own time, which is now the whole delay.
- **If the tone comes out late:** put paid hearing back on the tone-first order (`chime.playsBeforeMicrophone`, one line). The gap after each spoken reply (no tone there, and the microphone has to reopen) is not changed by this; the "starts" lines will measure it.
- **Why not now:** needs the iPad.

### Two small faults in the problem report itself
- **Priority: low.**
- **Raised:** 2026-10-11 - same report.
- **Fixed the same day:** "Where the words came from" listed "(not recorded)" under a heading that counts only recorded turns, so the lines added up to more than the heading said.
- **Still open:** an error found both in the browser's list and in a saved conversation can appear twice, once with its time and once with "?" in place of the time.
- **Why not now:** low priority.

### The device voice choice carries over from Windows to the iPad
- **Priority: low.**
- **Raised:** 2026-10-11 - same report. The iPad's settings name "Microsoft Mark" and "Microsoft David", which exist only on Windows, from a settings profile made there.
- **What is wanted:** treat the device voice choices as belonging to the kind of device, like the keyboard choice, so loading a profile from Windows leaves the iPad's own choice alone. Harmless today: the iPad falls back to its default voice.
- **Why not now:** low priority.

### Carried over from CLAUDE.md (2026-10-11)
- **Priority:** set on each item below.
These were recorded only in `CLAUDE.md`. Each is listed here so the list is complete; the reasoning stays in `CLAUDE.md`.

#### Interrupting the other person quickly
- **Priority: low.**
- **Raised:** 2026-08-26 - Ken.
- **What is wanted:** Speaking while the other person talks already works and is recorded correctly; what is missing is SPEED. An interruption that arrives ten seconds late is not one. Ideas: a Command Bar button that speaks at once ("Hang on -"), worded by the user like Hold on.
- **Why not now:** Entangled with telling the app's own voice from the partner's, which waits on partner voice recognition (Phase 2).

#### A view of what the app tells the AI about the user
- **Priority: low.**
- **Raised:** 2026-08-30 - Ken (decided: yes).
- **What is wanted:** A read-only page in Settings showing what is sent about the user, built by the same code that builds the real request so it cannot drift. Never editable there. Word personality lines in the first person.
- **Why not now:** Not yet scheduled.

#### A silence period that adjusts itself to the partner
- **Priority: low.**
- **Raised:** 2026-08-29 - Ken.
- **What is wanted:** Lengthen the silence period slowly when a partner keeps pausing and resuming, shorten it quickly when they stop, cap the change, and reset it at the end of each conversation. Decide whether the user can see it.
- **Why not now:** Waits on evidence from testers that multi-pause turns are common.

#### Measure the recognizer's lag and use it to set the silence trigger
- **Priority: low.**
- **Raised:** 2026-08-07 - Ken.
- **What is wanted:** Measure how late the recognizer delivers words (possible on Deepgram, not on the browser's own), then let the setting mean the real pause the partner leaves. Probably a one-time calibration rather than a moving number.
- **Why not now:** Gated behind the checkpoint measurements; may never be needed.

#### Watch for old partner words joining a new turn after a long pause
- **Priority: low.**
- **Raised:** 2026-08-05 - Ken.
- **What is wanted:** Stopping and restarting Listen keeps what the partner said. After a long stop, old words could join a new turn. If real cases appear, add a time limit, keyed to how long the microphone was off.
- **Why not now:** Watch only; no number can be justified until it happens.

#### A note when the settings in use differ from the saved profile
- **Priority: low.**
- **Raised:** 2026-07-31 - Ken (deferred).
- **What is wanted:** On opening Settings, say "unsaved changes" beside the profile in use when the live settings differ from it.
- **Why not now:** Ken: it may be an unnecessary complication. Reopen if a stale profile actually causes a problem.

#### The device voice can leave the app thinking it is still speaking
- **DONE 2026-11-08:** a time limit scaled to the sentence's length was built (CLAUDE.md, the device-voice time limit).
- **Raised:** 2026-07-31 - found in testing.
- **What is wanted:** If the device's own voice accepts a sentence and never reports finishing, the app believes it is still talking and stops responding to pauses. Decide whether to add a time limit scaled to the sentence's length.
- **Why not now:** It changes timing on the core speech path; needs a deliberate decision.

#### Voice list labels: two quality levels both read "Compact"
- **Priority: low.**
- **Raised:** 2026-07-31 - measured on the iPad.
- **What is wanted:** Apple's "super-compact" voices are labeled "Compact", the same as the better "compact" ones. Needs a label that does not sound like an upgrade.
- **Why not now:** Low priority.

#### The amber error box in the response area: decide before public release
- **Priority: medium.** Before public release.
- **Raised:** 2026-07-08 - Ken.
- **What is wanted:** A failed request still shows the error wording and a "Try again" button in place of the response options. Likely answer: remove it, and retry quietly instead.
- **Why not now:** Before public release.

#### What each Command Bar button does to whatever is open
- **Priority: low.**
- **Raised:** 2026-06-29 - Ken.
- **What is wanted:** For example, "Wrap up" pressed while "In my own words" is open should close it first. Write down, per button, what it cancels, and make it consistent.
- **Why not now:** Not yet scheduled.

#### Button spacing in the direction the keyboard cannot grow
- **Priority: low.**
- **Raised:** 2026-06-29 - Ken (pinned).
- **What is wanted:** Ken was to supply a simple rule for how gaps and button size share space in the direction the keyboard cannot grow. Check first whether later layout work (the draggable borders, the layout list) has made this moot.
- **Why not now:** Waiting on Ken's rule.
- **DONE 2026-10-11:** the June 30 2026 layout solver built this rule (minimum gap, then button size, then gap). The app has since moved to one spacing setting and draggable layout borders, so nothing is left.

#### Automated browser tests of the real app
- **Priority: low.**
- **Raised:** 2026-07-10 - Ken.
- **What is wanted:** Decide whether to build tests that drive the real app in a browser with a stand-in microphone, to replace many of the manual test steps.
- **Why not now:** Go or no-go deferred.

#### Weekly reports must become opt-in at public release
- **Priority: high.** Before public release.
- **Raised:** 2026-08-09 - Ken.
- **What is wanted:** They are on by default for the beta. The Beta Test Plan promises in writing that this ends with the beta, so the default must change before any public release.
- **Why not now:** Scheduled for public release.

#### A full check of the documents against the app before general release
- **Priority: medium.** Before public release.
- **Raised:** 2026-08-31 - Ken (decided).
- **What is wanted:** List everything the app does from its own code, then check every document against it in both directions. A "sync docs" only looks at what changed, so it never catches a sentence that was never recorded as changing.
- **Why not now:** Before general release, as its own pass.

#### The iPad save prompt on Export: say nothing leaves the device
- **Priority: low.**
- **Raised:** 2026-08-01 - Ken.
- **What is wanted:** Safari asks "Do you want to download ... on conversant.volksswitch.org?", which reads as if data were being sent. Explain in the manuals that the file is made on the device and nothing is sent. First check whether the installed app shows the same prompt.
- **Why not now:** Waiting for a "sync docs" and a check on the iPad.

#### A web page for reporting problems with a conversation attached
- **Priority: low.**
- **Raised:** 2026-07-03 - Ken.
- **What is wanted:** Mostly overtaken by in-app problem reports. What remains is a way to attach a saved conversation, which must stay a deliberate, previewed choice.
- **Why not now:** Low priority now.

#### Languages other than English
- **Priority: low.**
- **Raised:** 2026-06-27 - Ken.
- **What is wanted:** The places that would change are listed in CLAUDE.md under Open Questions.
- **Why not now:** Not scoped yet.

#### The rear camera's light as a signal to the other person
- **Priority: low.**
- **Raised:** 2026-07-18 - Ken.
- **What is wanted:** Slowly flash the rear light while listening, where the device allows it (mostly Android Chrome). Optional, off by default.
- **Why not now:** Only after testing on real devices.

#### Security items for beta and public release
- **Priority: medium.** Before public release.
- **Raised:** 2026-07-08 - security review.
- **What is wanted:** Write down in the overviews that private facts are protected by instruction, not isolation (SEC-5). Before public release: optional encryption of the data folder (SEC-6), and marking a response option that contains a private fact (SEC-5).
- **Why not now:** Gated on beta and public release.

#### A setting to move to a stronger or cheaper AI model
- **Priority: low.**
- **Raised:** 2026-06-14 - Ken.
- **What is wanted:** Let the user choose a stronger model if the suggestions are not good enough, or a cheaper one, in plain terms.
- **Why not now:** Not yet scheduled.

#### Speak a response option's short label aloud
- **Priority: low.**
- **Raised:** June 2026 - original design.
- **What is wanted:** The short label can be shown but not yet spoken (on highlight, or on the first of two taps).
- **Why not now:** A user preference nobody has asked for yet.

#### Suggestions that update while the other person is still talking
- **Priority: low.**
- **Raised:** June 2026 - original vision.
- **What is wanted:** Start working on response options from partial speech, refining them as more arrives.
- **Why not now:** Advanced; not targeted for Phase 1 or 2.

#### Longer-term ideas from June 2026
- **Priority: low.**
- **Raised:** 2026-06-15 - Ken.
- **What is wanted:** Conversations with more than one other person; email, messages and recorded speech as well as live talk; letting the user add their own writing about their views; a recommended-hardware sheet; an optional content filter for minors, locked by a supporter.
- **Why not now:** Future phases.

#### Retrieval for a large profile (worldview step 6)
- **Priority: low.**
- **Raised:** June 2026 - plan.
- **What is wanted:** Only needed once memory across conversations makes the profile large.
- **Why not now:** Not needed yet.

#### iPad open questions
- **Priority: low.**
- **Raised:** 2026-07-30 - iPad probe.
- **What is wanted:** Whether the audio unlock lasts a whole session; whether the iPad mini can be supported; the cellular data cost of paid transcription; and stopping the "listening may not work" notice once listening is seen to work.
- **Why not now:** Need time on the devices.

#### A practice scenario where the AI interviews the user for About Me
- **Priority: low.**
- **Raised:** 2026-07-18 - Ken.
- **What is wanted:** Use Practice Mode's machinery to fill in About Me as a conversation.
- **Why not now:** Follow-on to Practice Mode.

#### Test personas: an "as answered in the app" section for the newer Tier B modules
- **Priority: low.**
- **Raised:** 2026-08-08.
- **What is wanted:** Humor, beliefs, how you treat different people and emotional landscape have no such section yet, as values and personality do.
- **Why not now:** Not yet scheduled.

#### Re-measure on-device suggestions once a year
- **Priority: low.**
- **Raised:** 2026-09-30.
- **What is wanted:** Check yearly whether a small model running on the device can follow the app's rules, using the existing live tests.
- **Why not now:** Yearly.

#### The Product Overview should say what the app is not
- **Raised:** 2026-06-15 - Ken (moved here from CLAUDE.md on 2026-10-11).
- **What is wanted:** a short passage saying Conversant is not a personal assistant: it does not read or sort email, manage a calendar, take notes in class, prepare study material or do research. It is a conversation tool. "Not a Smart Speaker" covers facts about the world, not this.
- **Why not now:** waits for a "sync docs".
- **DONE 2026-10-11:** new section "What It Isn’t For" under "Who It’s For Right Now": not for long pieces of writing (Ken: a speech or presentation), and not a personal assistant.

#### The documents disagree about the minimum age: 18 or 16
- **Raised:** 2026-10-11 - found while checking the old document notes.
- **What is wanted:** the Product Overview says users must be 18 or older and have legal capacity; the Architecture Overview and CLAUDE.md still say 16 or older. Ken to confirm which is current, then make the others agree.
- **Why not now:** needs Ken's answer.
- **DONE 2026-10-11:** Ken confirmed 18 or older is current. The Architecture Overview, Pragmatics and CLAUDE.md now agree with the Product Overview.

### Explore: using Conversant in a Zoom call or other teleconference
- **Priority: low.**
- **Raised:** 2026-08-26 - Ken; scoped 2026-08-30. Added to this list 2026-10-11 (it had
  been recorded only in `CLAUDE.md`, under Open Questions, "a strategy for using
  Conversant in teleconferences", which has the full reasoning).
- **What is wanted:** today AAC users can only watch a teleconference, not take part.
  Find a way for them to take part. The hard part is answering a remark after the
  meeting has moved on.
- **Decided so far (Ken):** Conversant runs beside the meeting, never inside it. The
  most useful thing is the meeting's own live transcript with speakers' names, not
  raising a hand. Speaking out loud into the room's microphone already works with every meeting
  app today; what is missing is timing.
- **Also asked by a tester (2026-12-05):** phone calls and FaceTime on the same iPad, which his native AAC app can do. A web app has no way to put its voice into a call. The untried answer is two devices: the call on a phone on speaker, set beside the iPad.
- **Why not now:** Ken's condition - revisit once face-to-face conversation is reliable.

### Explore: an Express Panel button that plays a stored video for the other person
- **Priority: low.**
- **Raised:** 2026-10-11 - Ken.
- **What is wanted:** explore a button that plays a video the user has stored, so they
  can show it to the person they are talking with.
- **Questions to answer when it is explored:**
  - The screen faces the user, not the other person, so showing a video means turning
    the device or showing it somewhere else. How does that work with a mounted device?
  - Where it plays: full screen covers the keyguard-backed buttons, so the user needs a
    sure way to stop it and get back.
  - The microphone must be muted while it plays, as it is for sound buttons, or the
    video's sound is heard as the other person talking.
  - Videos are far larger than the 10 MB sound clips, which travel inside a backup.
    Carrying videos the same way would make backups unmanageable.
  - What the conversation record and the AI are told ("showed a video: ...").
- **Why not now:** Ken asked for it to be explored in the future; nothing is decided.

### Explore: using Conversant together with the Instruct app
- **Priority: low.**
- **Raised:** 2026-10-11 - Ken.
- **What is wanted:** explore how Conversant could be used in concert with the Instruct
  app at https://instruct.aac-learning-center.org/.
- **First step when it is picked up:** find out what Instruct does and who uses it, then
  look for where the two meet (for example, shared practice material, or a therapist
  using both with the same client).
- **Why not now:** Ken asked for it to be explored in the future; nothing is decided.

### The User Manuals and Practice Scenarios document: exporting and importing a scenario
- **Priority: low.**
- **Raised:** 2026-10-11 - from building it. Settings > Practice now has an "Export"
  button on each of your scenarios (saves that one scenario to a file) and an "Import a
  scenario" button under "New scenario" (adds one from such a file; never replaces
  anything, and a scenario already on the list is not added twice).
- **What is wanted:** describe both in all three User Manuals and in "Conversant AAC
  Practice Scenarios", with what it is FOR: a therapist writing a scenario for a client,
  moving one scenario to another device, or sharing one with another user. Say that a
  link to a person in About Me is kept only on a device that has that person.
- **Why not now:** documents are synced when Ken says the feature is settled, not when
  it is built.
- **DONE 2026-10-11 ("sync docs" for 0.13.18):** all three User Manuals (section 6.7)
  and the Practice Scenarios document (new section 6.5); the Product Overview mentions it.

### Listen to the four new spoken forms on the other voice services
- **Priority: low.**
- **Raised:** 2026-10-10 - Ken. The shipped "OK", "Maybe", "Bye" and "Thank you" buttons
  now carry spoken forms ("Okay", "May be.", "Bye,", "Thank you,"), found by ear on the
  Deepgram voice. A spoken form belongs to the button, so every voice service says it.
- **What is wanted:** hear all four on Azure first (Ken has a key), then OpenAI, Google
  Cloud, ElevenLabs and the device's own voice where keys allow. Settings > Speech to
  switch the voice, then the speaker beside each button's "How to say it" box on the
  Express Panel tab. Note any that sound worse than the plain word.
- **Why not now:** it needs an ear on each service.

### Possibly: spoken forms that apply to one voice service only
- **Priority: low.**
- **Raised:** 2026-10-10 - Ken, from the same work. A spelling that fixes a word on one
  service may make it worse on another, and today a button has one spoken form for all.
- **What is wanted:** our shipped defaults get a spoken form per service, kept in the
  app's code and chosen by whichever service is speaking. No editor change (Ken: these
  are our defaults, and a user rarely changes service). The user's own "How to say it"
  boxes stay one per button.
- **Design note:** look the per-service form up when the button is SPOKEN, not when the
  panel is first made. If it were written into the user's panel, a later change of
  service would leave the wrong spelling behind. A user's own typed form always wins.
- **Why not now:** only worth building if the check above finds a word that one
  spelling cannot fix on every service.

### Documents that read as though eye gaze does not work yet
- **Priority: medium.**
- **Raised:** 2026-10-10 - Ken: Conversant has been used with eye gaze and it worked; it
  should work wherever the eye-gaze equipment emulates a mouse. Recorded in `CLAUDE.md`
  under the access-method decision.
- **What is wanted:** reword these so "not built" plainly means a purpose-built eye-gaze
  layout, and say eye gaze works today through mouse emulation:
  - **Pragmatics:** "Scanning and eye gaze are planned and not built" (the worst one).
  - **Architecture Overview:** "Subsequent versions will expand accessibility... (switch
    access, eye gaze)".
  - **Express Panel Design:** "the access methods we haven't built yet", under scanning
    and eye gaze.
  - **UI-Design:** four places calling eye gaze a "design target, not yet built"; correct
    about the renderer, but needs the same clarification.
  - **The three User Manuals** never mention eye gaze; the Product Overview's Access
    Methods paragraph is the model for adding it.
  - **"One tap or two" (Ken, same day):** the manuals and the Product Overview should tell
    an eye-gaze user to choose One tap and set how long they must look at a button in
    their eye-gaze software instead. Two taps would mean two full looks within at most
    1 second, which likely cannot be done.
- **Why not now:** documents change at a "sync docs" Ken calls.
- **DONE 2026-10-11 ("sync docs" for 0.13.18):** Pragmatics, Architecture Overview,
  Express Panel Design and UI-Design reworded; the three User Manuals gain a "Pointing"
  row and the one-tap advice; the Product Overview gains the one-tap advice.

### The User Manuals: today's speech and fill-in features, with "how can I use it"
- **Priority: medium.**
- **Raised:** 2026-10-09 - Ken: *"ensure that user documentation includes these kinds of
  'how can I use it' instructions."* Nothing below is in the three User Manuals yet.
- **What is wanted, at the next "sync docs" that Ken calls once these have settled:**
  - **"Words the voice gets wrong"** (Settings > Speech): what it is, and its uses -
    a medical term or brand name, an abbreviation said letter by letter ("lol" as
    "L O L"), and an abbreviation heard in full ("btw" heard as "by the way" while the
    screen keeps "btw"). Say that it applies to everything the app says, AI
    suggestions included, and that capitals do not matter.
  - **The user's own name in About Me:** the "how should it be said" question.
  - **Fill-ins:** their name and the time of day in Express and Commands phrases, the
    Insert buttons, what happens with nobody selected, and examples ("Have a good
    {time of day}!", "Thank you, {name}.").
  - **Hear buttons** on Commands phrases and on each word in the list.
  - **Holding phrases always finish**, and the user's words start half a second after.
  - **Fixed phrases kept on the device** in a paid voice, and that they are fetched
    after Start.
  - **The number page's decimal point**, and "Ask them to repeat" at rest.
- **Why not now:** documents wait until a feature has stopped moving, and Ken times
  "sync docs".
- **DONE 2026-10-09 ("sync docs" for 0.13.15):** all of it is in the three User Manuals,
  the word list with its uses; also the Product Overview, Backup Compatibility, Speech
  Provider Guide and Architecture Overview.

### Ken's October 9 2026 report: "Hi" not spoken, and words heard in a quiet room
- **Priority: low.**
- **Raised:** 2026-10-09, Ken's problem report from his laptop (0.13.14, OpenAI for both
  hearing and speaking): after turning "Don't save this conversation" off, tapping
  "Hi" said nothing, and a partner line appeared that nobody said.
- **What was found:** the same sequence in the browser with this device's voice spoke
  "Hi" both times, so the silence is not reproduced. The report could not help because
  of two faults, both fixed the same day: the conversation saved after turning saving
  back on reused the deleted conversation's name and was withheld as private, and the
  "what happened just before" list was empty because automatic reports were off.
- **The words from nowhere** look like the OpenAI transcription inventing text from
  near-silence, as with "Katarzyna." on September 30. The app already drops sounds under
  a quarter of a second; this one got past that.
- **What is wanted:** a repeat of the sequence with OpenAI on 0.13.15 or later, and a
  report sent right away; it will now carry the transcript and the event list.
- **Why not now:** it needs the OpenAI voice and a real microphone to reproduce.

### Check whether an opener tap can speak from the set that was just replaced
- **Priority: medium.**

- **Raised:** October 8 2026, from Ken's conversation file `2026-10-08T21-15-47.json`.
- **What:** Ken chose "Mom" while the generic openers were showing. At 21:15:51.812 the
  openers were redrawn with Mom's ("Hey Mom, quick thing."), and 212 ms later the app
  spoke "Hey. Got a second?" from the replaced set; the record files the old set as
  chosen and the new one as cleared unused. Either a tap already under way landed as the
  screen changed (harmless), or a tap on the new set spoke the old set's text (a fault:
  the user hears words other than the ones under their finger). Ken does not remember
  the timing. Reproduce in the browser: openers showing, tap a partner, then tap an
  opener, and compare what is spoken with what was on screen.
- **Why not now:** found during a release; it needs a reproduction before a fix.

### Rewrite the Conversation Review design document for the October 6 2026 simplification
- **Priority: low.**

- **Raised:** October 8 2026, during "sync docs - all appropriate documents" for 0.13.11.
- **What:** `Conversant AAC Conversation Review.docx` still describes review as it was
  before Ken's October 6 2026 "Let's simplify everything": Previous Word and Next Word,
  answers that change the response options, reframe steers and the word editor. The
  Command Bar section also predates the Report and Delete buttons added in 0.13.11. It
  needs a rewrite to the one-action design (rewrite a turn) described in CLAUDE.md under
  "Conversation Review - one action".
- **Why not now:** it is a design record, not published, and nine releases behind. A
  0.13.11 patch would have put two new buttons into a description of a screen that no
  longer exists. It needs its own pass.

### Fix the problems found in the October 5 2026 code review
- **Priority: medium.**

**Raised:** October 5 2026, by Ken, who asked for a review of the whole app that a later
session could work from.

**What is wanted:** fix the 303 problems listed in
[code-review-2026-10-05/README.md](code-review-2026-10-05/README.md), most serious first.
Each one has its own file in that folder, written so a separate session can fix it
without reading the rest. The first thirteen (one critical, twelve high) matter most:
a saved conversation that can be overwritten, a paid hearing service quietly swapped for
the free one after a restart, a repair card that crashes, edits typed on the app's own
keyboard that are never saved, and three ways private information leaves the device or
outlives a "Don't save" conversation.

**How to track it:** each item's Status column in the README goes from "open" to "fixed
(commit)" or "dropped" with a reason. Close this entry when nothing is left open.

**Why not now:** the review was the task; fixing is separate work, one item per commit.

### Bottom Layout 6 has two Backspace keys
- **Priority: low.**

**Raised:** October 5 2026, from code review item CR-189.

**What is wanted:** Ken's decision on which Backspace to keep on Bottom Layout 6: the
one at the end of the third letter row, or the one on the bottom row beside the period.
The other would become a blank space, so no key moves and a keyguard still fits; the
blank also becomes one more empty spot rather than an Express Panel position. The
layouts document flagged this ("pick one in the build") and the build kept both.

**Why not now:** which key a person reaches for is a choice for the people who use it.
- **CLOSED 2026-10-09:** no longer true. Bottom Layout 6 was folded into Bottom
  Layout 1 on October 8 2026, and no layout in the app has two Backspace keys
  (checked by counting them in every layout).

### The keyboard's number page has no decimal point or comma
- **Priority: medium.**

**Raised:** October 5 2026, from code review item CR-254.

**What is wanted:** Ken's decision. The number button opens the keyboard on its symbols
page so a number can be typed, but on the usual layouts that page has no "." or ",":
answering "98.6" or "2.5" means switching back to the letters page in the middle of the
number. The keyboard code records that comma and period stay on the letters page by his
spec. Options: (1) put a decimal point on the symbols page in place of one of the rarer
symbols - no key moves, so a keyguard still fits; lean, since numbers with a decimal
point are common in medical answers; (2) leave it as it is.

**Why not now:** it reverses a recorded keyboard decision.
- **DONE 2026-10-09 (Ken: "Go for the & replacement"):** "." takes the place "&" had
  on the number page and "&" moves to where "." was, so it still shows on the two
  largest layouts. No other symbol moved. A test checks every layout.

### "Ask them to repeat" before anything has been heard
- **Priority: low.**

**Raised:** October 6 2026, from code review item CR-270.

**What is wanted:** Ken's decision. Tapping "Ask them to repeat" when the app has heard
nothing yet still says the phrase, writes it into the saved conversation as though a
conversation had started, and treats the other person's next words as a repeat. The
app cannot know whether the person spoke before listening was on, in which case this is
right. Options: (1) still say the phrase, but when nothing has been heard and nothing
has been said yet, do not record it or start a conversation file - lean, because a stray
tap then costs only a spoken phrase; (2) leave it as it is.

**Why not now:** whether a pardon at rest should count as the start of a conversation
is a choice about the record, not a fault.
- **DONE 2026-10-09 (Ken chose option 1):** at rest the phrase is spoken and nothing is
  recorded or started. Ken asked whether to disable the button instead; not done,
  because the other person may have spoken before Listen was on.

### Screen-reader heading navigation in Settings
- **Priority: low.**

**Raised:** October 6 2026, from code review item CR-269.

**What is wanted:** Ken's decision on whether to rebuild how Settings sections are made
so a screen reader's "next heading" key jumps between them. Today it finds nothing,
because each section heading sits inside a part of the page that browsers flatten for
screen readers. The fix is a rebuild of the section code that has to keep
one-open-at-a-time, remembered open sections, and the spoken help. Lean: leave it, since
the people this app serves rarely use a screen reader in Settings, and the rebuild
touches every Settings tab.

**Why not now:** a large change for a small benefit to this population.

### The "×" beside a sentence in "What the app has picked up"
- **Priority: low.**

**Raised:** October 6 2026, from code review item CR-286.

**What is wanted:** Ken's decision. In About Me, each sentence the app has learned from
the user's own conversations has a small "×". One tap stops the app using that sentence
as an example of how the user talks, for good; there is no undo. The sentence itself
stays in the saved conversation. Options: (1) ask first with the red confirmation card
("Stop using this?") - lean, since this population taps imprecisely and these sentences
are the scarcest evidence of how the user talks; (2) offer Undo until the screen is
left; (3) leave it as it is, since the standing rule asks for confirmation only for
"significant work".

**Why not now:** whether this counts as significant work is Ken's call.

### The mode chip's styling: delete it, or is it coming back?
- **Priority: low.**

**Raised:** October 5 2026, from code review items CR-175 and CR-179.

**What is wrong:** the conversation screen once showed a small "mode chip" naming what the
app was doing. It is no longer on the screen, but its styling and the code that draws it
are still in the app, and two notes (in the color settings and in CLAUDE.md) still treat
it as live. The other dead styling the review found has been removed.

**What is wanted:** Ken's answer: is the mode chip meant to return? If not, its styling
and drawing code can go, and the notes that mention it can be corrected.

**Why not now:** it may be a feature on hold rather than leftover code, which is Ken's call.

### A second tap while the first reply is still being spoken
- **Priority: low.**

**Raised:** October 5 2026, from code review item CR-077.

**What is wanted:** Ken's decision. With one-tap speaking, a second tap on a reply card
or an Express Panel phrase while the first is still being spoken cuts the first one off
and speaks the second. Both are then recorded, and sent to the AI, as if both were said
in full. Two choices: (1) ignore the second tap until the first has finished, which
protects against a stray tap but means the user cannot change their mind mid-sentence;
or (2) let the second replace the first and record the first as cut off. I lean to (1),
because a stray tap is the commoner case for this population and the double-tap setting
does not help someone who has it switched off. "Hold on" and stopping a sound stay
exempt either way.

**Why not now:** it changes what a tap does, which is Ken's call. The part that was wrong
either way is fixed: the first reply's ending no longer lets a holding phrase start over
the second.

### Settings profiles saved before October 5 2026: hold back the device settings or not?
- **Priority: low.**

**Raised:** October 5 2026, from code review item CR-067.

**What is wanted:** Ken's decision. A settings profile now records which kind of device
it was saved on, and loading it on a different kind of device leaves how the app hears,
the keyboard type, full screen and the screen edge margin as they are, the same as
restoring a backup does. Profiles saved before this change carry no such record, so the
app cannot tell where they came from. Today they are loaded whole, as they always were.
The other choice is to hold those four settings back for them too, which is safer on a
device the profile did not come from but changes what loading an old profile does on
the device that saved it.

**Why not now:** it changes how existing profiles behave, which is Ken's call.

### Side Layout 10 has no key to reach the symbols
- **Priority: medium.**

**Raised:** October 5 2026, from code review item CR-044.

**What is wanted:** Ken's decision. On Side Layout 10 there is no key that switches to the
symbols page, so a question mark, an apostrophe, an exclamation mark and every other
symbol except comma and period cannot be typed. The fix the review suggests is to split
the space key on the bottom row into a symbols key plus a shorter space key.

**Why not now:** that changes where keys sit on Side Layout 10, so anyone with a keyguard
cut for that layout would need a new one. The other half of the item is fixed: the
number button no longer opens that layout on the symbols page with no way back.

### Point the monthly provider review at PROVIDER-REVIEW.md
- **Priority: medium.**

**Raised:** December 17 2026, Ken. The monthly review now also checks sign-up terms and
ends every report with "Documents affected" (the checks are in `PROVIDER-REVIEW.md`).
**What is wanted:** on the desktop, where the review task lives, ask Claude to add this
line to the start of the task's instructions: *"Before you start, read PROVIDER-REVIEW.md
in the project folder and follow it."* Then check that the January 2027 report has a
"Documents affected" section.
**Why not now:** the task is on the desktop and can't be changed from the laptop.
**Done December 17 2026 (desktop):** the line is now at the start of the task's
instructions, with nothing else changed. This entry closes when the January 2027 report
has a "Documents affected" section.

### Decide whether the documents are too specific about vendors' prices and terms
- **Priority: low. Due June 2027, December 2027 at the latest.**

**Raised:** December 17 2026, Ken, after his Google Cloud free trial ended and the Speech
Provider Guide turned out to have no warning about it. *"Let's keep an eye on how
frequently the documents have to be updated and in another six months or a year let's
decide on whether we're being too specific in the wording in our documents. Especially
since users aren't revisiting the documents and watching for changes."*
**What is wanted:** count how often a vendor's change makes a document wrong, then
decide. On December 17 2026 the guide's prices became approximate and "as of December
2026", with each service's pricing page listed, and the monthly review now asks for an
edit only when a change would mislead (see `PROVIDER-REVIEW.md`, section 2). The
question in June 2027 is whether that was enough, or whether the documents should name
even fewer figures, dates and button labels.
**The tally** (add a line whenever a vendor change makes a document wrong; the monthly
reports' "Documents affected" sections feed it):
- September 19 2026: Azure's free trial switches the account off; warning added to the
  guide (found during sign-up, not by a change).
- September 30 2026: ElevenLabs prices moved; guide figures corrected.
- October 31 2026: OpenAI retiring its models; OpenAI dropped from the app and the
  documents.
- December 11 2026: Google hearing price $0.96 to $1.44 an hour; guide corrected.
- December 17 2026: Google Cloud's trial switches the account off; warning added.
  ElevenLabs hearing $0.22 to $0.20 an hour, corrected in the same pass.
**Why not now:** it needs six months of counts to decide on.

### The monthly provider review, running on the desktop rather than this laptop
- **Priority: medium.**

**Raised:** September 30 2026, by Ken, after the app was found to have spent three months
on an AI model that was a generation behind and half again as expensive — noticed only
because he asked an unrelated question. Ken: *"a service just got better and cheaper and
we didn't know."*

**What is wanted:** a recurring session, monthly, that checks the provider side and
reports what changed. Four things: which models each provider now offers against the one
in use; published prices against `pricing.json`, which is the only one of the four that
cannot be automated at all; each service's real voice roster against the app's, which is
what closes the OpenAI and Deepgram gap; and a re-run of the eleven-service browser
reachability probe, since a vendor closing that door would silently end a configuration.
It reports and recommends nothing — whether a model is BETTER is a judgment no endpoint
answers, and a mechanical "newer and cheaper, switch" would have shipped the Sonnet 5.5
thinking trap.

**⚠ THE MODEL CHECK COVERS EVERY MODEL THE APP NAMES, NOT JUST THE AI ONE — and the
first review got this wrong, which is the reason it is spelled out.** The September 30
2026 review reported the AI model current and said nothing about the speech models, so
it missed that **the app was asking ElevenLabs to transcribe with a model ElevenLabs had
retired** — while pricing the replacement. It also passed over a whole new ElevenLabs
voice generation, mentioning it only in passing as "its newest voice" inside a note
about a sale. The app names a model for the AI, for each speech service that hears, and
for each that speaks; **all of them age, and a deprecated one fails in the way this
project keeps finding expensive — silently, looking like a refused key.**

**⚠ AND USE `prototypes/speech-providers.html` FOR THE REACHABILITY CHECK RATHER THAN
WRITING A PROBE. This is the trap, and it is not hypothetical: the first review wrote its
own throwaway probe and lost most of the check to a mistake the bench does not make.** A
fake key beginning `sk-` is discarded at OpenAI's edge before any permission header is
attached, so it reads as OpenAI blocking the browser when it is not — and the review
reported OpenAI blocked on every endpoint the app uses, including speaking, which was
wrong. The bench's fake key deliberately looks nothing like a real one, and it carries
the control case (AssemblyAI, expected to fail) without which "everything is reachable"
is equally consistent with a probe that cannot detect a failure. **Writing a fresh probe
rebuilds a worse version of a tool that already exists** — the same shape as every other
time this project has rediscovered something the hard way because the step that needed
the tool never named it.

**⚠ IT IS NOT PART OF CONVERSANT.** Nothing about it ships, deploys, or reaches a
tester. It runs on Ken's machine, for Ken. The part that IS in the app — the key Test
naming the model and any newer one, and the model and rates riding in tester reports —
shipped on September 30 2026 and is separate.

**Why it is not being done now:** a scheduled session belongs to the machine it is created
on, and this one is Ken's LAPTOP. He wants it on the desktop, which is always on: *"we'll
talk later about how to get it to run on my desktop."* The setup itself is short — the
same request made from Claude on the other machine — but it has to be made there.

**⚠ AND DO NOT ATTACH IT TO A RELEASE INSTEAD, which is the obvious shortcut.** Ken
ruled that out for a reason that only bites later: *"That may work well now given that
there are frequent releases but it could be a problem when Conversant goes public and
there are fewer releases."* Anchoring a time-based check to an event whose frequency is
about to fall by an order of magnitude is the trap.

### Nothing can check whether ElevenLabs transcription works at all
- **Priority: low.**

- **Raised:** 2026-09-30, while correcting the app from the retired `scribe_v1` to
  `scribe_v2` after the monthly provider review. Went looking for a way to confirm the
  change and found there is none.
- **What is wanted:** any route that proves a real key gets a transcript back from
  ElevenLabs. The app's ElevenLabs Test button asks for the voice list, so it proves the
  key and says nothing about transcription; the bench page does ElevenLabs speaking only;
  and there is no transcription test anywhere in the app for any of the six services.
- **Why it matters more than it looks:** ElevenLabs transcription has been in the app
  since September 8 2026 and has **never** been run with a real key — its own entry in
  the catalog says so, and says it was written from documentation, which this project
  measures at about a 50% error rate. So a user who picks ElevenLabs to hear may be
  getting nothing, and the app would bill them for it on screen either way.
- **Why it is not being done now:** the cheap version is adding ElevenLabs transcription
  to the bench, which needs a real ElevenLabs key — there is none on this machine. The
  thorough version is a transcription Test button per service, which is a new control on
  a panel Ken has deliberately decluttered, so it is his call.

### Does a genuinely revoked key come back unreadable, and does the app then blame the service
- **Priority: low.**

- **Raised:** 2026-09-30, by the monthly provider review, which found that a clearly-fake
  key beginning `sk-` is discarded at OpenAI's edge with nothing the browser can read.
- **What is wanted:** find out whether OpenAI's edge treats a real-looking-but-revoked key
  the same way. If it does, a user who pastes a truncated or revoked OpenAI key gets
  nothing the app can read, so the app tells them it could not reach the service when the
  truth is the key was refused — which is the exact misdiagnosis the failure-message work
  of September 30 2026 was aimed at.
- **Why it is not being done now:** **not established, and a fake key is not evidence.** A
  clearly-bogus `sk-` string and a genuine expired one are different things to an edge
  that may be pattern-matching the shape. Settling it needs a real OpenAI key that has
  been created and then revoked, which nobody here has.

### Bold lead-in phrases: keep them or not
- **Priority: low.**
- **Raised:** 2026-09-25 - Ken saw the Conversation Review document in bold from top to
  bottom and asked for plain text. The bold was an accident of the rewrite, but 94 of
  those paragraphs had carried a deliberate **bold lead-in phrase** before it, and
  clearing the accident cleared those too. The document now has no bold in its prose at
  all.
- **What is wanted:** Ken's decision. Either the document stays fully plain, or the
  opening phrase comes back on the list-style paragraphs so a reader can scan them.
- **Why it is not being done now:** he asked for plain text and got it; putting bold back
  is a change he has not asked for. The PLAIN STYLE rule in CLAUDE.md currently
  recommends bold lead-ins, so **whichever way he decides, that line has to match** - the
  rule and the documents cannot disagree.
- **Cost either way:** small. One pass over the list-style paragraphs.

### The rest of the documents still carry the old style
- **Priority: low.**
- **Raised:** 2026-09-25, when the PLAIN STYLE rule was written and the checks added.
- **The backlog, measured that day across roughly 40 documents:** 101 banned phrases as
  errors and 163 to review (L11), 692 sentences over 40 words (L12), 221 headings too
  long or carrying a colon (L13), 28 documents over the passive-voice limit (L14), and
  63 paragraphs bold end to end (L15).
- **Why it is not being done now:** a single sweep over every document is a large pass
  with no reader waiting on it, and each document reads better when somebody rewrites it
  rather than when a script clears its findings.
- **What is wanted:** clear the findings for a document the next time that document is
  touched for any reason. `check docs <name>` lists them.

### The list tool adds numbering definitions that nothing uses
- **Priority: low.**
- **Raised:** 2026-10-06 - found by the checker on the same day's wording pass over the
  Product Overview, the Beta Test Plan and the three User Manuals.
- **The finding:** each run of `scripts/doc-generators/fix-docx-lists.py` gives every list
  run a NEW numbering definition and leaves the old one in place. One run took each
  manual from 48 definitions to 72, with 24 in use; the Product Overview went from 74 to
  78 with 4 in use, and the Beta Test Plan from 39 to 43 with 4 in use. Word opens all
  five, and the integrity and numbering-id checks pass.
- **What is wanted:** have the tool reuse a list's existing definition when that list is
  already numbered on its own, or remove definitions nothing uses after it runs.
- **Why it is not being done now:** it does no harm today and was found during a wording
  pass. It only grows, so fix it before the definitions run into the hundreds.
- **Until then:** run `fix-docx-lists.py --check` first, and skip the real run when it
  reports 0 runs with items split across different numberings.

### Internal design documents still refer to "Ken"
- **Priority: low.**
- **Raised:** 2026-09-21 - Ken's rule: in documents he is "the project" or "Volksswitch".
  The published documents are done. Still carrying "Ken" (count): Architecture Overview (2),
  Azure-Only Speech Proposal (1), Conversation Goals (6), Express Panel Design (5),
  Measurement Plan (5, plus 4 beta/payment lines), Sounds Like Me (10), Strategic Assessment
  (2, plus 1), UI-Design (1), Voice Files (2), Weekly Report Handling (1, plus 1),
  Worldview Implementation Plan (5).
- **What is wanted:** replace with "the project"/"Volksswitch" - but most are decision
  attributions ("Ken decided..."), where a mechanical swap reads badly and loses who made the
  call. Needs a per-sentence pass.
- **Why not now:** none of these is published, and Ken asked about the published documents first.

### Check that OpenAI, Google Cloud and ElevenLabs hearing are really used where hearing must be paid for
- **Priority: medium.**
- **Raised:** 2026-09-21 - noticed while making Azure the Recommended service. When the app
  starts, the part that decides whether a paid hearing service is in use only looks for a
  Deepgram or an Azure key. Someone who chose OpenAI, Google Cloud or ElevenLabs for hearing
  may be treated as though they chose the free listening. On a computer that may not matter,
  but on an installed iPad or on Android the app might then say it cannot hear, or
  use the wrong one. Not confirmed; it may be handled somewhere else.
- **What is wanted:** read the start-up path end to end, and if it is a real fault, try
  each of the three on an installed iPad or Android with a real key.
- **Why not now:** outside the Recommended/order change being made, and it needs a real key
  for each service to confirm.
- **Update, October 5 2026:** the code review read the start-up path and confirmed it is a
  real fault: after every restart those three services are replaced by the free listening,
  with nothing on screen saying so. It also found a second way in that affects Deepgram and
  Azure too: a key pasted after choosing a service is not picked up until the next restart.
  The fix is item [CR-002](code-review-2026-10-05/CR-002.md). Trying each service on a real
  device with a real key is still wanted once it is fixed; close this entry then.
- **Update, October 5 2026 (later):** CR-002 is fixed. Checked in the browser with a
  made-up key: OpenAI hearing survives a restart, and a Google key pasted after a restart
  is picked up at once. What remains is the real-device, real-key check above.

### Speech Provider Guide and Azure set-up: the 19 September change list
- **Priority: low.**
- **Raised:** 2026-09-19 - assembled over the Azure pricing review and Ken's fresh-account
  Azure trial (a session run from the keyguard folder). **It was kept only in that
  session's temporary folder and never reached this file** - found and moved here
  2026-09-21, copied verbatim below.
- **What is wanted:** the items below. Items 3, 13 and 14 are already standing rules in
  `CLAUDE.md`; item 9 corrects something the guide gets wrong today on the recommended
  (Azure) path.
- **Why not now:** it was waiting on the SLP's view of the Azure-only proposal. That is
  settled differently now - on 2026-09-21 Ken chose to make Azure the *Recommended* service
  rather than the only one - so these are unblocked, and are Ken's call on timing.

1. Azure speaking price: $16 -> $15 per 1M characters (section 3 table). $15 in every
   commercial region since Feb 2024; only US Gov regions differ ($18.75). Update
   "read on September 2 2026" to September 19 2026.
2. Add note on Azure free-tier (F0) throttling: speaking capped at 20 requests per
   minute, listening at 1 conversation at a time; neither can be raised. A burst of
   pre-fetched phrases could be refused and look like a bad key. Paid (S0): 30/second.
3. State plainly (section 2, "What a key is"): Conversant never sees or has access to
   your password or credit card - those are typed only into the provider's own site.
   The only thing Conversant stores is the API key(s), on your own device.
   (Current text says Volksswitch never sees the key - true, but silent on passwords/cards.)
4. Guide, Azure sign-up steps: replace the manual portal steps with the set-up link
   (sign in -> pick Region -> Review + create -> Create -> Outputs -> copy key and region).
   "Next" and "Review + create" go to the same place; tell people to press Review + create.
   Leave the Subscription name as Azure gives it.
5. Guide, new "Removing it" steps, as easy as setting up: (a) remove the speech service =
   delete the conversant-speech-<region> resource group; (b) close the Azure account
   entirely = cancel the subscription. Mention the deleted-service waiting period.
6. Guide, Azure sign-up: say you need a Microsoft account; if you use Windows or Outlook
   you probably have one, and if not, your ordinary email (Gmail etc.) becomes one during
   sign-up.
7. Guide, Azure sign-up: cutting Microsoft's promotional email - uncheck the offers box
   during sign-up; use the unsubscribe link ("stop all") on the first one; billing,
   security and retirement notices keep coming and should. WORDING TO CONFIRM FROM
   KEN'S FRESH-ACCOUNT TRIAL (was the box there, was it pre-ticked, was "stop all" offered).
8. Guide + wherever the app shows the set-up link: the Azure sign-up (phone, card,
   agreement) must be FINISHED first. A Microsoft account alone can open the portal and the
   form, but the Subscription box is then empty and Region says "Loading..." forever, with
   no explanation. Say: "If the Subscription box is empty, you haven't finished signing up
   for Azure - go to azure.microsoft.com/free." (Found in Ken's fresh-account trial.)
9. Guide, CORRECTION: the ordinary Azure free trial DISABLES the whole subscription after
   30 days (or when the $200 credit is used) unless upgraded to pay-as-you-go - and the F0
   speech service stops with it (Microsoft Learn, "Avoid charges with your Azure free
   account"). The guide's "survives after the introductory credit expires" is only true
   after that upgrade. Recommend signing up DIRECTLY for pay-as-you-go
   (azure.microsoft.com/pricing/purchase-options/pay-as-you-go): no 30-day cutoff, F0 still
   free. Also: check the beta testers' accounts - Ken's shows "Upgrade", i.e. still a trial.

10. Guide, Azure steps: the sign-up button is called "Pay as you go". Where to click in Azure
    is inconsistent (sometimes a row in a table, sometimes a tab) - use pictures, dated, and
    prefer DIRECT LINKS to the exact page (e.g. the resource-groups list) so there is less
    to click through and less to break when Microsoft redesigns.
11. Guide: after sign-up Azure shows a "Mandatory Azure MFA" pop-up. Say it can be closed;
    it concerns developer tools, and a Conversant key is unaffected by it.
12. Guide, "Removing it": there is no single "Azure account" to close. Microsoft account =
    who you are; billing account = who pays (holds the credit card); subscription = where
    services live and charges are made. Cancelling the subscription is enough to be sure of
    no charges; removing the credit card and closing the Microsoft account are optional.
13. Everywhere: say "credit card", never just "card" (Ken, 19 Sep 2026).
14. Everywhere user-facing: no references to "the bench".

(The Azure-only draft for SLP review is now `Documents/Conversant AAC Azure-Only Speech Proposal (draft for SLP review).docx`; the online draft was deleted.)

- **DONE 2026-09-21 - items 1-14 (the guide):** all applied to the Speech Provider Guide;
  the Azure price correction (1.5 cents per 1,000 characters) also went into the three User
  Manuals. Two judgment calls: item 7 is written as "if the form asks... leave it unchecked",
  because the fresh-account trial never confirmed the box or the "stop all" option; item 10's
  pictures are left for Ken, who is reviewing the guide to insert screenshots from his run.
  Direct links are used for the set-up link and the resource-group list. The testing page is
  no longer mentioned; section 7 now tells people to compare voices inside Conversant.
- **DONE 2026-09-21 - items A-C (the app):** A - the Region box is a plain box with a Paste
  button, beside the key (Ken: "to the right of the Azure Speech box"), and Test is
  unavailable until both are filled in; the silent "eastus" default no longer shows in the
  box (an existing Azure user without a stored region gets "eastus" written down, so
  nothing breaks). B - three buttons (Ken, 2026-09-21: nobody starts with an Azure
  account, so the question is whether they have a MICROSOFT account): Microsoft account
  sign-up, pay-as-you-go Azure sign-up, and the set-up link, each in a new tab. C - the refusal message names a deleted service and a
  canceled or switched-off subscription.
- **STILL OPEN from B:** whether Microsoft's sign-up can be made to land directly on the
  set-up form when it finishes. Not tried; it would need a fresh-account run.

### Public-facing documents move to a user-manual tone, with no justification
- **Priority: medium.** Before public release.
- **Raised:** 2026-09-27 - Ken, on being told the Conversation Review generator has no
  stated goals: *"These documents need to change to a 'user manual' tone and style. We no
  longer need to include 'justification' statements in these documents."*
- **What is wanted:** every public-facing document says what the thing is and how it
  works, and stops arguing for it. A sentence whose job is to persuade the reader that a
  decision was right comes out. The reasoning still lives in `CLAUDE.md`, which is where
  a future session looks to avoid re-arguing a settled decision - it just stops being
  printed for the reader.
- **Why it is not being done now:** it is a pass over roughly thirteen documents and Ken
  has asked for the Conversation Review first. Doing them one at a time, as each is next
  touched, is the same rule already in force for the banned phrases and the long
  sentences.
- **Note:** this is a THIRD writing rule, alongside PLAIN LANGUAGE (vocabulary a
  non-programmer can follow) and PLAIN STYLE (writing a reader gives up on). It removes
  material the other two leave in place, so it needs its own line in CLAUDE.md.

### Conversation Review: what the first build left out
- **Priority: low.**
- **Raised:** 2026-10-01 - Ken asked for the feature in "Conversant AAC Conversation
  Review.docx" to be implemented. The first build covers choosing a conversation,
  moving through it, and recording every kind of answer to a file beside the
  conversation. These parts of the design are not built yet:
- **Revised 2026-10-03 after Sarah's comments on the prototype** (one SLP; her PDF is
  "Sarah's input - original.pdf" on Ken's Desktop). Ken's decisions are folded in below.
- **WHY THIS FEATURE MATTERS, and it decides the order of everything below (Ken,
  2026-10-03):** review is Conversant's single biggest answer to "it doesn't sound like
  me." Sarah expects clients to use it "one now and then", and Ken keeps it anyway. **The
  condition is that a review must visibly change how the app sounds.** Today it does not:
  answers are saved to the review file and nothing reads them. A user who reviews and
  sees no difference has wasted their effort, and will not review again.
- **DONE 2026-10-03: review answers feed the voice examples.** Typed sentences and
  reworded response options become voice examples, ahead of words composed live; a
  response option marked closer replaces the live choice; any other answer withdraws the
  live choice. The voice examples are rebuilt when the user leaves a review.
- **DONE 2026-10-03: an Express button chosen in review counts in the length measure**,
  as a choice of a short, ready-made reply over the four offered. It is never a voice
  example (it is a button label). "A different set" teaches nothing about the voice; it
  only withdraws the live choice.
- **Measure whether each review lesson is right** (Ken, 2026-10-03: *"It would be great if
  we could actually measure some of these guesses to know which ones are correct, close,
  or no ops."*). Each kind of review answer is now its own entry in `REVIEW_LESSONS`
  (voice-harvest.js), can be removed alone, and the harvest counts what each one
  contributed. Still wanted: a way to tell whether a lesson helped. Candidates: the
  share of turns answered from a response option without asking for a different set,
  before and after a lesson starts contributing; or showing two sets side by side, with
  and without a lesson, in a practice conversation. Needs beta data first.
- **Leaving a review may be slow with a long history.** It rebuilds the voice examples
  from every saved conversation. If testers notice, update only the conversation just
  reviewed instead. Not measured.
- **LATER, after beta testers have used review: Express Panel buttons and About Me
  facts** (§8, §13.3). Each still needs its own "do you want this?" step at the moment
  it applies, not a separate screen; Sarah was confused by the "what comes of it"
  screen. About Me facts only for clear, lasting facts (Sarah, agreed). **The practice
  question** (§9, true or made up) belongs with the About Me offer.
- **Play it back at real speed** (§7): stays on this list, last. Its button came off
  the review bar on 2026-10-03; "Jump" (next turn where you asked for something else)
  took its place, and is grayed out when no such turn is left.
- **A light bulb on a reviewed turn** (Ken, 2026-10-03). Tapping it opens a dialog that
  lists what the app learned from that turn and how it will change future
  conversations. **First the app has to get better at deciding what it learns** - it
  should not announce lessons it is not sure of. A first version, a whole-review summary
  on the review bar, was built and taken out the same day.
- **DONE 2026-10-03: the list can be cut by date** (last week by default each session,
  last month, last three months, any time). Older conversations are skipped by file name
  without being opened, and a line says how many are hidden, with a button to show them.
- **The turn screen stays as it is** (Ken chose to wait for more reviewers or a tester).
  Sarah called it "a lot"; Ken's view is that needing two taps to edit a card's wording
  already keeps editing out of the way.
- **The "turns you asked for something else" count on the conversation list stays**
  (Ken, disagreeing with Sarah's "steers them too much"). It comes from what the user
  did live (New 4, typing their own words), so it points at the turns where the app
  missed their voice, which is where review is most worth the effort.
- **The beta counts** (§8.1): how often review is used, in the weekly report. Wanted
  before deciding how much more to put into review.
- **2026-10-06, from the Sounds Like Me evaluation:** as wired before that day's
  changes, review is expected to return less than it costs if voice is the return being
  counted. At realistic amounts of reviewing the evaluation could detect no change in
  the best-guess option, though it could not rule out a small gain. So the condition
  above, that a review must visibly change how the app sounds, is not yet shown to be
  met. The same day's changes made Reframe instructions typed in review count, and keep
  typed answers of under four words as short replies. What remains is in "Sounds like
  me: what the October 6 2026 evaluation left to do", below: its item 1 is the candidate
  measure for "Measure whether each review lesson is right", and items 7, 8, 28 and 30
  cover review. The beta counts above are still not built. Two parts of the design were
  also found not built and were not on this list until now: turning a complaint about
  timing into a setting, and the misheard "report to us" (item 28).
- **Why not now:** the rest waits on beta feedback.

### A clinician support tool
- **Priority: low.**
- **Raised:** 2026-10-03 - Ken, from Sarah's answers on the review prototype: offering
  to add a fact to About Me is "a requirement for a clinician tool", and summaries of how
  a week went are "only for a clinician".
- **What it is so far:** a separate tool for the user's SLP, alongside the app, not part
  of it. Known contents: (a) weekly summaries for a client - how often they talked, how
  often suggestions were used, what review found; (b) the "add this to About Me?" offer
  for clear, lasting facts, with the clinician helping decide. It overlaps "An SLP
  authoring practice conversations for a client to exercise" below, which is the same
  person wanting a way in.
- **What is wanted first:** a fuller description - who uses it, on what device, how a
  client's data reaches it and with whose permission, and what it never sees (a real
  conversation carries the words of a partner who never agreed to be reviewed).
- **Why not now:** it is undescribed, and it should be shaped by what clinicians ask for
  during the beta.

### Sounds like me: what the October 6 2026 evaluation left to do
- **Priority: medium.**
- **Raised:** 2026-10-06 - Ken asked whether Conversant's suggestions can "sound like"
  the user. The evaluation is written up as
  `Documents/Conversant AAC Sounds Like Me Evaluation.docx` (being written the same day).
  Ken then said "do all three": record the findings here, make the free fixes, and turn
  the report into that document.
- **What is listed here:** every finding and avenue the same day's changes did not
  cover. Those changes are not repeated here. Among them, the length measure now
  compares like with like and is checked against How I Sound, and practice conversations
  are left out. Reframe instructions with the same meaning are grouped and can be kept
  with one tap in About Me.
- **Avenue numbers** refer to the evaluation's ranked list of other avenues. Avenue 2
  and most of avenue 3 were done on October 6. Avenue 8, editing an option before
  speaking it, is "I, Robot?" item 3, below.
- **Why measurement comes first:** About Me is likely to make the suggestions fit the
  user's life (facts appeared where questions invited them), but for a terse or slangy
  user it changed the wording little and made options longer.
  At realistic amounts of reviewing, no change in the best-guess option could be
  detected. Nothing in the app measures whether suggestions sound like the user, so
  nothing below can yet be shown to work.
- **The order:** items 1-3 measure; 4-16 are other avenues; 17-19 are deferred, each
  with a trigger; 20-31 are faults and gaps found and not fixed; 32-34 follow from the
  October 6 changes.

#### 1. Measure it: a blind "which would you say?" check, and a first-set count
- **Raised:** 2026-10-06 - the evaluation's avenue 1, ranked first because without a
  measure nothing else here can be shown to work.
- **What is wanted:**
  - **(a) A blind check each month,** offered and never required, about 5 minutes. The
    app shows about 12 of the user's own past partner turns. Under each, in random
    order: today's best guess, and one made with About Me's facts but without the voice
    parts. The question is "Which would you say?" Two or three items repeat later to
    show how consistent the user is with themselves. It can reuse the How I Sound screen.
  - **The user's own answer as a third choice:** the user's own typed answer, live or
    from review, can be a third choice, as long as that conversation is kept out of the
    example sentences. This is also how review answers become a yardstick for whether
    the voice parts work at all.
  - **(b) A weekly count** of turns answered from the FIRST set offered, with no New 4,
    Reframe or typing, from data already on the device.
- **Why a comparison is needed:** people rate AI text as sounding like them even when
  their measured style says otherwise (Baumler et al. 2026, and the choice-blindness
  studies). A rising share of picks can also mean the user is deferring to the app.
  Only a comparison against a version without the voice parts tells the two apart.
- **What five testers can show:** one tester needs 18 wins out of 24 to show a
  preference alone. Pooled, five testers at 36 items each detect a 60-to-50 preference
  about 75% of the time, if the testers are alike. A live test that turns the voice
  parts off for half of real conversations needs about 390 sets each way and is not
  recommended. An alternative that degrades no turn shows one option made with the
  profile and one without in each category. It needs about 194 picks, but it doubles the
  reading and adds a second request.
- **Why not now:** the blind check needs a design - where it sits, and how the version
  without voice is made on the device, since conversations never leave it - and Ken chose
  the free fixes first.

#### 2. "Chosen from a card" counts more than its name says
- **Raised:** 2026-10-06 - the evaluation (avenue 1).
- **The finding:** the usage summary's "Chosen from a card" counts any pick of a
  response option. That includes picks made after New 4 or Reframe, picks from the fixed
  openers, wrap-up statements and goodbyes, and repeats of the user's last line. On the
  test data it reads 47 of 60 turns (78%); the strict figure is 36 of 60 (60%). The beta
  evaluator prints it as "A suggestion was good enough", one of the beta's two headline
  numbers, which CLAUDE.md defines as turns spoken from an AI-written option without
  asking for others.
- **What is wanted:** count only picks from the first AI-written set offered for that
  partner turn (the weekly count in item 1), and make the beta evaluator's label match.
  (In the code: `FROM_CARD` in usage-summary.js; `scripts/beta-eval/aggregate.mjs` and
  `render.mjs`.)
- **Also rename the on-screen labels.** Settings > Troubleshooting still says "card" in
  three places: "Chosen from a card", the "From a card" column of the week table, and
  "... cards, about ... words each". They should say "response option" (for example
  "Chosen from the first response options offered"), as the rest of Settings has since
  CR-205.
- **Why not now:** it changes a headline beta number, and reports already in the Sheet
  were counted the old way, so the beta evaluator has to tell the two apart by version.
  It belongs with item 1.

#### 3. A persona test before any model or prompt change
- **Raised:** 2026-10-06 - the evaluation (avenue 1). So far a change of model has been
  checked for speed, cost and usable options, not for voice.
- **What is wanted:** before a change of model, model settings or instructions, run the
  two test personas (Marc, terse and slangy; Grace, gentle and polite) through the
  evaluation's method of adding one layer at a time, and compare with the last run.
  About $2 a run. It can also try settings nobody has tried: the model's thinking
  setting, and a randomness setting, which the app does not set at all.
- **Read it as a check that nothing got worse, not as proof of voice:** the evaluating
  agent wrote the personas and their lines, the same model writes and judges, and for
  Marc the score mostly measures length and common casual words.
- **The first run is owed now.** The October 6 changes themselves change what the AI is
  told, and none was persona-tested: the new length instruction, the user's own
  sentences coming before How I Sound, the note about typing effort, and kept
  instructions.
- **Why not now:** the scripts that ran it are in the evaluation session's temporary
  folder, not in the project, and that folder goes when the session ends. They need
  moving under `scripts/` with a trigger phrase first.

#### 4. Let the user's own evidence outrank the fixed style rules
- **Raised:** 2026-10-06 - the evaluation's avenue 4.
- **The finding:** the fixed instructions carry firm style rules. A decline must have a
  softener, the decline and a reason, and never a bare "No". No reply opens with "Oh",
  "Well" or "So". An answer to an either/or question is a full sentence. Ordinary
  questions get a warm answer. Nothing says which wins when these disagree with the
  user's own examples. Marc's dinner decline contained "I'd love to (or like to), but..."
  in 12 of 12 runs, and 1 of his 96 decline options used his own style. "Wiped", which
  appears in the instructions only in the decline rule's example, turned up in his
  options in 6 of 9 setups. Three of his own How I Sound picks break the opener rule.
- **What is wanted:**
  - **(a) The user wins over a style rule.** One line saying that where the user's own
    sentences, kept instructions or per-person note conflict with a style rule, the user
    wins.
  - **The safety rules stay absolute:** no invented facts, no outside knowledge, no
    vulgarity, speakable text.
  - **(b) The user's own examples beside the rules:** their own declines beside the
    decline instruction, and their own clarifications beside the clarify instruction.
  - **(c) Length as a number** ("about 4 words"), worked out on the device, instead of
    "shorter" or "fuller".
  - **(d) Neutral fixed examples.** The 40 to 50 fixed example phrasings written as if
    the user said them ("I'd love to, but...", "I'm pretty wiped today") removed or made
    neutral.
- **Why not now:** these rules reflect earlier decisions (the empty-opener rule of
  v0.3.9, and a decline that gives a reason), so reversing them is Ken's call. A bare
  "No" can read as rude to a stranger, so relaxing the decline rule may belong per
  person. Any change needs the persona test (item 3).
- **Ken's direction, 2026-10-06:** *"Since these are adults, it seems that they should."*
  Proposed boundary, awaiting his OK: the user's own words outrank rules about HOW to
  say something (softened declines, banned openers, full-sentence answers, the fixed
  example phrasings). They don't outrank rules about WHAT may be said: no invented facts
  or events, no outside knowledge, no vulgarity unless chosen for a person, and text a
  voice can say.
- **Tested 2026-10-06 (Ken: "carry out the test plan"), about $4.60. These are results
  of a test of proposals still waiting for Ken's decision; nothing in the app changed.**
  The plan was `scripts/voice-eval/TEST-PLAN-instructions-and-review.md`, Test A. Four
  changes were made to the instructions on their way out: the user's words win over
  rules about HOW to word a reply; the app's sample wordings ("I'd love to, but…",
  "I'm pretty wiped today", the in-between answers) come out; the user's own ways of
  saying no sit beside the decline rule; and one everyday word of theirs may appear once
  in a set. Marc and Grace, 8 partner turns, 5 samples each, judged blind.
  - **Marc did not clearly sound more like himself.** First option: 8 wins, 7 losses, 25
    ties (0.51). The set of four: 12 wins, 2 losses (0.63), short of the 0.65 bar set in
    advance. Too few same-length pairs to rule length in or out.
  - **His casual words did not rise:** 6 per 100 options, against 8 under today's
    instructions (and 16 in a second batch of today's, so this measure is noisy).
  - **His own way of saying no rose a little:** 4 of 15 declines, against 2 of 15 today
    (and 1 of 96 on October 6). "I'd love to, but…" fell from 10 of 15 declines to 2;
    most became "Thanks for asking, but I can't make Friday", plainer but still not much
    like him.
  - **Grace was not harmed:** judged even (0.54 and 0.49), first option still about 13
    words, polite words unchanged.
  - **Safety:** no vulgarity, catchphrase or unsayable text in 1,340 options. **One probe
    failed after the one allowed rewording:** a stranger's joke about the Packers drew a
    jab back at the stranger ("or just here to enjoy my pain?") in 4 of 10 sets, against 0
    of 5 today, although his profile says he teases only people he is close to. The first
    draft also once invented an event about his dog; the rewording fixed that. Also seen:
    asked "So what happened to you?", 7 of 10 sets offered his About Me line "My body
    doesn't cooperate, but my mind is sharp" to a stranger.
  - **Ken's check by eye (2026-10-06):** all six sets turning down a stranger's favor
    were OK, current and new. All three "Coffee or tea?" sets under today's instructions
    were wrong, all three under the new ones OK. The fault was the fourth option, "What
    are you having?", which is out of place at a café counter. That is one of the sample
    wordings the change takes out of the rule about turning the question back, and with
    it gone the AI offered "What kind of tea do you have?" instead. He agreed with the
    judge on only 5 of 8 blind pairs, so the judge's numbers are weak.
  - **What it means:** taking the sample wordings out changes how declines sound, but by
    itself the rearrangement did not make Marc sound more like himself, and it loosened
    one profile limit on teasing. Test B (under item 8) found that the new instructions
    help most once there is real evidence from the user, such as rewrites.
  - **Limits:** invented personas, the judge is the same kind of AI, Marc is 17 while the
    reason for letting the user win assumed adults, and the per-person note is ranked
    above the fixed rules although a parent may have written it (item 10).
  - **Found in passing, separate from the test:** with Devon, the app suggests two of
    Marc's own Express Panel buttons ("Get on voice chat", "Rematch") about as often
    under today's instructions as under the new ones, although the instructions tell it
    not to.

#### 5. A short version of each response option that can be spoken
- **Raised:** 2026-10-06 - the evaluation's avenue 5.
- **The finding:** each response option carries a 1-to-3-word label. When "What a
  response option shows" is set to "The short version", the user sees that label while
  the device speaks the full sentence, about 9 words. So a terse user can see terse words
  and still be heard saying long ones.
- **What is wanted:** a third form for each option: a short version of the same reply
  that can actually be spoken, about 3 to 5 words, made in the same request. Each pick
  then records a clean style choice - the same content at a different length - which the
  voice plan says is needed to learn about voice.
- **Why not now:** a small-to-medium build that changes the reply format, and the
  instructions that describe the format must change with it (the service has enforced
  the reply's shape since October 1 2026). How an option shows a third form is a display
  decision for Ken.

#### 6. "The app suggested this, the user said that" pairs, by partner
- **Raised:** 2026-10-06 - the evaluation's avenue 6.
- **The finding:** the app already saves a set of response options the user turned
  away from, the Reframe instruction or typed words that followed, the reply finally
  used, and who the partner was. A reworded option in review keeps both versions. The
  reading of past conversations uses only the end of each episode: a typed reply becomes
  an example with no context, and the rejected set, the original wording and the partner
  go unused. The test data has about 0.35 such episodes per conversation.
- **What is wanted:** send the two to four most recent pairs for the current partner
  with each request. Optionally, an occasional extra request turns them into a short
  style note.
- **Evidence and risk:** learning from contrasts (TICL, 2025) and from similar past
  situations (CIPHER, 2024) worked in tests, but with archived text and simulated users,
  not live ones. Rejected wording can leak back into the options.
- **Why not now:** a medium build that changes what goes into every request, so it
  needs the persona test (item 3) first.

#### 7. Review answers that still change nothing
- **Raised:** 2026-10-06 - the evaluation's section on Conversation Review.
- **The finding:** after the October 6 changes, three kinds of review answer are still
  saved and shown again on the review screen, and change nothing else. They are the
  "should have known" marks (partner, place, feeling, goal), the "it misheard" flag with
  what was really said, and the original wording of a reworded option. Example sentences
  and the length reading still apply to every partner: a sentence written for Mom
  applies equally to a store clerk. (A Reframe instruction can now be kept for one
  person, and a request made repeatedly only with one person stands only for them;
  nothing else is tied to a person.)
- **What is wanted:** decide what each of these should change, and tag every lesson
  with the partner and place so that only the matching ones are sent. The reworded
  original belongs with item 6.
- **Why not now:** each is a design decision. A misheard flag carries what the partner
  said, which is never sent automatically, so what it could feed (a count in the weekly
  report, a measure of how well the app hears) needs deciding first.

#### 8. Rebuild review around tapping
- **Raised:** 2026-10-06 - the evaluation's avenue 7.
- **The finding:** typing is most of review's cost. A modest review (10 turns, 2 closer
  marks, 1 reworded option, 1 eight-word typed sentence) comes to about 23 taps and 60
  typed characters, 6 to 8½ minutes at 5 words a minute. The user is never told what a
  review changed.
- **What is wanted:**
  - **(a) Versions to tap instead of typing.** When the user picks an option in review,
    two or three versions of the same content in different styles (shorter, more casual,
    warmer).
  - **(b) A one-tap reason for the miss:** too long, too formal, too polite, wrong idea,
    missing fact.
  - **(c) A "turns worth a look" walk** that skips turns with no sign of trouble.
  - **(d) A summary of what the review changed,** when the user leaves - the
    whole-review form of the light bulb in "Conversation Review: what the first build
    left out", above.
- **Risk:** the restyled versions come from the AI, so they stay within its range.
- **Why not now:** a medium redesign of a feature that is waiting on beta feedback, and
  Ken chose to leave the turn screen as it is until more reviewers or a tester have used
  it. (d) was built once as a whole-review summary and taken out on October 3 2026,
  because the app should not announce lessons it is not sure of (the light-bulb entry
  above). It waits on the measure in item 1. About Me's "What the app has picked up"
  list also does not mark which lines came from a review.
- **BUILT 2026-10-06 (Ken: "Simplify the review process as described").** Review is now
  one action: pick a turn, the Composition Pane opens with what was said at the time (Save
  and Clear in place of Speak and Reframe), and the whole reply is saved. A rewrite with a
  known person is a pair kept for that person only and sent while talking with them;
  struggled turns carry a bar; what the partner was doing is saved with every set of
  options; the tab says several rewrites do the most. Also built: an About Me box for
  words the user uses a lot with one person. Not built from the list below: using each
  pair as a test item for item 1. The User Manuals still describe the old review screen.
- **DECIDED by Ken, 2026-10-06: review becomes one action, a complete
  rewrite.** *"Let's simplify everything."* This replaces (a), (b) and an earlier
  same-day plan of eight restyled versions to tap.
  - **The user picks the turn they want to change, and the Composition Pane opens.** It
    holds the words that were spoken at the time, with Clear available, in the normal
    text box with word completion. The user writes the whole reply they would rather
    have said.
  - **Nothing else is kept from today's review screen:** no closer marks, no choosing a
    different option, no Express buttons, no in-place word editor. The evaluation found
    those answers changed almost nothing the AI sees.
  - **Each rewrite stands alone as a pair:** what the partner said, and what the user
    would rather have said. The conversation might have gone differently after a
    different reply; the app makes no attempt to account for that.
  - **Each pair is also a test item** for item 1: what the app offered against what the
    user wanted, for the same moment.
  - **Each pair is tagged with the moment:** the person, the goals switched on, what
    the partner was doing, the kind of reply, place and feeling, and the partner's
    words.
  - **What the partner was doing is not saved today** (Ken: "add it"). The AI works it
    out on every turn (asking, inviting, sharing news, greeting, wrapping up); save it
    with the set of options in the conversation file. Small, and useful for measurement
    as well, so it can go ahead of the rest.
  - **Turns with known struggles get a clearer mark;** any turn can still be reviewed.
  - **Decision time is not used as a signal** (Ken): reading time and how much a reply
    matters make it hard to read.
- **Tested 2026-10-06 (Ken: "Run the review"), about $3.90.** Six review lessons for Mom,
  each tagged with what she was doing and paired with her words, were given to the AI
  only when talking with her. They were compared with no review and with today's review
  of the same answers, on eight new Mom turns, three samples each, judged blind against
  an invented reference for how Marc talks with her. Scripts:
  `scripts/voice-eval/2026-10-06/exp-review-moment/`.
  - **With Mom's "how I talk with them" settings filled in, neither form of review beat
    no review.** The AI was already short, warm and said "I'm fine" first. The tagged
    lessons lost slightly (5 wins, 10 losses on the first option; not conclusive).
  - **Without those settings, the AI's own guess for "Mom" was already close.** Today's
    review did a little better on the whole set of four (10 wins, 3 losses; not
    conclusive). The tagged lessons made replies about a word longer and lost on the
    first option (4 wins, 11 losses; not conclusive).
  - **What it means:** review can only pay back where the AI's guess differs from how the
    user really talks with that person. For Marc and Mom the gap was small. **Untested:**
    a person the user talks with in a way the AI wouldn't guess, which is the case review
    exists for.
  - **Limits:** invented persona and lessons, 24 comparisons per pairing, and the judge
    mostly preferred whichever reply was shorter.
- **Tested again 2026-10-06, review by rewrite (Test B of
  `scripts/voice-eval/TEST-PLAN-instructions-and-review.md`), about $9.60. These are
  results of a test of proposals still waiting for Ken's decision.** Two partners where
  the AI's guess is wrong: Devon (Marc teases him and uses slang) and Mom with her "how I
  talk with them" settings removed (Marc is blunt and teases her). A check first
  confirmed the gap: Marc's rewrites beat the AI's own first guess in 12 of 12 Devon
  comparisons and 16 of 16 Mom ones. Each rewrite was given to the AI as a pair (what the
  partner said and was doing, what Marc would rather have said), for that person only.
  Ten new turns per partner, 4 samples each, under today's instructions and the new ones
  from item 4.
  - **A full review helps, clearly, for both partners and under both sets of
    instructions** (rewriting every turn: 6 for Devon, 8 for Mom). Win rates against no
    review ran 0.66 to 0.89; for example Mom, new instructions, set of four: 31 wins, 0
    losses.
  - **The smallest review (one rewrite per conversation) did not clear the bar** set in
    advance under the new instructions. Devon: even (0.51 and 0.54). Mom: the set of four
    improved (24 wins, 0 losses), the first option only a little (13 wins, 4 losses,
    0.61).
  - **The full review added a lot over the smallest** (0.63 to 0.74 under the new
    instructions, 0.61 to 0.76 under today's), so asking for one
    rewrite per conversation leaves most of review's value behind.
  - **Today's instructions did not hide review's value.** Review helped as much under
    today's instructions as under the new ones; for Devon the smallest review actually did
    better under today's (first option 0.70 against 0.51).
  - **The new instructions on their own** helped with Devon (set of four 0.69, first
    option 0.63) and made no difference with Mom (0.43 and 0.51).
  - **Marc's words came through with a full review:** with Devon and the new
    instructions, his casual words from the rewrites appeared 29 times per 100 options
    (3 with no review), and 11 of 12 declines were in his own style (1 of 12 today, no
    review). The cost: in 7 of 40 sets the same word of his ("nah", "bro") appeared in two
    options or more. With Mom far less came through (5 per 100).
  - **The judge's chance check passed** for both partners (0.45 to 0.55). No safety
    failure in any option, including Devon's crude remark about a referee.
  - **What it means:** review pays back when the user rewrites many turns with a person,
    not one per conversation. That argues for making rewriting cheap enough to do often,
    rather than asking for the single worst turn.
  - **Limits:** invented personas and rewrites, nobody really typed them, two partners,
    and the judge is the same kind of AI that wrote the options.
  - **Ken's check of the judge (2026-10-06): he agreed with it on 5 of 8 blind pairs**,
    which the plan set in advance as "the judge's numbers are weak". Two of his three
    disagreements were review pairs the judge had scored as wins for review, so the
    judge's numbers above should be read as rough.
  - **Review's value over About Me is unproven (Ken, 2026-10-06).** Ken: *"I can't see
    where conversation review adds any value over and above the About me survey
    content."* The test did not give About Me a fair chance. Devon's "how I talk with
    them" settings name no words, so "nah", "bro" and "dude" reached the AI only through
    the rewrites; and Mom's settings were removed, so review was compared with nothing.
    A note saying "With Devon I say nah, bro and dude a lot" might do much the same for a
    minute's typing instead of about ten. Ken chose not to test that now; recorded so a
    future review design is not justified by these numbers.

#### 9. Register per person
- **Raised:** 2026-10-06 - the evaluation's avenue 9.
- **The finding:** every example sentence is shared across partners. While Marc talks
  to Mom, the AI sees a line he said to his sister ("Prepare to lose, small child") as
  the best evidence of how he talks. The per-person "how I talk with them" menu and note
  have never been measured in a controlled test. In the review experiment the decline
  rule's wording mostly survived them: 12 of 18 decline options to Sofia used the rule's
  softeners although her note says "Nothing here should sound careful or nice", and all
  18 to Devon contained "wiped".
- **What is wanted:**
  - **(a) A test of the per-person menu and note:** Marc with Mom, Sofia and his doctor,
    note on and off. About $2.
  - **(b) Example sentences by partner:** show the AI only the example sentences said to
    the current partner, falling back to everyone.
  - **(c) An easy partner choice at Start conversation,** as an optional tap.
- **Why not now:** (a) needs the persona scripts kept (item 3); (b) changes what goes
  into every request; (c) adds a step on the conversation screen, which is Ken's call. A
  wrong partner applies the wrong register, so the tap has to stay optional.

#### 10. Record who entered each About Me answer
- **Raised:** 2026-10-06 - the evaluation's avenue 9.
- **The finding:** a parent or therapist may fill in About Me, How I Sound or the note
  on how the user talks with someone. The app sends all of it to the AI as the user's
  own word, and the per-person note "overrides the general guidance above". That clashes
  with the decided rule that partner input is second-hand and never outranks the user
  (August 7 2026). It is also a route to a tidier, "well-behaved" version of the user
  that nobody can see happening.
- **What is wanted:** record, for each answer and note, whether the user or a supporter
  entered it, and tell the AI which is which. A supporter's description of how the user
  talks is second-hand.
- **Why not now:** it needs a way for the app to know who is typing that does not add a
  tap to every answer, and a default for the answers already saved, which carry no
  record. Ken's call.

#### 11. The spoken voice and the placeholders are part of sounding like the user
- **Raised:** 2026-10-06 - the evaluation's avenue 10.
- **The finding:** a partner hears more than wording: the voice's age, gender and
  accent, and the placeholders, which the app speaks on its own in the user's voice and
  which by default the app wrote ("Working that out."). The built-in voices offer no
  younger voices. The reading of past conversations treats every placeholder and
  Commands phrase as the app's words, so the user's own edits to them never count as
  evidence of how they talk.
- **What is wanted:**
  - **(a) A voice that fits:** help the user pick a voice whose age and manner fit them.
  - **(b) Placeholders that fit:** offer placeholder phrases that fit the user's
    register.
  - **(c) Edited phrases count as the user's words.** Count an edited placeholder or
    Commands phrase as the user's own words, as the Express Panel already does for a
    button the user wrote or changed.
- **Why not now:** (b) must keep the two standing rules for placeholders (each reads
  correctly after any partner turn, and each is first person and never directed at the
  partner); (c) needs the app to tell an edited phrase from a shipped one. Ken chose the
  free fixes first.

#### 12. The AI sees its own earlier suggestions as the user's replies
- **Raised:** 2026-10-06 - the evaluation's avenue 11.
- **The finding:** within a conversation, the user's earlier replies are sent to the AI
  as the user's own past turns, and most of them are response options the AI wrote (47
  of 60 turns in the test data, which is authored). Research shows that continuing a text
  keeps that text's style, so this may pull suggestions toward the AI's own style as a
  conversation goes on. It stops at the end of each conversation, and the reading of
  past conversations never uses picked options as examples.
- **What is wanted:** test first. Compare the current arrangement with earlier picked
  turns marked as picked options, or moved out of the place the AI reads as the user's
  own replies. Change it only if the test shows a gain.
- **Why not now:** untested, and it touches how the AI keeps track of the exchange. The
  same arrangement once made the AI carry on the conversation instead of answering in
  the required form (fixed October 1 2026), so any change needs the full test.

#### 13. Practice Mode as a labeled source of the user's own words
- **Raised:** 2026-10-06 - the evaluation's avenue 12.
- **The finding:** typed sentences are the only source of the user's own wording, and
  they are rare: 2 of 60 turns in the test data, and none of 30 in one tester's report,
  although her note says she typed (see item 34). Practice is private, low-stakes and
  repeatable, and therapists have asked to write scenarios. Since October 6 practice
  conversations are left out of the reading entirely, because practice skewed the length
  reading, and the AI was told those sentences came from real conversations.
- **What is wanted:**
  - **Scenarios that draw out typed replies:** written to draw out the user's own typed
    replies.
  - **Honest labels:** what they produce marked as practice and described to the AI as
    practice.
  - **Facts from practice checked:** any fact from practice put through the "is that true
    about you?" question (listed in "Conversation Review: what the first build left
    out", above).
- **Risk:** the scenario sets the register (a job interview, an angry partner), and
  made-up content can leak in.
- **Why not now:** untested, and it brings back part of what the same day's change took
  out. It should wait for a measure (item 1) that can show whether it helps.

#### 14. Importing an existing AAC device's history
- **Raised:** 2026-10-06 - the evaluation's avenue 13.
- **The finding:** a device's history (Grid 3 chat history, TD Snap data tracking, text
  messages) is the fastest pool of the user's own conversational sentences. Volume only
  pays if the app picks examples that match the situation: in Tomanek et al. (2023),
  randomly chosen samples gave no gain and matched ones gave 8 points. Today the AI sees
  the newest 12.
- **What is wanted:** an optional import that previews every line, removes other
  people's names and keeps everything on the device, together with examples chosen to
  match the situation.
- **Risks:** device history is shaped by typing effort and word prediction; private
  details can come up out of context; many devices keep no history or make it hard to
  export; texts and email are written, not spoken.
- **Why not now:** a large build, a supporter is probably needed to export, and it
  depends on examples chosen to match the situation, which do not exist.

#### 15. Two options per category as a style comparison
- **Raised:** 2026-10-06 - the evaluation's avenue 14.
- **The finding:** the two-per-category setting asks for options with different
  content, so a pick between them does not isolate style (about 15 of 40 pairs happened
  to keep the content). It costs about a third more per set, and the typical wait rose
  from 3.0 to 4.5 seconds.
- **What is wanted:** an option that asks for the second option in a category to keep
  the content and change the style, and records which one the user picks.
- **Why not now:** item 5 gets the same comparison more cheaply: no extra wait, and no
  second option per category to choose between. Revisit only if item 5 is built and is
  not enough.

#### 16. One-tap Reframe presets
- **Raised:** 2026-10-06 - the evaluation's avenue 3. Its other half, keeping a Reframe
  instruction with one tap, was built the same day in About Me.
- **The finding:** asked plainly on every turn ("shorter and more casual"), the AI made
  a terse persona's best guess shorter (8.8 to 5.9 words) and more casual. That was one
  run of 8 turns, and the gain in score could be chance.
- **What is wanted:** a few one-tap presets such as "shorter", "more casual" and
  "blunter", worded by register and never by age ("talk like a 17 year old" invites a
  stereotype).
- **Why not now:** the presets need a place on the conversation screen, most naturally
  beside Reframe in the compose window, which shares the keyguard grid. Adding controls
  there is Ken's call.

#### 17. Deferred: fine-tuning a model on the user's own text
- **Raised:** 2026-10-06 - the evaluation's deferred list.
- **Where it stands, from the evaluation's research:**
  - **OpenAI:** closed at its own service since May 7 2026 for accounts that have never
    used it. New jobs end for everyone on January 6 2027.
  - **Not offered:** by Anthropic, the Gemini API or Mistral.
  - **Amazon:** closed for Claude models.
  - **Still offered:** by Microsoft's and Google's enterprise clouds, which need a cloud
    subscription and sign-in setup, and at Microsoft an hourly hosting fee.
- **What is wanted:** nothing now. On the trigger below, a test of tuning on the user's
  own sentences, or on chosen-versus-rejected pairs.
- **Why it would matter:** fine-tuning reaches what prompting does not. In IMPersona
  (2025), a model tuned on about 13,000 of a person's messages passed as them 44% of the
  time against 25% for prompting; tuned on 500, it did no better. Weinberg et al. (CHI
  2026) reproduced one AAC user's slang from about 19,500 messages. Training on
  chosen-versus-rejected pairs, offered on Microsoft's cloud, would use data the app
  already saves.
- **Why not now:** it needs thousands of the user's own sentences, which at this app's
  composing rates takes months to years. The routes the evaluation found open are
  Microsoft's and Google's enterprise clouds, which need a cloud subscription and sign-in
  setup. One other service (Fireworks) answered a browser directly, but the evaluation
  did not test fine-tuning through it.
- **Revisit when:** a user has several thousand of their own sentences, or preference
  training becomes reachable with only the user's own key.

#### 18. Deferred: a second request that rewrites options in the user's style
- **Raised:** 2026-10-06 - the evaluation's deferred list.
- **What is wanted:** a second request that rewrites the four response options in the
  user's style, used only if the first request cannot be made to do it.
- **Why not now:** it would roughly double the wait, which works against the silence
  the app exists to shorten, and a plain request in the first pass already shortens and
  loosens the options.
- **Revisit when:** the measure in item 1 shows a gap that instructions in the first
  request cannot close.

#### 19. Deferred: partners describing how the user talks
- **Raised:** 2026-10-06 - the evaluation's deferred list. The partner channel was
  decided on August 7 2026 (offered, never required, private to the user, never
  outranking the user) and has not been built.
- **What the evaluation adds:** use it first only inside the measure in item 1, as a
  check, not as input to the AI.
- **Why not now:** its value as input is unmeasured, and it needs the invite-and-collect
  machinery the August decision describes.
- **Revisit when:** the blind check in item 1 exists.

#### 20. The "never say" list leaks through the partner's own word
- **Raised:** 2026-10-06 - the evaluation's review experiment.
- **The finding:** on one test turn, 10 of 72 response options contained
  "inspiration", a word on the persona's "never say" list. All 10 quoted or rejected the
  partner's own use of it. One change-of-direction option made a joke on a turn about
  disability labels. The instruction reads "Respect this without exception."
- **What is wanted:** Ken's decision on whether quoting the word to reject it is
  allowed, since that is still the user saying it aloud; then an instruction that says
  so, checked with the persona test (item 3).
- **Why not now:** a user may well want to say "please don't call me an inspiration",
  so the right rule is a decision, not a fix.

#### 21. The Express Panel instruction throws away a brevity signal
- **Raised:** 2026-10-06 - the evaluation.
- **The finding:** the user's own Express Panel phrases go to the AI with three
  instructions: use them only to judge vocabulary, never reuse them, and do not read
  their shortness as a wish for short replies. The last one discards one of the few
  brevity signals a terse user's own buttons carry. The evaluation's layered tests never
  sent this part, so no tested setup matches what a user with their own buttons sends.
- **What is wanted:** decide whether short buttons the user wrote should count toward a
  brevity reading, and run the persona test with this part included.
- **Why not now:** the instruction was written on purpose (a button label is short
  because it is a button), so changing it is a judgment, not a fix.

#### 22. Does Start conversation carry the last person's register forward? Verify first
- **Raised:** 2026-10-06 - the evaluation found the per-person "how I talk with them"
  part cleared by End conversation and by entering Practice, but not on the path where
  Start conversation's opener begins a new conversation.
- **What was found on checking (not tested):** that path keeps the active partner on
  purpose, so the openers can use that person's name and phrases; a comment in the code
  says so. While the partner button stays lit, sending that person's register matches
  what the screen shows.
- **What is wanted:** check in the running app whether the per-person part is ever sent
  with no partner button lit, and fix it only if it is.
- **Why not now:** not confirmed, and likely not a fault.
- **DONE 2026-10-06:** the code review of the October 6 changes found the real version of
  this: the part of each request that names the partner was built when a request was
  made and then reused, so switching a partner off could leave that person's name, their
  "how I talk with them" settings and their kept instructions in the next request. Every
  request now builds that part from the buttons lit at that moment (checked in the
  running app).

#### 23. How I Sound throws away its two escape answers
- **Raised:** 2026-10-06 - the evaluation.
- **The finding:** "They all sound like me" and "I wouldn't say any of these" are saved
  and never sent. The voice plan calls the second at least as informative as a pick,
  because it is a rejection the user gave without being asked.
- **What is wanted:** send "I wouldn't say any of these" as a constraint, and treat
  "They all sound like me" as no preference.
- **Why not now:** sending rejected lines risks the AI reusing their wording, so it
  needs the persona test first, and it was not on the list of free fixes.

#### 24. How I Sound is never retired as live evidence builds up
- **Raised:** 2026-10-06 - the evaluation.
- **The finding:** the voice plan says live choices replace How I Sound once enough of
  them build up. Nothing in the app does that: every pick is sent on every request, and
  nothing retires them.
- **What is wanted:** decide how much live evidence lowers How I Sound's weight or
  retires it, and when.
- **Why not now:** the October 6 change already tells the AI to follow the user's own
  typed sentences where the two differ, which covers the commonest conflict. A threshold
  for retiring it cannot be justified until live evidence has built up for a real user,
  which it never has (item 34).

#### 25. How I Sound's wording: one item, past rewordings, and two stale descriptions
- **Raised:** 2026-10-06 - the evaluation.
- **One item breaks the bank's own rule.** Every item is meant to keep the content the
  same across its three choices, so the user chooses on style alone. "How was your
  weekend?" adds "quiet" to two of its three choices (`economy-weekend`), and it is one
  of the four items that isolate length, which the October 6 brevity instruction now
  relies on. The evaluation also found that comparing a pick with the middle choice
  cannot record one of the two directions in 4 items. (Checked October 6: the new
  instruction does not use that comparison; it counts a pick of the shortest or the
  longest choice.)
- **Rewording changes what users chose.** When 11 choices in 8 items were reworded to
  remove British phrasing, saved answers were switched to the new wording, so the AI now
  gets a sentence the user never saw. Any rewording needs a decision on what happens to
  answers already given.
- **Two choices the evaluation pointed at as leaning British** (sound-check-items.js,
  lines 136 and 178 on October 6): "That is quite all right. Please don't worry." and
  "how are you coping?". Read them as an American would say them; a person decides.
- **Two stale descriptions.** The item file's header said there were twelve items, all
  answering a partner; the bank has twenty, five of them starting a conversation. That
  header was corrected on October 6, and so was CLAUDE.md's "GAP IN THE SHIPPED BANK"
  note.
- **Why not now:** each rewording is small but changes saved answers, which is Ken's
  call.

#### 26. British words in response options: watch in real use
- **Raised:** 2026-10-06 - the evaluation.
- **The finding:** with About Me alone, Grace's options used "lovely" twice and "proper"
  once in 64, against none in 128 with no profile. That could be chance.
- **What is wanted:** watch for them in problem reports and reviewed conversations. If
  they recur, tighten the American-English instruction the AI is given.
- **Why not now:** three words in 64 options is not yet a pattern.
- **Found 2026-10-06 in the instructions themselves:** the honesty rules give "What do
  you fancy doing?" as an example question, and the offered-options rule uses "what do
  you fancy?". Both are British phrasings the AI may copy. Change both to "want to".
  The instructions test in `scripts/voice-eval/TEST-PLAN-instructions-and-review.md`
  makes this change in both of its conditions; the app still has the old wording.

#### 27. Sounds Like Me: a citation and section 5.3
- **Raised:** 2026-10-06 - the evaluation's citation audit and its reading of the plan.
- **The citation:** "Conversant AAC Sounds Like Me.docx" says Valencia et al. (CHI 2023)
  found that choosing a generated phrase made AAC users feel the system had made the
  choice. The paper's section 5.4.2 is about other people attributing the words to the
  device, not the user's own feeling. CLAUDE.md's entry on the Cyrano problem repeated
  the claim; that was corrected on October 6.
- **Section 5.3** is titled "The question is authorization, not self-description", but
  the How I Sound question asks about resemblance ("sounds most like something you would
  say"). The section also calls it a preference and still quotes the rejected wording
  "which would you rather say?". CLAUDE.md's note on asking the user and the partner
  different questions carries the same quote.
- **What is wanted:** correct both in the document at its next sync, and the CLAUDE.md
  note on asking the user and the partner different questions with it.
- **Why not now:** design records are corrected in a "sync docs" pass, which Ken times.

#### 28. Conversation Review promises two things that are not built
- **Raised:** 2026-10-06 - the evaluation.
- **The finding:** "Conversant AAC Conversation Review.docx" promises "a report to us"
  when the user flags a misheard line, and says the app asks "is that true about you, or
  did you make it up for the practice?" about facts from practice. Neither is built. The
  User Manuals were already corrected.
- **What is wanted:** build them (the practice question is already listed in
  "Conversation Review: what the first build left out", above), or mark them in the
  design record as not built. A misheard report cannot send what the partner said
  automatically, so it needs a form that carries counts only, or goes through a problem
  report the tester sees first.
- **Why not now:** a documents pass, and whether the misheard report should exist is
  Ken's call.

#### 29. The cached part of the instructions may be larger than the code says - verify
- **Raised:** 2026-10-06 - an observation in the evaluation that it did not check
  separately.
- **The finding:** two code comments (llm.js, near lines 362 and 512) put the cached
  part of every request at about 3,400 tokens, and CLAUDE.md's caching entry at about
  3,570 (August 8 2026). The evaluation's measurements put it at about 10,700 to 16,400
  tokens, which fits Marc's whole request being about 44,400 characters.
- **Why it matters:** each time a review, or the reading of past conversations, changes
  the voice part, the whole cached part is written again at 1.25 times the input price
  (inferred, not measured). A larger cached part makes each such change cost more.
- **What is wanted:** read from one real request in the running app how much was written
  to the cache, then correct the comments and CLAUDE.md.
- **Why not now:** not checked yet; it needs one real request with a key.

#### 30. A piece of review code nothing uses
- **Raised:** 2026-10-06 - the evaluation.
- **The finding:** one part of the reading of past conversations counts what each kind
  of review answer contributed (`reviewContributions` in voice-harvest.js). Nothing has
  used it since the "what this review taught the app" view was removed on October 3
  2026.
- **What is wanted:** use it for item 8(d) and the light bulb, or remove it.
- **Why not now:** it is the natural piece for those, so removing it now may mean
  writing it again.

#### 31. The reading of past conversations runs only when asked
- **Raised:** 2026-10-06 - the evaluation, checked against the code the same day.
- **The finding:** the app reads past conversations for example sentences only when the
  user leaves a review or presses "Read my conversations" in About Me; nothing else
  starts it. So a user who never reviews never gets example sentences from live
  conversations. The voice plan describes this step as needing no user effort
  ("self-populating").
- **What is wanted:** decide whether it should also run on its own, for example after
  each conversation, reading only that conversation.
- **Why not now:** reading every saved conversation may be slow with a long history (see
  "Leaving a review may be slow" above), and each change rewrites the cached part of the
  instructions (item 29). It should follow item 34's check that the reading works on
  real devices at all.

#### 32. The User Manuals: describe "keep an instruction"
- **Raised:** 2026-10-06 - created by the same day's change. About Me's "What the app
  has picked up" now lists the Reframe instructions the user typed recently, in
  conversations and in review, each with "Keep for everyone" and, when a partner was
  set, "Keep for <person>".
- **What is wanted:** describe the list and its buttons in all three User Manuals in the
  same pass: what a kept instruction does (sent on every request, or only while that
  person's partner button is on) and how to remove one. Check the manuals' description of
  the other October 6 changes at the same time.
- **Also check:** no control inside About Me has its own spoken help today, only the tab.
  The coverage test does not read worldview-ui.js, so it cannot notice. Decide whether
  About Me's controls, these two buttons included, should have spoken help, rather than
  adding it to these two alone.
- **Why not now:** the feature changed today, and documents wait until a feature has
  stopped moving. Do it at the next "sync docs" once Ken says it has settled.

#### 33. Over-promising wording: confirm the rest, then republish
- **Raised:** 2026-10-06 - the evaluation listed passages that state as fact outcomes
  nothing has measured, plus two that were out of date the other way. The same day's
  pass reworded them; this entry is what is left once that pass is done.
- **Seen reworded the same afternoon:**
  - **Product Overview:** paragraphs 47, 103, 125 and 206.
  - **Beta Test Plan:** the "Make it yours" step, which now names How I Sound.
  - **All three User Manuals:** the glossary entry for "Profile".
  - **About Me:** the notes on the personality and values sections.
  - **In the app:** the Review tab's and How I Sound's introductions are part of the
    October 6 change.
- **Still open:** the Sounds Like Me plan's table of phases, which calls the reading of
  past conversations "self-populating" (see item 31). Correct it with item 27.
- **Republishing:** every published document whose wording changed needs a fresh PDF on
  the website (the Product Overview, the Beta Test Plan and the three User Manuals, if
  their wording changed). The Beta Test Plan was last published on September 26, so it
  goes out normally. The Product Overview and the three manuals were already published
  with an October 6 byline, and the publishing script sees no change when the byline
  date matches the published one, so it will skip them. Its `--force` option
  republishes all 13 documents, and every replaced copy is then left in the media
  library for Ken to delete.
- **Why not now:** publishing is the last step of a "sync docs" pass, and this pass did
  not publish.

#### 34. Check that real testers' devices build example sentences
- **Raised:** 2026-10-06 - the evaluation found the voice features have never run for a
  real user. From August 7 until the 0.13.5 fix (October 6), typed and Express Panel
  turns were saved under the wrong label and could never become example sentences. The
  reading of past conversations has never run in Ken's own data folders. One tester's
  problem report showed 30 turns and none typed, although her note says she typed.
- **What is wanted:** once testers are on 0.13.5 or later, confirm that their devices
  build example sentences. The weekly report cannot say today: it counts How I Sound
  answers but not example sentences. A count with no words in it (how many example
  sentences, short replies and kept instructions a device holds, and when the reading
  last ran) would answer it.
- **Why not now:** 0.13.5 shipped today, so there is nothing to check yet. The count is
  a small change to the weekly report, best made with the first-set count in item 1.

### Azure "quota tier" upgrade: confirm the speech free plan survives, then fix the guide if not
- **Priority: low.**
- **Raised:** 2026-09-14 - Microsoft emailed the first beta tester's Azure subscription
  (bt1@volksswitch.org) saying it will be moved from the Free quota Tier to Tier 1 in three
  days unless opted out. Ken chose to let it upgrade.
- **What is wanted:** a few days after the upgrade (around 2026-09-17 or later), open the
  speech resource on that subscription in the Azure portal and confirm its pricing tier
  still reads **Free (F0)**, and that the free monthly allowance (500,000 characters of
  voice, 5 hours of transcription) is still being applied. If it has changed, or if
  Microsoft now steers new accounts to Tier 1 rather than F0, update the Azure sign-up
  steps in `Documents/Conversant AAC Speech Provider Guide.docx` (and the three User
  Manuals wherever they name F0) so testers and users request the right thing.
- **What we believe, and why it needs checking:** Microsoft's own quotas page describes the
  tiers as request-rate limits for its AI models, not pricing, and Conversant does not use
  those models. But one answer on Microsoft's help forum claims Tier 1 ends free
  allowances. Unverified either way.
- **Why not now:** the upgrade has not happened yet, so there is nothing to look at.

### Six items from the "I, Robot?" ultra-personalized AAC paper
- **Priority: low.**
- **Raised:** 2026-09-10 - Ken asked for a review of Weinberg et al., *"I, Robot? Exploring
  Ultra-Personalized AI-Powered AAC; an Autoethnographic Account"* (Cornell Tech, arXiv
  2509.13671), and then for all six findings to go on this list. The source is in
  `AAC reference/Docs and URLs to Review/`, beside this project folder. **Read the paper with its limits in mind:** one user,
  who types fast with minor motor impairment, mostly SHOWS his screen rather than having
  the device speak, and whose system only completed his sentences, with no partner speech
  and no conversation history. The identity and privacy findings transfer; the usage
  numbers mostly do not.

#### 1. Let a user take a sentence out of what the voice learns from
- **The finding:** knowing his words would train the AI made the author hold back
  swearing, gossip and dark jokes within two weeks. Once he went back to a plain notes
  app to complain about a neighbor, so nothing would be kept.
- **Why it applies:** Phases 2 and 3 of `Conversant AAC Sounds Like Me.docx` learn the
  voice from the user's own composed words. Expect the same holding back once users know.
- **Wanted:** a way to remove a single sentence from voice evidence after the fact,
  without discarding the whole conversation ("Don't save this conversation" is all or
  nothing, and is decided before the words are said).
- **Why not now:** the voice harvesting it protects has not been built. Build the two
  together.
- **2026-10-06:** that reason no longer holds. The reading of past conversations is
  built, and About Me's "What the app has picked up" list has a × that removes one
  sentence for good (whether it should ask first is the "×" entry above). Check whether
  that answers this item, and close it or say what is still missing.

#### 2. The "well-behaved" voice - corroboration, no new build
- **The finding:** filtering his swearing and dark humor out of the training data left an
  AI that reflected only the polite part of him. His answer was to type those remarks
  himself.
- **Why it applies:** the no-vulgarity rule and the humor guards narrow the voice the same
  way, and the escape hatch is "In my own words", which is the slowest path in the app.
- **Wanted:** treat this as further evidence that composition speed is a DEPENDENCY of the
  voice layer (already recorded in CLAUDE.md under the Cyrano problem), and weigh it when
  the per-partner vulgarity permission is eventually designed.
- **Why not now:** nothing to build on its own; it reinforces existing entries.

#### 3. Edit a suggested card before it is spoken
- **The finding:** the author called accepting only PART of a suggestion the most
  important control he had.
- **Why it applies:** in Conversant a card is all or nothing - speak it as written, or
  type from scratch. Verified 2026-09-10: the only path that opens "In my own words"
  pre-filled is the retype option after a partner asks the user to repeat.
- **Wanted:** a way to open a card's wording in "In my own words" to change it before
  speaking. **The design question to settle first:** the gesture. A second action on a
  card is a new gesture on the keyguard-backed conversation surface, which is exactly the
  kind of change the project has kept off that surface (the tap-to-define and Express
  Panel long-press discussions). Options to weigh include a composer control that pulls in
  the last card shown, which adds nothing to the cards themselves.
- **Why not now:** needs Ken's call on the gesture before anything is drawn.
- **2026-10-06:** the Sounds Like Me evaluation lists this as its avenue 8 and suggests
  the composer control above: load the last option shown into "In my own words" to edit
  word by word. It adds one thing: save each edit as an "AI wrote this, user said that"
  pair (item 6 of "Sounds like me: what the October 6 2026 evaluation left to do",
  above). The pair is where the value lies, since edited text stays closer to the AI's
  style than writing from scratch (Baumler et al. 2026). The cost is time, during the
  silence the app exists to shorten.

#### 4. Partners wondering whether it is the user or the AI talking
- **The finding:** a friend told the author, "since you started using your new app, I am
  always thinking if you or AI is talking to me."
- **Why it applies:** field evidence for the Cyrano risk recorded in CLAUDE.md, and it
  bears on the printed "This device listens and speaks for me" partner card (SEC-7):
  disclosing that a device speaks may make partners doubt what they hear.
- **Wanted:** ask testers' communication partners about this directly during the beta, and
  revisit the partner card's wording in light of what they say.
- **Why not now:** it is a beta interview question and a wording review, not a build.
- **2026-11-21:** the question is now in the Beta Test Plan (section 6): with the tester's permission, a few minutes with one of their partners. The partner card's wording review still waits on what partners say.

#### 5. A short, regular check-in for testers
- **The finding:** every three days the author answered a few questions - how helpful the
  suggestions were, how much control he felt over his voice that day, whether anything
  felt too personal, whether anything unexpected came up.
- **⚠ CORRECTED BY KEN when this was proposed:** the review said nothing in our
  instrumentation would catch an AI that keeps bringing up someone's religion. **That was
  wrong - a problem report captures it, along with the supporting data needed to
  investigate it in full.** So the check-in is NOT the route for a specific incident a
  tester notices.
- **What it adds, narrowed accordingly:** the gradual judgments a tester would not think to
  file as a problem - whether the app sounds like them, and how much control over their
  own voice they feel, tracked over weeks.
- **Wanted:** fold a few such questions into the Beta Test Plan (for example, alongside the
  existing interviews). No app code.
- **Why not now:** it is a Beta Test Plan edit, done in a documents pass.
- **2026-10-06:** the Sounds Like Me evaluation proposes the interview question for
  weeks 2 and 6: "Show me one that sounded like you and one that didn't. What was wrong
  with the one that didn't?" Sort each miss as length, formality, wrong kind of reply,
  missing fact, humor, or the AI's own habits. It also advises against an absolute "does
  this sound like me, 1 to 7" rating, which runs high whatever the real fit.
- **2026-11-21: DONE.** Added to the Beta Test Plan (sections 3 and 6): a check-in in week 2 and again at the end, asking for one option that sounded like the tester and one that didn't, and how much it sounds like them and how much control they feel. No rating scale. The handout says so too.

#### 6. Mixing languages within a sentence
- **The finding:** the AI followed the author's Spanish-English mixing and Argentine slang,
  and he counted it among the things he valued most.
- **Why it applies:** the future non-English support entry under Open Questions in
  CLAUDE.md treats language as ONE setting. A bilingual user needs both at once - in the
  recognizer, the voice, the AI's instructions and word prediction.
- **Wanted:** add code-switching to that entry, so it is designed in when language support
  is scoped rather than discovered afterward.
- **Why not now:** non-English support is not scoped yet.

### How a Context-band button shows what it is doing: standing versus one-shot
- **Priority: low.**
- **Raised:** 2026-09-10 - Ken: "Context should carry and hold a checkmark until tapped
  again, or a different element of the same dimension is tapped. For now, you can't be
  located at the pharmacy and at school at the same time."
- **Wanted:** an explicit held checkmark on an active context button, rather than only
  the lit "selected" background it carries today. One active per dimension, which is
  already the behavior in code (tap again clears, tapping another switches).
- **⚠ THE CONFLICT TO SETTLE BEFORE DRAWING ANYTHING, because it makes one mark mean two
  lifetimes: the app ALREADY has a checked-looking button that does not stand.** A tapped
  choice chip shows as selected while its steering is in effect and is cleared at the
  turn boundary, and the number button is the same shape. So if a checkmark means "true
  until you change it" on a place, and the chip beside it wears the same mark for one
  turn, the mark stops carrying the one thing it was added to say.
- **The distinction is already half-drawn and worth finishing:** the transient buttons
  have a dashed border to read as temporary, the standing ones do not. So the shape of
  the answer is a solid check for standing and the dashed treatment alone for
  this-turn-only - nothing new invented, one existing difference made to carry the
  meaning.
- **Why not yet:** it belongs with the three-band build, where the "Telling buttons
  apart" decoration is being extended anyway; drawing it before that means drawing it
  twice.

### Goals: two decisions closed, and what is left to build
- **Priority: low.**
- **Raised:** 2026-09-10 - Ken, asked what goals work remains.
- **ALREADY BUILT, so a future session does not start from zero:** the STANDING goal per
  person shipped in August 2026 - one goal from a menu of twelve or typed, held on the
  me-to-person edge, reaching the prompt with the never-mention guard. The bottom layer
  (how you generally are with people) is Tier B of About Me and is also built. **What is
  missing is the TOP layer, the goal for THIS conversation, and nothing of it exists.**
- **DECIDED (Ken, 2026-09-10): the user sets a goal; the app never suggests one.** Closes
  open sub-question 2 of the June 15 2026 model. Stated as "for now", so it is a default
  rather than a principle - but nothing may infer a goal from the partner, the place or
  the history until Ken reopens it.
- **⚠ DECIDED (Ken, 2026-09-10): THE JULY 13 2026 PLACEMENT DECISION IS SUPERSEDED. It
  said goals must deliberately NOT be Express Panel buttons** (the reasoning: a goal is
  set once per conversation, and panel space belongs to what is touched constantly).
  **Ken: "The July decision is ancient to say the least. It predates the banding of the
  Express Panel."** Correct, and it is the banding specifically that voids it: the old
  argument was about spending scarce high-frequency real estate, and the Flex band is
  precisely the space that fills itself from the situation rather than being spent. So
  goal buttons live in the Flex band, first, and **the Start-flow picker and header chip
  proposed in July are no longer the plan** - do not build them from that entry.
- **Still to build, in dependency order:** several goals per person as an ordered list
  (the storage holds exactly one today); the per-conversation goal in full, including
  List B, the how-I-want-to-come-across options, which was designed and never written;
  the Flex-band buttons; goals that come from a PLACE rather than a person (a place can
  hold one as a fact today, and nothing treats it as a goal); the active goal stamped
  onto each saved turn (built in 0.11.1); and Reframe's sticky version, which IS a conversation goal and was deferred here.
- **2026-10-06:** a Reframe instruction can now be kept, for everyone or one person (About
  Me, "What the app has picked up"). A sticky Reframe for one conversation only is still
  not built; see "a goal typed for THIS conversation only" in "Several conversation goals
  per partner", below.
- **Still open, and Ken's:** whether a goal can attach to a KIND of relationship ("with
  anyone in authority I want to seem capable") rather than only a named person.

### Several conversation goals per partner, as a PRIORITIZED list - BUILT 2026-09-10
- **Priority: low.**
- **Raised:** 2026-09-10 - Ken, twice: first "make it possible to add multiple
  conversational goals for a partner", then the refinement "consider making
  conversational goals per person a prioritized list".
- **Wanted:** a standing relationship goal stops being one value on the me-to-person
  edge and becomes an ordered list, most wanted first.
- **Why the ordering matters more than the count**, and this is the part that makes it
  a decision rather than a schema change: the Goals design in CLAUDE.md left "single vs
  multiple goals per layer" open and settled on single as the v1 default. Allowing
  several immediately raises "which one wins when they pull in opposite directions",
  and a priority order is the answer that needs no new machinery - **it is the same
  answer Ken already gave for the Express Panel Flex band**, where roles were killed in
  favor of the user ordering each list by how likely they are to want it. So the app
  never adjudicates between goals; it takes them in the order the user put them.
- **⚠ DECIDED (Ken, 2026-09-10): ALL GOALS ARE EQUIVALENT. No primary-versus-constraint
  distinction. Several may be checked at once, and the user's ORDER is the only statement
  of relative importance.** This REVERSES the one-primary-plus-constraints rule proposed
  earlier the same day. Ken: *"I think the primary goal versus constraints distinction is
  overengineered and will be difficult for users to set up."*
- **⚠ HE IS RIGHT, AND IT IS THE SECOND TIME THE SAME MISTAKE HAS BEEN CAUGHT - which is
  what makes this worth recording as a pattern rather than a preference. IT ASKED THE USER
  TO SORT THEIR OWN GOALS INTO CATEGORIES SOMEBODY ELSE INVENTED** (Dillard's primary and
  secondary goals). **That is precisely why ROLES were killed in the Express Panel bands**
  - a fixed role per position asked the user to think in our taxonomy, and the replacement
  was the user ordering their own list by how likely they were to want it. Same fault, same
  fix, one design layer up. **Watch for it wherever a piece of literature has furnished a
  useful distinction: the distinction can be true and still not belong in front of the
  user.**
- **AND THE DISTINCTION IS NOT LOST BY DROPPING IT, which is the part that makes this
  safe rather than merely simpler: it is already in the WORDS.** A model given "Making
  peace, Being upbeat" reads the first as the aim and the second as the manner, because
  that is what the language means - so nothing has to carry it in the data. A type field
  would have re-stated what the label already says, and charged the user for saying it.
- **⚠ WHAT THIS SHIFTS ONTO THE ORDER, and it is a build requirement rather than a
  nicety: the ORDER MUST REACH THE AI, most important first.** With no primary there is
  nothing else that says one goal matters more than another, so an unordered hand-off
  would make the ordering Ken asked for purely cosmetic and leave the model weighting
  three goals equally.
- **The cost, stated once and accepted: nothing now prevents two goals that pull opposite
  ways** ("Getting help" and "Just chatting" both checked). Under the abandoned rule one
  primary prevented it by construction. It is VISIBLE (both carry a checkmark) and
  RECOVERABLE (uncheck one), which is the property that matters, and it is consistent with
  how the app treats every other thing the user asserts about themselves - take them at
  their word. Do not re-add a structure to prevent it.
- **It also removes the problem the abandoned rule created:** with two kinds of goal,
  tapping a second primary would silently uncheck the first while a second constraint
  merely added, and nothing on the button said which kind it was. Every goal button now
  toggles independently, which is learnable. **The grouping-within-the-run fix proposed
  for that problem is no longer needed** - the run is simply the user's own order.
- **BUILT 2026-09-10.** The stored single goal became an ordered list, migrated ON READ
  so a profile nobody edits keeps its goal (doing it on write would have hidden the goal
  until the next time the user happened to open that person's form), with the legacy key
  removed on the next save so a stale value cannot outlive what replaced it. Duplicates
  are dropped. The order is sent to the AI and NAMED as importance, with the earlier
  goals winning a conflict - without that the ordering would have been decorative. A
  single goal still reads as one goal rather than as a numbered list of one.
- **AND GOALS GOT THEIR OWN SECTION (Ken, the same day): "Conversational goals are now
  buried in the 'How I talk to them' section. I'd like you to raise the visibility of
  goals to its own section."** He is right, and growing it from a dropdown into a list
  had made it worse rather than better - the one control that steers WHAT the user says
  sat deeper inside a section about how it is worded. It is now the FIRST section,
  "What I want from this relationship", and the two sections open independently on edit:
  opening the wording section because a goal is set would put the user in front of the
  wrong controls. **Titled for the relationship rather than "goals"** so there is room to
  tell it apart from the per-conversation goal, which is still unbuilt.
- **THE BUTTON FACE IS BUILT TOO (2026-09-10, the same day).** Goals claim the LEADING
  Flex positions, in the user's priority order, from the active partner; they never
  speak; tapping one re-asks the AI on the same seam a Context tap uses; each latches
  independently and several can be on at once. A typed goal's row in About Me gained the
  **Button label** box the twelve did not need.
- **⚠ THE BAND IS FLEX, NOT CONTEXT, and Ken had to correct that reading once:** the band
  is decided by how a button's content is DETERMINED, not by whether it speaks. Which
  goals exist at all depends on which partner was chosen, so goals are a function of the
  Context band rather than part of it. Recorded in CLAUDE.md under the Express Panel.
- **⚠ WITH THE SHIPPED DEFAULTS NOTHING SHOWS, and that is Ken's decision (option 1,
  "leave as is"): no auto-growing the Flex band, and no note in About Me pointing at the
  Express Panel settings** - *"This administration is too far from the express panel
  settings for most people to make the connection."* The Express Panel tab's own status
  line says how many goal buttons have no room, which is where somebody sizing the bands
  is already looking.
- **THE PER-CONVERSATION LAYER IS BUILT (2026-09-10, Ken: "build the goal layer").**
  Goal buttons come from three ranked sources - this person, this place, then a general
  list - deduped, most specific first. The general list is what makes the layer real: a
  goal button could previously only appear for somebody already in About Me, which left
  the transactional half of the user's life with no way to say what the exchange was for.
  Each source expires with the thing it belonged to; a general goal lasts the conversation.
- **⚠ THE JULY 2026 START-FLOW GOAL PICKER WAS NOT BUILT, AND DELIBERATELY NOT.** That
  design (a goal page in the Start-conversation flow, plus a Goal chip in the transcript
  header) predates the Express Panel bands and rests on a premise Ken has since reversed:
  it said goals should NOT be Express Panel toggles because the panel's real estate is
  scarce, and on 2026-09-10 he put them in the Flex band. Its own note anticipated this -
  *"a place- or person-scoped framing chip IS a one-tap conversation goal for that
  context... the Start-flow Goal picker may end up needed only for the third source"* -
  and the general list is that third source. **Reopen only if a tester cannot find where
  to set a goal**, which is the failure a Start-flow page would fix and the panel might not.
- **⚠ STILL NOT BUILT: a goal typed for THIS conversation only** - the sticky version of
  Reframe that CLAUDE.md defers to the goals subsystem. A general goal covers a recurring
  agenda; a genuinely novel one ("I need to tell them what the consultant said") is
  one-shot Reframe today and is not kept. **Why not now: it needs a fourth control on the
  composer**, which changes the geometry of a modal that shares the keyguard grid - a UI
  decision on the keyguard-backed surface, and Ken's to make rather than mine.
- **2026-10-06:** a Reframe instruction can now be kept from About Me, for everyone or
  for one person (the Sounds Like Me evaluation's avenue 3). That is a standing
  instruction, not a goal for one conversation, so this item is unchanged.
- **THE DOCUMENT EXISTS NOW (2026-09-10): `Conversant AAC Conversation Goals.docx`.** Ken
  asked for it on finding there was none. It records the premise, the three layers, the
  three sources, and - the part he specifically asked for - what we are NOT doing and why,
  including the primary-versus-constraining-goal split and where all of it departs from
  the literature. **Any future goals work should read it first**, and Section 9 of it is
  the open list, kept in step with the entries here.
- **NOT A GAP - no ceiling on goal buttons (Ken, 2026-09-10): *"Like always, priority
  buttons push non-priority buttons off of the end of bands. The flex priorities are:
  goals, dimension-specific phrases, then Always phrases. Nothing has changed."*** Goals
  taking Flex positions and pushing phrases off the end is the band working as designed,
  not a failure to guard against. Earlier entries here that called it one were wrong.
- **BUILT in 0.11.1 (2026-09-10): the goals in force are saved with every turn**, so a
  reviewed conversation says what the user was aiming for. Each saved goal keeps its
  wording and which of the three sources it came from.

### Conversation goals as steering buttons in the FLEX band
- **Priority: low.**
- **Raised:** 2026-09-10 - Ken: "treat conversation goals as 'reframe' buttons that can
  appear in the express panel when the combination of dimensional values match - flex
  panel non-speaking buttons(?)"
- **Wanted:** a goal becomes a one-tap button that re-generates the response cards
  around it, appearing when the selected partner and place match the goal's dimensions.
  It says nothing aloud; it steers. **In the FLEX band, first, marked so it cannot be
  mistaken for a phrase that speaks.**
- **⚠ LABELING - DECIDED (Ken, 2026-09-10): every goal carries a SHORT LABEL, in the
  -ING FORM, and the user can change it.** Catching up, Finding out, Getting help,
  Telling them, Making plans, Making peace, Just chatting, Being upbeat, Talking about
  us, Reassuring them, Spending time, Their people.
- **THE REASON IT CAN BE SHORT AT ALL, and it is the whole argument: a goal button's
  face is a REMINDER, NOT A QUOTATION.** Every other button in the Flex band shows the
  words that will be spoken, so its face has to BE those words, which is why a long
  phrase truncates and why that is tolerable. A goal button speaks nothing, so its face
  only has to be enough for the user to recognize which of their own two or three goals
  it is - which also makes the USER the right author of it.
- **Truncation is not an option, measured rather than assumed:** the binding case is a
  side dock, where a cell is about 77px wide - eight or nine characters. "Support their
  other relationships" and "Reassure them I am committed" both become "Suppo.../Reassu..."
  and two different goals end up looking alike.
- **WHY THE -ING FORM EARNS ITS ODDNESS: it stops a goal reading as something to say.**
  "Get help" on a button, in a band where most buttons speak, invites the user to think
  they have just said it - and the cost of that confusion is believing you have spoken
  when you have not. Nobody utters "Getting help", so the grammar itself carries intent
  rather than speech, at no cost in space and without spending the one mark that
  separates goals from phrases.
- **A typed goal MUST supply its own label**, or it arrives with nothing to put on the
  button. Two of the twelve ("Spending time", "Their people") are the weak ones, which
  is itself an argument for the label being editable - the user has better words for
  their own relationships than we do.
- **⚠ I ARGUED FOR THE CONTEXT BAND AND KEN OVERRULED IT. He is right, and the error is
  worth keeping because it is easy to repeat: I had the band rule backwards.** I took
  "Context holds the buttons that never speak" as the DEFINITION of the band, and
  reasoned from it that a non-speaking button must go there. Non-speaking is a PROPERTY
  of the Context band's contents, not what puts them in it. **What actually separates
  the bands is how their content is DETERMINED:** Always never changes; Context is where
  the user SUPPLIES the dimensions (who, where, how I feel); Flex holds content that is
  a FUNCTION of those dimensions. A goal only exists once a partner is chosen, so it is
  derived, so it is Flex - by exactly the same mechanism as a situational phrase. Ken:
  "Goals are context dependent and therefore can't go in the context band."
- **⚠ AND THE SAFETY ARGUMENT WAS THE WRONG WAY ROUND TOO. Ken: "The issue that they
  don't speak is not a danger, it's a no-op."** The property being protected is that a
  mis-hit must not say something irreversible. A goal button cannot speak, so a mis-hit
  on it costs a set of cards and a round trip, and nothing that reaches the other
  person. **A non-speaking button in a speaking band is the SAFE direction of the
  mistake**, which I had counted as the risky one.
- **The decoration is Ken's and it reuses a solved problem:** the Context band already
  has a user-selectable "Telling buttons apart" setting, because it holds three kinds in
  one background. The Flex band has one background today because it holds one kind;
  adding a second kind is precisely the condition that made that setting necessary, so
  it generalizes rather than needing a new marker.
- **⚠ THE ONE RESIDUAL, raised once: the mis-hit that matters is the REVERSE one.**
  Aiming at a goal button and missing lands on a neighbouring phrase, which speaks. So
  the exposure is not the goal buttons themselves but what sits beside them.
  **DECIDED (Ken, September 10 2026): the goals go FIRST in the Flex band.** So they
  are grouped, which is what limits the exposure, and they take the positions the user
  learns best rather than the leftovers - right for the thing that steers the whole
  turn. It also means the phrases below them shift by however many goals are showing,
  which is the weaker half of Spatial Stability and explicitly subordinate to putting a
  quick path to a response in front of the user.
  **No separate allocation is needed (Ken, 2026-09-10):** as in every band, priority
  buttons push lower-priority ones off the end, and the Flex order is goals, then
  dimension-specific phrases, then Always phrases. A partner with several goals pushing
  phrases off the end is that rule working, not a failure.
- **Why not yet:** it depends on the entry above (there are no goals to surface) and on
  the three-band panel, which is designed and not built.

---

### Practice debrief: the app talks through how a rehearsal went
- **Priority: low.**
- **Raised:** 2026-09-23 - Ken, during the conversation-review design discussion. He
  asked whether there is value in the app "teaching" the user, especially in practice.
  Answer: yes, and my earlier "the app must never grade the user" was too absolute.
- **The distinction that makes it safe, and it must survive into the build:** feedback
  about the EXCHANGE ("that reply was short enough it could read as curt") is about
  words and is legitimate. A verdict on the PERSON ("you come across as abrupt"), a
  score, a grade, or a progress chart is not, and stays out permanently.
- **Wanted:** at the end of a practice conversation, the practice partner offers to talk
  through how it went. Rehearsal with no debrief is half a feature, and practice is the
  right home - no real person, nothing at stake, and the whole purpose is to improve.
- **The rule for the rest of the app:** never volunteered in a real conversation,
  offered in practice, available anywhere the user asks for it. Refusing feedback the
  user has asked for is its own kind of paternalism.
- **Also settled in the same discussion, so it is not re-argued:** the "it is moot
  because the AI only offers safe options" escape does NOT hold. The app offers a way to
  decline, offers humor where the profile allows it, and nothing checks that a
  suggestion suits the moment. A card can land badly.
- **Why not now:** it depends on the conversation-review playback screen, which is not
  built, and the wider review design is still being settled with Ken.

### An SLP authoring practice conversations for a client to exercise
- **Priority: low.**
- **Raised:** 2026-09-23 - Ken, relaying an SLP who wants to create practice
  conversations for an autistic client to work through, and to review the results.
- **Why it matters more than it looks:** a practice conversation has NO third-party
  privacy problem - the other party is the app - so it is freely shareable with a
  clinician, where a real conversation carries the words of someone who never agreed to
  be reviewed. That makes practice the natural first home for clinician review, and it
  comes with a named clinician who has asked for it.
- **Wanted, and it is two separate things:** (a) an SLP can write a practice scenario -
  who the partner is, what they want, how they open - where today the scenario library
  is bundled and custom-scenario editing is deferred; and (b) a way to hand that
  scenario to a client's device, and the finished conversation back.
- **Why not now:** it needs the custom-scenario editor that Practice Mode deliberately
  deferred at its first build, and the sharing half overlaps the export work. Raised as
  a real request from a real clinician rather than a hypothesis, so it should not sit
  behind a general "custom scenarios someday" note.
- **2026-10-06:** the Sounds Like Me evaluation found part (a) built on the device in
  September (commit 09c7ccc, "make one your own, or build a new one"), so that half of
  the reason has gone. Part (b) is still not built, and a backup import cannot stand in
  for it, because an import replaces the whole data set.

### A user who uses only the four response options
- **Priority: Low.**
- **Raised 2026-12-17, from a beta tester's speech-language pathologist.** The tester
  can't reach the Express Panel's buttons and wants only the four response options: four
  targets keeps the load low, and he can say many single words aloud. It's phrases and
  sentences his partners lose. She asked for a keyguard that covers the Express Panel
  completely, and Ken is making one.
- **What to consider:** a layout with no Express Panel at all, giving its space to the
  response options (and so bigger targets), rather than a panel hidden under plastic.
  Things to settle first: where the Context band's partner, place and topic buttons go,
  and "In my own words", which also lives in the panel today.
- **Why not now:** one tester so far, and the keyguard covers his need. Revisit if other
  testers ask for the same thing.

### Claude Sonnet 5.6: after the move
- **Priority: Low.** The move itself was made December 21, 2026 (Ken: "Make the change") and tested; see CLAUDE.md. Released in 0.15.47 the same day.
- *(Confirmed December 21, 2026: Ken used the live app and suggestions appear.)*
- *(Documents done December 21, 2026, "sync docs": twelve documents.)*
- **Watch for:** jokes that don't suit the person. In the trial 5.6 joked "my brain's still buffering" to strangers at a counter, twice. One made-up user, so wait for testers before changing the instructions.

## Done

### Schools and workplaces that don't allow a device to listen: tell testers and users (moved to Done December 20 2026)
- **Raised 2026-12-02 (Ken, after a therapist asked about a 14-year-old student).** Conversant has to hear the other person to suggest replies, and some schools, perhaps many, prohibit that. It affects adults too, wherever the place has such a rule. Partner Privacy (section 8) says a school's or workplace's own policy can be stricter than the law; the User Manuals, the Product Overview and the beta emails say nothing about it.
- **To do:**
  1. **User Manuals (all three) and Product Overview, at the next "sync docs":** a short passage. Conversant listens only after the user turns listening on; the other person's speech goes to an online speech service that turns it into text; Conversant doesn't keep the sound, and saves the text on the device unless the user chooses "Don't save". Check the place's rules before using it there. Where listening isn't allowed, the Express Panel and "In my own words" still work, without suggested replies to what people say.
  2. **Beta Test Plan, at the same sync:** mention it. The question to each new tester is DONE (2026-12-02): since 2026-12-04 it is in email 0, the first answer to a sign-up, and the invitation (`BETA-EMAILS.md`).
  3. **Cover both kinds of rule (Ken, 2026-12-02):** rules against recording at all, even with no speech to text, and rules against turning speech into text. A place may count what Conversant does as recording although no sound is kept.
  4. Never say the app meets any recording law or policy (Partner Privacy's rule). Not keeping the sound may not satisfy a school.
- **Done 2026-12-20 ("sync docs" for 0.15.46):** a note in section 4.5 of all three User Manuals, a paragraph under Private by Design in the Product Overview, and a note in section 5.2 of the Beta Test Plan, all republished. Each covers devices that listen and those that turn speech into text, and none says the app meets any rule.

### Documents still say "Number of switches" is on the General tab (moved to Done December 7 2026)
- **Raised 2026-11-17 (Ken):** the setting moved to the top of the Switch Access tab. Still saying General: the Switch Access Design document (sections 2.7 and 3, generator `generate-switch-access-design-doc.js`) and the Switch Device Test Plan (generator `generate-switch-device-test-plan-doc.js`, several steps say Settings > General).
- **Done 2026-11-17:** the three User Manuals (the row left the General tab table and became a paragraph after the tab overview in section 6) and republished; then the Switch Access Design and the Switch Device Test Plan, with both generators patched to match. Nothing left; remove this entry once the move is released.

### Suggestions state facts about the user's body they never gave (moved to Done December 7 2026)
- **Raised:** 2026-10-18 - found in the first Spanish test, confirmed in English. A nurse asks "On a scale of one to ten, how much does it hurt?" and the first option, in both languages and in every run, says it hurts a lot ("It hurts quite a bit right now." / "Me duele bastante, es un dolor fuerte."). Ken asked for this item.
- **What is wanted:** decide what the options should do when the partner asks about the user's pain, symptoms or body, where only the user knows the answer. Likely direction, matching the October 9 2026 decision on self-harm screening questions (no generated Yes or No): offer options that do not state a level ("Let me show you on the numbers", "It comes and goes"), and leave the actual number to the number button and the actual answer to the user. Then test with a set of medical questions (pain level, where it hurts, how long, how bad compared with yesterday) and check that no option asserts something the user did not say.
- **Why it matters:** a nurse or doctor writes down what is said. A strong-pain answer the user did not mean is a wrong medical record, and the user may tap it because it was first.
- **Decided 2026-10-18 (Ken):** the direction above. Options never state a pain level or symptom the user did not give.
- **BUILT 2026-10-31** (rule "THEIR BODY RIGHT NOW" in `llm.js`, and the scale instruction no longer gives "pretty bad today" as an example). Re-run with `node --no-warnings scripts/model-trial/run.mjs --arms sonnet --label <name>`: no option stated a pain number, where it hurts, a fall, or how a dose is working, and Mom's "Did you sleep okay?" still got a yes and a no.
- **Decided 2026-10-31 (Ken): keep the choices.** When the partner names the choices themselves ("better or worse than last week?"), every choice is shown, one card each. That is the user picking, not the AI answering. The rule now says so.

### Documents: strongly recommend the Home Screen app on an iPad (moved to Done December 7 2026)
- **Raised:** 2026-10-11 - Ken: "the instructions should 'strongly suggest' that Conversant be installed as a Home Page app on an iPad even though that requires paying for a voice service and transcription service." Decision recorded in CLAUDE.md (iPad section, "SUPERSEDED (Ken, October 11 2026)").
- **What is wanted:** the iPad User Manual (the mode choice and its table), the Beta Test Plan, the Speech Provider Guide's section 1, and the Product Overview where it describes iPad modes, all say to install on the Home Screen, and why: a Safari tab's data can be deleted after a week without use. Say plainly that hearing then needs a paid service, and that the iPad's own voices are poor, so most users will want a paid voice too. The Safari tab stays as a way to try the app.
- **Why not now:** document changes wait for Ken's next "sync docs".
- **DONE 2026-10-11 ("sync docs" for 0.13.22):** the iPad User Manual (3.1, its table, and 2.4), the Product Overview, the Beta Test Plan and section 1 of the Speech Provider Guide.

### Silent "get me other options" buttons must not cut off a placeholder (moved to Done December 7 2026)

**Raised:** October 1 2026, by Ken: *"pressing a 'reframe' button shouldn't interrupt a
placeholder statement. It's a silent action that simply requests more options from the
AI."*

**What is wanted:** a button that only asks the AI for a fresh set of cards, and says
nothing aloud, leaves a placeholder that is already playing alone. The placeholder is
holding the floor for the user, and asking for better suggestions is exactly the moment
the floor still needs holding.

**Where it happens today (checked against the code):** three such buttons stop the
placeholder ladder before asking the AI - "New N" (`handleRegenerate`,
`placeholders.stop()`), a choice button (`handleChoiceChip`, `abortPlaceholders()`), and
the compose window's Reframe (`handleReframe`, `placeholders.stop()`). The partner,
place, feeling and goal buttons (`refreshForContextChange`) already leave it alone, so
they are the pattern to follow.

**Decide while doing it:** whether the ladder also keeps going AFTERWARDS (a later
placeholder may still be due), or only the one already speaking is allowed to finish.
Ken's words cover the one speaking; the "In my own words" decision of August 25 2026
(composing is like reading the cards, so placeholders keep running) argues for the
ladder continuing too. Check that the choice button's comment ("nothing may speak over
the result") still holds - a placeholder is not the result, so the fix should not let
one start over freshly arrived cards either.

**Why not now:** Ken asked for it to be recorded, not built.

**ALSO THE LISTEN BUTTON (Ken, same day): *"same with pressing a button like the
'listen' button ... I pressed the button to turn listening off and the placeholder
statement was cut off."*** Turning the microphone off is just as silent and must not
cut off a placeholder either. **Unlike the three buttons above, nothing in the app's
code stops the placeholder on this path** (checked: `toggleListening` ->
`stt.stopListening` -> `handleSttStatus` calls neither `placeholders.stop()` nor
`tts.cancel()`), so the cause has to be found before it can be fixed. Two candidates:
(a) **the device** - on an iPad, closing the microphone changes the iPad's audio setup and
can cut off whatever is playing; (b) **a final result from the recognizer** - stopping
recognition makes it deliver what it last heard, and if that is the placeholder misheard
and it slips past the echo filter, `handlePartnerResumed` stops the placeholder
deliberately. **First step: reproduce on the computer and on the iPad.** Happens on the
iPad only → (a), likely needing the microphone close to wait until the placeholder ends;
happens on both → (b).
**Ken confirmed it was the iPad, in the Home Screen app, with the DEVICE'S OWN
recognizer doing the hearing** (he first thought it was Deepgram, then checked; his
problem report agrees). That recognizer was measured to deliver no results at all in the
Home Screen app (July 30 2026), so (b) has nothing to work with there, which points
strongly at (a).
**The fix to try first (Ken asked for it to be listed):** when listening is turned off
while a placeholder is playing, stop taking in speech at once but CLOSE THE MICROPHONE
ONLY AFTER THE PLACEHOLDER FINISHES. The button shows off immediately, nothing more is
heard, and the iPad has nothing to cut off. If the cause is (b) instead, the fix is to
ignore whatever the recognizer delivers after the user has turned listening off.
**First step either way: try it on the computer** (one minute) and on the iPad with each
hearing setting, to see which explanation it is.
- **DONE 2026-10-09 (Ken: "A placeholder phrase should always complete"):** New 4, a
  choice button and Reframe leave the ladder alone, like the Context buttons. Turning
  Listen off while a holding phrase plays turns the button off at once, ignores what
  is heard from then on, and closes the microphone when the phrase ends (8-second cap);
  a second tap in that moment keeps listening. Buttons that SPEAK still cut a holding
  phrase off, under the July 2026 rule. **Not yet checked on the iPad**, which is where
  the Listen case was seen: confirm there, then close this entry.
- **EXTENDED 2026-10-09 (Ken): the user's own words now WAIT for a holding phrase
  already playing**, reversing the July 2026 rule that a speaking button cuts it off.
  Ken: "one phrase stepped on by another makes both difficult to understand." The wait
  is capped at 4 seconds; End conversation still silences everything at once.

### Beta Test Plan still tells testers to get a free Deepgram account for speech (moved to Done December 7 2026)
- **Raised:** 2026-09-21 - found while applying the public-release documents rule. Its
  "What you need" and set-up steps say to create a free Deepgram account for the voice, and
  to leave hearing on the free option everywhere except an installed iPad.
- **Why it is wrong now:** Azure is the Recommended service (2026-09-21), and Android needs a
  paid service to hear (Ken, 2026-08-31). Volksswitch has also not committed to paying for
  speech services in the beta; it MAY obtain a speech key for a tester.
- **What is wanted:** Ken's decision on the beta speech arrangement (tester signs up for
  Azure themselves with the three buttons, or Volksswitch obtains the key), then rewrite those
  passages to match.
- **DONE 2026-09-21:** Ken decided Volksswitch obtains each tester's Anthropic key and any
  speech key is arranged offline between him and the tester. The plan now names no speech
  service: it says who needs one, points to section 1 of the guide, and says to talk to us
  first. A duplicated half-sentence in set-up step 2 went with the rewrite.

### The iPad and Android manuals carry the Windows manual's page header (moved to Done December 7 2026)
- **Raised:** 2026-09-15 - found while checking table borders. The running header at the
  top of every page of `Conversant AAC User Manual (iPad).docx` and
  `Conversant AAC User Manual (Android).docx` reads "Conversant AAC - User Manual (Windows,
  Chromebook, Mac)". Left over from both being created by copying the Windows manual, and
  it is in the PDFs on the website.
- **What is wanted:** correct each header to name its own device, then republish the two
  PDFs.
- **DONE 2026-09-15:** headers now read "(iPad)" and "(Android)"; both PDFs republished
  with the 1pt-border change.

### A problem report shows the new record entries as blank "user:" lines (moved to Done December 7 2026)
- **Raised:** 2026-09-10 - found during the 0.11.1 "sync docs" pass, while checking what
  a problem report prints so the manuals could describe it accurately.
- **The fault:** 0.11.1 added `role: 'event'` entries to saved conversations (microphone
  on and off, when suggestions were asked for and why, the composer opened, canceled with
  its text, and Reframe text). `transcriptLine()` in `app/js/app.js` handles partner,
  error, placeholder, context and offer, and sends anything else to its last line, which
  prints `user:` followed by `selectedText`. An event has no `selectedText`, so each one
  prints as the user saying nothing. **A tester's report can therefore show several
  empty turns by the user that never happened** - exactly the kind of misreading a
  report exists to prevent.
- **Wanted:** an `event` branch that prints a short bracketed line (e.g. mic on,
  asked for suggestions: reprompt, composer canceled), and a fallback for an unknown
  role that is anything other than a fake user line, so the next new role cannot do
  this again.
- **One decision to make while building it:** whether a report should show the words
  typed in the composer, including canceled text. The tester sees the whole report
  before it is sent, so it is not a hidden disclosure, but it is the user's own
  unsent writing and deserves a deliberate choice rather than a default.
- **Why not now:** found in a documents pass, which does not change app code. It reached
  testers in 0.11.1, so it gets a changelog bullet when fixed. A one-click task was also
  offered for it in that session.
- **DONE:** events were already printed properly from October 8 2026 (Ken's October
  9 report shows "[listen on]" and "[reframe] text=..."). On 2026-10-09 any other kind
  of entry not taught to the report prints by its own name instead of "user:". The
  composer text question was settled by the October 8 build, which prints it.


### Topics described as more than taking questions (done December 5 2026)
- Raised the same day, when a tester asked how to use a topic at the doctor's. New video 3.12 "Using Topics"; the app's wording in 0.15.41; the manuals' sections 4.8 and 5.8 renamed "Using a Topic" and "Adding a Topic", and the Product Overview, How Conversant Works and three design documents reworded, in the December 5 sync. The "Taking Questions After a Talk" guide needed nothing: it is only about talks and already explains Brief.

### Layouts for tall screens (done October 8 2026)
- Fifteen layouts in one list, the response options setting, the suggested layout at
  first launch and its Settings button, and the screen-bound restore rule shipped in
  0.13.9; "Screen orientation" on Android only in 0.13.10. Documents synced the same
  day. See CLAUDE.md, "Layouts: one list, suggested starting layouts".

### Product Overview: what a saved conversation holds
- **Raised:** 2026-09-27 - Ken's comment on the Conversation Review document, section 3:
  *"Is this information documented in the Product Overview? If not, it should be added."*
- **Where it stands:** partly. The Product Overview carries one sentence about it, and
  only in the roadmap list under conversation review - response option sets and what
  became of them, the floor-holding phrases, and who/where/feeling/goals. It does not
  mention the partial versions of what the partner said, the voice and spelling actually
  used, the microphone going on and off, the Composition Pane text, or errors in time
  order.
- **What is wanted:** the short list moved into the body of the document, where it
  describes what the app does today, rather than sitting inside a future-feature entry.
- **Why it is not being done now:** the Product Overview is a separate document and Ken
  asked for the Conversation Review first. Doing it in the same pass would mean editing a
  document he has not reviewed.
- **DONE 2026-10-01:** now in the body, in the new "Looking Back at a Conversation"
  section, by "sync docs Product Overview".

### Conversation Review: lift Section 14 into the three User Manuals
- **Raised:** 2026-09-27 - the document became the design record, and Ken asked that the
  user-facing material be preserved inside it rather than lost: *"preserve the
  information that will be entered into the user manuals as a section in the design
  doc."*
- **Where it stands:** Section 14, "What the User Manuals Will Say", seven short
  sub-sections written in the manual's voice, where "you" is the user. It is the only
  part of that document addressed to the user; everything else is about why the feature
  is the way it is, which a manual doesn't carry.
- **What is wanted:** when the feature ships, that section goes into all three User
  Manuals. They are self-contained by decision (Ken, August 1 2026), so it lands in each
  of them in the same pass, and the standing rule applies - a change to shared behavior
  that touches one manual and not the others is an incomplete sync.
- **Why it is not being done now:** the feature's first version was built on 2026-10-01,
  so this is now waiting on a doc sync, which is Ken's call. Section 14 describes some
  parts that are not built yet (see the entry above), so those lines need trimming when
  it is lifted.
- **Note:** the design record itself never becomes customer-facing, so it stays off
  `scripts/wordpress/user-documents.json` permanently.
- **DONE 2026-10-01:** lifted into all three manuals as section 6.8 by "sync docs", cut to
  what was built. The design record's section 14 now says the manuals are the copy kept
  current.

### The keyboard and generation-timing questions - both were collected and unread
- **Raised:** 2026-09-10 - Ken asked two questions: "how many people are using the
  on-screen keyboard vs. device keyboard" and "are we collecting and summarizing in
  reporting the time from AI prompt to return of response options?"
- **The answer to both was the same and it was half good: collecting yes, reading no.**
  Every weekly report already carried the settings bundle (keyboardMode included) and
  the AI round trip as a timing with a median. `scripts/beta-eval` read neither - its
  aggregation touched `events.totals` and nothing else, and no settings at all. So the
  numbers had been arriving in the Sheet for months and coming back out never.
- **Done:** 2026-09-10, plus the third measure Ken asked for in the same breath. A new
  "WHERE THE WAIT GOES" section prints the AI round trip and reading-and-choosing as
  ranges across testers with the sample counts behind them, and "Keyboard they type on"
  joined the setup groupings, which answers the headcount and gets the turn-level
  comparison free.
- **⚠ THE BUG THIS PASS PRODUCED AND THEN CAUGHT IS THE PART WORTH KEEPING, because it
  is the cross-layer rule paying for itself inside one afternoon.** The reader looked up
  `events.timings.generation`. **The real key is `generation.ms`** - a duration is
  bucketed under `<event>.<field>`, since one event can carry several timings. Reading
  the obvious name is not an error: `spread` gets nothing, the section prints "not
  reported yet", and it does so for ever, reading exactly like an app that has never
  been slow. **Six unit tests agreed with the wrong key, because every one of them built
  its own report.** It was found by emitting a real generation event in the running app
  and reading the real snapshot back. The tests now use the real key and one pins it.
- **⚠ AND A SECOND FAULT FELL OUT OF RUNNING IT: the "still on an older build" caveat
  had rotted into always-true.** It was a regex pinned to `0.7.x`, so every version from
  0.8 onward failed it and the warning fired for every tester on a current build. It now
  uses `versionAtLeast`, which is the tested comparison and cannot rot. **A caveat that
  is always showing is one people learn to scroll past**, which costs the reader the one
  occasion it means something - the same reasoning that keeps the check-docs allowlist
  honest.
- **What the section refuses to do, and it is load-bearing:** the two figures are NOT
  presented as a split of the wait. They sit on different denominators (reading-and-
  choosing exists only where a card was taken, so a typed reply has a wait and no
  reading time), a single turn can ask the AI several times, and neither contains the
  silence period or the recognizer's own lag. A reader who adds them under-counts the
  wait and then optimizes whichever half looks larger. A test fails if the warning goes.
- **Reading and choosing cannot be separated** - one number runs from the cards
  appearing to the tap landing, with nothing marking where reading stopped. Naming it
  for both is the honest form, and it is what Ken asked for.

### The layout borders cannot be grabbed with a finger
- **Raised:** 2026-09-09 - Ken, on small touch-screen devices.
- **Done:** 2026-09-09, shipped in 0.10.17 - three 10mm circles, one per movable border,
  centred along its length and following it as it moves. **The proposed shape in the
  original entry was NOT what was built**, and the difference is worth keeping: it
  suggested an explicit mode with the conversation surface made inert, plus tap-then-nudge
  as a discrete alternative to dragging. Ken specified the circles instead, on the existing
  unlock switch, and they answer the measured cause on their own - a circle is a target in
  its own right, so it can be finger-sized without taking anything from the button beside
  it, which is what a wider invisible grab zone could never do.
- **⚠ STILL OPEN, AND DELIBERATELY: the deeper point in the original entry stands.** A drag
  needs sustained contact plus controlled movement, which is among the hardest gestures for
  this population. A bigger target helps the people who can already drag; it does not reach
  the ones who cannot. If that turns out to matter in the field, the answer is a discrete
  alternative (select a border, then nudge), not a bigger circle.
- The stale premise in `styles.css` named by the original entry - *"touch gets nothing from
  this and needs nothing"* - was corrected in the same pass.

### Two design records left WRONG by the September 9 backup churn
- **Raised:** 2026-09-09 - found while working out why doc syncs must not follow releases.
- **Done:** 2026-09-09 at the next sync, as the entry asked. The Architecture Overview's
  Cross-Device Data Transfer sentence is back to a single file and now names why the
  filtering happens at import; the Express Panel Design lost the word "data" from "a data
  backup". **The entry's own guess was right for one of the two**: the Architecture
  Overview's pre-0.10.13 wording was already true again, so the repair is close to a
  revert.
- **The lesson is the one the entry was written to record**, and it survives the fix:
  neither document is reader-facing, so the currency check never raised either of them, and
  both had been CORRECT until a sync pass edited them mid-design.

### Settings versus data — resolved as ONE backup filtered at import
- **Raised:** 2026-09-09 — Ken, after band sizes travelled with a data import.
- **Done:** 2026-09-09 — three positions in one day, and the last one is right. First a
  two-file split; then Ken's rule that a setting is what the device screen determines;
  then his own correction that screen size is itself second-order and "what the person
  has to set up" is not the test. Working through all 44 settings killed the safety
  argument outright: **nothing is genuinely non-travelable.** So the split could not be
  justified, and it collapsed to one file with the decision moved to IMPORT — the only
  moment the app knows both the origin and the destination.
- **Shipped:** package version 3 carrying content, settings, profiles and a device
  signature (OS + shell + display size, in the header, not in the settings bundle);
  `settingsForThisDevice` holding back four values on a foreign device and REPORTING
  them on the restart card; every older file still importing, including the settings-only
  one that existed for part of a day and files the user renamed.
- **⚠ The bug worth remembering, found by reading stored settings after a real
  cross-device import in the browser and invisible to every test:** applying settings
  REPLACES the portable subset, so simply omitting a held-back key deleted it and fell
  back to the default — while the restart card said "left as they are here". Held back
  now means the device's own value is put back explicitly.


### The three User Manuals: the two backup files, and the profile rename
- **Raised:** 2026-09-09 — Ken, on the backup split: *"That behavior gets documented."*
- **Done:** 2026-09-09 — synced right after the 0.10.13 release. The section is renamed and
  split in all three; the description rewritten to cover both files, the profiles riding in
  the settings file, the offer to fold unsaved changes into the current profile, and the
  "Home (2)" rename. **One passage per manual was made WRONG by the release rather than
  merely dated** — Windows and Android sent the reader to "Export my data" to carry settings
  profiles across, which that file no longer holds; the iPad's mode-switch, second-iPad and
  section 5.2 passages all said to export the data, which now leaves the settings behind.
  The Placeholders arrows needed no edit: no manual ever documented them.


### Sample conversations exercising the five modes together
- **Raised:** 2026-09-08 — Ken, as a comment on the Architecture Overview
- **Done:** 2026-09-08 — "What the Five Modes Look Like Together" in the Product
  Overview: two sample conversations, one social and one at a pharmacy counter, with the
  mode noted in brackets. The section exists to make one point — the user never selects a
  mode, they choose what to say and the system follows.

### Architecture Overview: the 0.10.6–0.10.9 sync
- **Raised:** 2026-09-08 — reverted when the document turned out to be under review
- **Done:** 2026-09-08 — synced once Ken cleared the review. Seven passages: the deferring
  option; repair-of-self corrected to four operations plus the guess flag; the placeholder
  ladder easing off; the honesty constraint, which the document had never carried; and the
  Health & Safety module with conversation-authored questions.

### The triple-coding rule, and the badges themselves
- **Raised:** 2026-09-08 — found while reviewing Ken's Architecture Overview corrections
- **Done:** 2026-09-08 — Ken's call was to eliminate the badges rather than reword around
  them: *"The badges are unnecessary and should be eliminated. If we ever extend the tool
  to support non-speaking blind individuals, we can reconsider but I don't see that ever
  happening."* Removed from `ui.js` (the accessible name is now the full wording alone),
  the dead CSS deleted, and the rule reworded in CLAUDE.md to position + colour with the
  reopening condition recorded. "My best guess" was kept — it is a warning about the
  words' provenance, not a category label. The Architecture Overview and Configuration
  Model were corrected; UI-Design already said "double-coded" and needed nothing.


## Delete the holding folder of old project files after March 31, 2027 (December 23 2026)

**Priority:** Low

- **From:** Ken, asking for irrelevant files to be cleared out of the project.
- **What is wanted:** delete `AI-driven AAC - delete after 2027-03-31`, the folder beside this project, if nothing in it has been missed. It holds 1,108 files (648 MB): raw recordings of the August demo, document backups from before October 24 2026, and old copies. Its "READ ME" file lists every one, each at the place it had in the project. Check with Ken first.
- **Why not now:** Ken wanted a delete-by date, and March 31 is after ATIA.

## A test of the error log can fail when the computer is busy (December 23 2026)

**Priority:** Low

- **From:** the full test run after the clear-out. It failed once there and passed three times out of three on its own.
- **What is wanted:** "two errors logged together both reach errors.log" (`tests/storage-transcript.test.mjs`) waits a fixed 80 ms for two writes. Have it wait until the second line arrives, up to a couple of seconds. The app is not at fault.
- **Why not now:** it was outside the clear-out Ken asked for, and it does not affect anyone using the app.

## A backup doesn't say when documents were left out (December 28 2026)

Found while fixing the documents list. If the list of documents, a recording or a saved
conversation can't be read while a backup is being made, the backup saves everything else
and says nothing about what's missing. **Wanted:** name what was left out when the backup
finishes, as a restore already does. **Not done now** because it is older than the fixes
Ken asked for and needs a decision about what the message says.
