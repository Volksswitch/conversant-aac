# Monthly provider review: added checks

The monthly provider review runs as a scheduled task on Ken's desktop, and its main
instructions live in that task. This file holds checks added later, here so that both
computers can see them. **The task reads this file at the start of every run and
follows it.** Like the rest of the review, these checks report and change nothing.

## 1. Sign-up terms (added December 17 2026)

Ken's own Google Cloud free trial ended on December 11 2026 and switched off his speech
key. Nothing in the review was looking at sign-up terms, so nothing would have warned a
user who followed our guide into the same trap.

For each paid service a document tells users how to sign up for (Azure, Google Cloud,
Deepgram, ElevenLabs, and Anthropic for the AI key), read the service's own pages for:

- the free trial or starting credit: how long it lasts, how much it is, and what happens
  when it ends (is the account switched off unless it's upgraded?)
- whether a credit card is needed to sign up
- whether the free monthly allowance still exists, and roughly how big it is
- anything that would make one of our sign-up steps or warnings wrong: a button the guide
  names by its label, an address that no longer opens, a step that no longer exists.

Compare with section 7, "Signing Up", of `Documents/Conversant AAC Speech Provider
Guide.docx` and its warnings (Azure: sign up as pay-as-you-go, not for the free trial;
Google Cloud: upgrade to a paid account right after signing up), and with the User
Manuals' steps for getting an Anthropic key.

## 1a. Ask the services themselves (added December 18 2026)

Run `node --no-warnings scripts/check-service-status.mjs` and put its output in the
report. It uses the key files at the project root and the app's own requests to check
that each key is accepted, that each service speaks and hears (every service transcribes
the same test sentence, and a transcript that doesn't match is reported), and what the
account shows about its plan or balance. A service whose key file is missing is skipped;
say so. Report every line marked BAD, and anything an account line shows that needs
Ken's attention: an account that isn't active, a plan nearly used up, or a balance
running low. Azure and Google accounts can't be seen with these keys, and a Deepgram
balance may not be either; say so rather than guessing.

## 1b. Voices (added December 18 2026)

ElevenLabs announced that its old built-in voices (Roger, Sarah, Eric, Charlie, River
and others) switch off on December 31 2026. The review did not notice: it checked models
and prices, and voices only for Deepgram. Ken heard about it from ElevenLabs' help
center on December 18, and his account had not been told.

Every month:

- **Run `node --no-warnings scripts/check-service-voices.mjs`** and put its result in the
  report. It asks each service whether every voice Conversant offers, and every voice the
  videos use, still exists. A service whose key file is missing is skipped; say so.
- **Read each speaking service's announcements for voices being retired, renamed or
  replaced**, not only models: help center and changelog. For ElevenLabs start with
  https://elevenlabs.io/docs/help-center/product/voices/my-voices/what-are-default-voices.
- Report a voice the app offers that is being retired, with its date and any named
  replacement, under **Documents affected** if a document names it.

## 2. When a document needs changing

Prices and terms change often, and users don't come back to re-read a document. So the
documents give approximate figures "as of" a month and point to each service's pricing
page. A small change is not a reason to edit them. Say a document needs changing only
when:

- a figure is off by more than about a quarter, or a change would make a different
  service the cheaper one; or
- a sign-up step or warning would now send a user wrong; or
- something a document describes or recommends no longer exists.

## 3. "Documents affected", at the end of every report

End every report with a section headed **Documents affected**. List each document a
vendor change has made wrong this month, quoting the sentence and saying why, or write
"None". This section is how we count how often the documents have to change (see the
tally in `TODO.md`, "Decide whether the documents are too specific about vendors' prices
and terms").

## 4. A decision due in June 2027

From the June 2027 report on, put this line at the top of the report until Ken has
decided: **"Due: decide whether the documents are too specific about vendors' prices and
terms. See the tally in TODO.md."**
