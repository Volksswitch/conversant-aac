# Beta email templates

Drafts for answering the two forms on the beta page
(volksswitch.org/index.php/conversant-beta). Words in [brackets] are filled in
each time.

This file is the master. The Outlook messages in `Other/Beta Testing/Emails` are
made from it by `python scripts/make-beta-emails.py`, so change the wording here
and re-run that. Open a message, fill in the [brackets], add the address, and send.
The welcome emails come with the Beta Tester Responsibilities PDF attached.

The order for every new tester is email 0, then their welcome (1a to 1e), then their
keys (6a or 6b). The steps around them are in "How the beta record works", in
`Other/Beta Testing`. **Keys go only in email 6**, so they aren't copied into every reply
and forward of the welcome (Ken, December 4 2026).

There is one welcome email per kind of device. The script makes two copies
of each: one for a tester who asked for their helper to be copied, and one for a
tester who did not. In this file, {helper} marks the paragraph that appears only
in the helper version, and {to-helper} marks where the address note differs.

## 0. First answer to a sign-up

**When:** a sign-up says 18 or older. Send it within two business days. If it says
"Not sure yet" for the device, add a third question: "Which device will you use: an
iPad, an Android tablet or phone, a Windows computer or tablet, a Chromebook, or a Mac?"
and change "two questions" to "three questions".
**To:** the tester{to-helper}.

> Subject: Thanks for signing up for the Conversant beta
>
> Hi [first name],
>
> Thanks for signing up to test Conversant. I'm glad you're interested.
>
> {helper}I've copied [helper's name] on this email, as you asked. If you'd ever like me
> to stop copying them, just tell me.
>
> Before I get you set up, I have two questions. Neither answer rules you out. They help
> me plan what will work best for you.
>
> 1. **Will you use Conversant at a school, workplace or care program that has rules
>    against recording people, or against turning what they say into text?** To suggest
>    replies, Conversant listens to the other person through the microphone and sends
>    what they say over the internet to be turned into text. It doesn't keep the sound,
>    but it saves the text on your device unless you tell it not to. A place that
>    doesn't allow recording may not allow this either. If that's so, you can still use
>    Conversant everywhere else.
> 2. **How do you choose things on a screen?** Touch, a mouse, a head pointer, and eye
>    gaze that moves the pointer all work. If you use switches, tell me. We're still
>    working on those, and I'll explain what works today.
>
> Just reply with your answers. If you're not sure about one of them, tell me what you
> know and we'll work it out together. Then I'll send you the setup steps and the keys
> you'll need.
>
> In the meantime, this one-minute video explains what Conversant does:
> [What Conversant Is For](https://volksswitch.org/index.php/conversant-videos/video-1-1/).
>
> Thanks,
> Ken

## 1a. Welcome - Windows computer or tablet

**When:** they're a fit and will use a Windows computer or tablet. Send it first, then the keys (email 6).
**To:** the tester{to-helper}.

> Subject: Welcome to the Conversant AAC beta
>
> Hi [first name],
>
> Thanks for your answers. You're all set to start testing Conversant. I've attached a
> copy of the Beta Tester Responsibilities overview.
>
> {helper}I've copied [helper's name] on this email, as you asked. If you'd ever like me
> to stop copying them, just tell me.
>
> Here's how to get started:
>
> 1. **Watch the six Getting Started videos.** Together they take about four
>    minutes. Start with [What Conversant Is For](https://volksswitch.org/index.php/conversant-videos/video-1-1/).
>    When each video ends, a Next button takes you to the following one, so you
>    don't need to come back here. If you'd rather pick one, here they are:
>    [What Conversant Is For](https://volksswitch.org/index.php/conversant-videos/video-1-1/),
>    [Installing Conversant](https://volksswitch.org/index.php/conversant-videos/video-1-2-computer/),
>    [Adding Your AI Key](https://volksswitch.org/index.php/conversant-videos/video-1-3/),
>    [Keeping Your Information Safe](https://volksswitch.org/index.php/conversant-videos/video-1-4-computer/),
>    [Do You Need a Speech Service?](https://volksswitch.org/index.php/conversant-videos/video-1-5/)
>    and [Adding Your Tester Name](https://volksswitch.org/index.php/conversant-videos/video-1-7/)
> 2. **Open Conversant** at [conversant.volksswitch.org](https://conversant.volksswitch.org/).
>    You don't have to install anything from an app store.
> 3. **Add your AI key.** During the beta, we pay for the AI that writes the
>    suggestions. Your key is in a separate email called "Your Conversant keys".
>    The [Adding Your AI Key](https://volksswitch.org/index.php/conversant-videos/video-1-3/) video shows where to paste it.
> 4. **Add your tester name.** This name tells us which weekly reports from the
>    app are yours. In Conversant, open Settings, then the Troubleshooting tab,
>    then "Who these reports come from". Type this into the "Tester name" box:
>
>    **[tester name]**
>
>    The [Adding Your Tester Name](https://volksswitch.org/index.php/conversant-videos/video-1-7/) video shows where to type it.
> 5. **Hearing the other person is free.** On a Windows computer or tablet, Conversant uses the browser to hear the person you're talking with,
>    so you don't need a speech service.
> 6. **Setup help.** I'm happy to go through setup with you. Just send me a few days
>    and times that suit you, along with your time zone, and I'll send you a Zoom invitation.
>
> Keep [this page](https://volksswitch.org/index.php/conversant/) handy. It has
> everything in one place: a button to open Conversant, the how-to videos, the
> known issues, how to tell us about a problem, and my email. The
> [Beta Test Plan](https://volksswitch.org/index.php/beta-test-plan/) explains
> what we'll ask of you and what the app sends back to us.
>
> Let me know if you have **any** questions.
>
> Thanks again,
> Ken

## 1b. Welcome - Chromebook

**When:** they're a fit and will use a Chromebook. Send it first, then the keys (email 6).
**To:** the tester{to-helper}.

> Subject: Welcome to the Conversant AAC beta
>
> Hi [first name],
>
> Thanks for your answers. You're all set to start testing Conversant. I've attached a
> copy of the Beta Tester Responsibilities overview.
>
> {helper}I've copied [helper's name] on this email, as you asked. If you'd ever like me
> to stop copying them, just tell me.
>
> Here's how to get started:
>
> 1. **Watch the six Getting Started videos.** Together they take about four
>    minutes. Start with [What Conversant Is For](https://volksswitch.org/index.php/conversant-videos/video-1-1/).
>    When each video ends, a Next button takes you to the following one, so you
>    don't need to come back here. If you'd rather pick one, here they are:
>    [What Conversant Is For](https://volksswitch.org/index.php/conversant-videos/video-1-1/),
>    [Installing Conversant](https://volksswitch.org/index.php/conversant-videos/video-1-2-computer/),
>    [Adding Your AI Key](https://volksswitch.org/index.php/conversant-videos/video-1-3/),
>    [Keeping Your Information Safe](https://volksswitch.org/index.php/conversant-videos/video-1-4-computer/),
>    [Do You Need a Speech Service?](https://volksswitch.org/index.php/conversant-videos/video-1-5/)
>    and [Adding Your Tester Name](https://volksswitch.org/index.php/conversant-videos/video-1-7/)
> 2. **Open Conversant** at [conversant.volksswitch.org](https://conversant.volksswitch.org/).
>    You don't have to install anything from an app store.
> 3. **Add your AI key.** During the beta, we pay for the AI that writes the
>    suggestions. Your key is in a separate email called "Your Conversant keys".
>    The [Adding Your AI Key](https://volksswitch.org/index.php/conversant-videos/video-1-3/) video shows where to paste it.
> 4. **Add your tester name.** This name tells us which weekly reports from the
>    app are yours. In Conversant, open Settings, then the Troubleshooting tab,
>    then "Who these reports come from". Type this into the "Tester name" box:
>
>    **[tester name]**
>
>    The [Adding Your Tester Name](https://volksswitch.org/index.php/conversant-videos/video-1-7/) video shows where to type it.
> 5. **Hearing the other person is free.** On a Chromebook, Conversant uses the browser to hear the person you're talking with,
>    so you don't need a speech service.
> 6. **Setup help.** I'm happy to go through setup with you. Just send me a few days
>    and times that suit you, along with your time zone, and I'll send you a Zoom invitation.
>
> Keep [this page](https://volksswitch.org/index.php/conversant/) handy. It has
> everything in one place: a button to open Conversant, the how-to videos, the
> known issues, how to tell us about a problem, and my email. The
> [Beta Test Plan](https://volksswitch.org/index.php/beta-test-plan/) explains
> what we'll ask of you and what the app sends back to us.
>
> Let me know if you have **any** questions.
>
> Thanks again,
> Ken

## 1c. Welcome - Mac

**When:** they're a fit and will use a Mac. Send it first, then the keys (email 6).
**To:** the tester{to-helper}.

> Subject: Welcome to the Conversant AAC beta
>
> Hi [first name],
>
> Thanks for your answers. You're all set to start testing Conversant. I've attached a
> copy of the Beta Tester Responsibilities overview.
>
> {helper}I've copied [helper's name] on this email, as you asked. If you'd ever like me
> to stop copying them, just tell me.
>
> Here's how to get started:
>
> 1. **Watch the six Getting Started videos.** Together they take about four
>    minutes. Start with [What Conversant Is For](https://volksswitch.org/index.php/conversant-videos/video-1-1/).
>    When each video ends, a Next button takes you to the following one, so you
>    don't need to come back here. If you'd rather pick one, here they are:
>    [What Conversant Is For](https://volksswitch.org/index.php/conversant-videos/video-1-1/),
>    [Installing Conversant](https://volksswitch.org/index.php/conversant-videos/video-1-2-computer/),
>    [Adding Your AI Key](https://volksswitch.org/index.php/conversant-videos/video-1-3/),
>    [Keeping Your Information Safe](https://volksswitch.org/index.php/conversant-videos/video-1-4-computer/),
>    [Do You Need a Speech Service?](https://volksswitch.org/index.php/conversant-videos/video-1-5/)
>    and [Adding Your Tester Name](https://volksswitch.org/index.php/conversant-videos/video-1-7/)
> 2. **Open Conversant** at [conversant.volksswitch.org](https://conversant.volksswitch.org/).
>    You don't have to install anything from an app store.
> 3. **Add your AI key.** During the beta, we pay for the AI that writes the
>    suggestions. Your key is in a separate email called "Your Conversant keys".
>    The [Adding Your AI Key](https://volksswitch.org/index.php/conversant-videos/video-1-3/) video shows where to paste it.
> 4. **Add your tester name.** This name tells us which weekly reports from the
>    app are yours. In Conversant, open Settings, then the Troubleshooting tab,
>    then "Who these reports come from". Type this into the "Tester name" box:
>
>    **[tester name]**
>
>    The [Adding Your Tester Name](https://volksswitch.org/index.php/conversant-videos/video-1-7/) video shows where to type it.
> 5. **Hearing the other person is free.** On a Mac, Conversant uses the browser to hear the person you're talking with,
>    so you don't need a speech service.
> 6. **Setup help.** I'm happy to go through setup with you. Just send me a few days
>    and times that suit you, along with your time zone, and I'll send you a Zoom invitation.
>
> Keep [this page](https://volksswitch.org/index.php/conversant/) handy. It has
> everything in one place: a button to open Conversant, the how-to videos, the
> known issues, how to tell us about a problem, and my email. The
> [Beta Test Plan](https://volksswitch.org/index.php/beta-test-plan/) explains
> what we'll ask of you and what the app sends back to us.
>
> Let me know if you have **any** questions.
>
> Thanks again,
> Ken

## 1d. Welcome - iPad

**When:** they're a fit and will use an iPad. Send it first, then the keys (email 6).
**To:** the tester{to-helper}.

> Subject: Welcome to the Conversant AAC beta
>
> Hi [first name],
>
> Thanks for your answers. You're all set to start testing Conversant. I've attached a
> copy of the Beta Tester Responsibilities overview.
>
> {helper}I've copied [helper's name] on this email, as you asked. If you'd ever like me
> to stop copying them, just tell me.
>
> Here's how to get started:
>
> 1. **Watch the seven Getting Started videos.** Together they take about six
>    minutes. Start with [What Conversant Is For](https://volksswitch.org/index.php/conversant-videos/video-1-1/).
>    When each video ends, a Next button takes you to the following one, so you
>    don't need to come back here. If you'd rather pick one, here they are:
>    [What Conversant Is For](https://volksswitch.org/index.php/conversant-videos/video-1-1/),
>    [Installing Conversant](https://volksswitch.org/index.php/conversant-videos/video-1-2-ipad/),
>    [Adding Your AI Key](https://volksswitch.org/index.php/conversant-videos/video-1-3/),
>    [Keeping Your Information Safe](https://volksswitch.org/index.php/conversant-videos/video-1-4-ipad/),
>    [Do You Need a Speech Service?](https://volksswitch.org/index.php/conversant-videos/video-1-5/),
>    [Adding Your Deepgram Key](https://volksswitch.org/index.php/conversant-videos/video-1-6/)
>    and [Adding Your Tester Name](https://volksswitch.org/index.php/conversant-videos/video-1-7/)
> 2. **Open Conversant** in Safari at [conversant.volksswitch.org](https://conversant.volksswitch.org/),
>    then add it to your Home Screen. The [Installing Conversant](https://volksswitch.org/index.php/conversant-videos/video-1-2-ipad/) video shows how.
>    You don't have to install anything from the App Store.
> 3. **Add your AI key.** During the beta, we pay for the AI that writes the
>    suggestions. Your key is in a separate email called "Your Conversant keys".
>    The [Adding Your AI Key](https://volksswitch.org/index.php/conversant-videos/video-1-3/) video shows where to paste it.
> 4. **Add your tester name.** This name tells us which weekly reports from the
>    app are yours. In Conversant, open Settings, then the Troubleshooting tab,
>    then "Who these reports come from". Type this into the "Tester name" box:
>
>    **[tester name]**
>
>    The [Adding Your Tester Name](https://volksswitch.org/index.php/conversant-videos/video-1-7/) video shows where to type it.
> 5. **Add your Deepgram key.** On an iPad, Conversant needs a speech service to
>    hear the person you're talking with. During the beta, we'll provide one
>    called Deepgram. This key is in the same email as your AI key.
>    The [Adding Your Deepgram Key](https://volksswitch.org/index.php/conversant-videos/video-1-6/) video shows where to paste it, and how to
>    choose Deepgram to hear the other person. Both steps are needed.
>
>    We also suggest Deepgram's voice because the iPad's own voices are hard to
>    listen to. The same video shows how to choose it.
> 6. **Setup help.** I'm happy to go through setup with you. Just send me a few days
>    and times that suit you, along with your time zone, and I'll send you a Zoom invitation.
>
> Keep [this page](https://volksswitch.org/index.php/conversant/) handy. It has
> everything in one place: a button to open Conversant, the how-to videos, the
> known issues, how to tell us about a problem, and my email. The
> [Beta Test Plan](https://volksswitch.org/index.php/beta-test-plan/) explains
> what we'll ask of you and what the app sends back to us.
>
> Let me know if you have **any** questions.
>
> Thanks again,
> Ken

## 1e. Welcome - Android

**When:** they're a fit and will use an Android tablet or phone. Send it first, then the keys (email 6).
**To:** the tester{to-helper}.

> Subject: Welcome to the Conversant AAC beta
>
> Hi [first name],
>
> Thanks for your answers. You're all set to start testing Conversant. I've attached a
> copy of the Beta Tester Responsibilities overview.
>
> {helper}I've copied [helper's name] on this email, as you asked. If you'd ever like me
> to stop copying them, just tell me.
>
> Here's how to get started:
>
> 1. **Watch the seven Getting Started videos.** Together they take about six
>    minutes. Start with [What Conversant Is For](https://volksswitch.org/index.php/conversant-videos/video-1-1/).
>    When each video ends, a Next button takes you to the following one, so you
>    don't need to come back here. If you'd rather pick one, here they are:
>    [What Conversant Is For](https://volksswitch.org/index.php/conversant-videos/video-1-1/),
>    [Installing Conversant](https://volksswitch.org/index.php/conversant-videos/video-1-2-android/),
>    [Adding Your AI Key](https://volksswitch.org/index.php/conversant-videos/video-1-3/),
>    [Keeping Your Information Safe](https://volksswitch.org/index.php/conversant-videos/video-1-4-android/),
>    [Do You Need a Speech Service?](https://volksswitch.org/index.php/conversant-videos/video-1-5/),
>    [Adding Your Deepgram Key](https://volksswitch.org/index.php/conversant-videos/video-1-6/)
>    and [Adding Your Tester Name](https://volksswitch.org/index.php/conversant-videos/video-1-7/)
> 2. **Open Conversant** in Chrome at [conversant.volksswitch.org](https://conversant.volksswitch.org/),
>    then install it. The [Installing Conversant](https://volksswitch.org/index.php/conversant-videos/video-1-2-android/) video shows how. You don't have
>    to install anything from the Play Store.
> 3. **Add your AI key.** During the beta, we pay for the AI that writes the
>    suggestions. Your key is in a separate email called "Your Conversant keys".
>    The [Adding Your AI Key](https://volksswitch.org/index.php/conversant-videos/video-1-3/) video shows where to paste it.
> 4. **Add your tester name.** This name tells us which weekly reports from the
>    app are yours. In Conversant, open Settings, then the Troubleshooting tab,
>    then "Who these reports come from". Type this into the "Tester name" box:
>
>    **[tester name]**
>
>    The [Adding Your Tester Name](https://volksswitch.org/index.php/conversant-videos/video-1-7/) video shows where to type it.
> 5. **Add your Deepgram key.** On an Android device, Conversant needs a speech service to
>    hear the person you're talking with. During the beta, we'll provide one
>    called Deepgram. This key is in the same email as your AI key.
>    The [Adding Your Deepgram Key](https://volksswitch.org/index.php/conversant-videos/video-1-6/) video shows where to paste it, and how to
>    choose Deepgram to hear the other person. Both steps are needed.
> 6. **Setup help.** I'm happy to go through setup with you. Just send me a few days
>    and times that suit you, along with your time zone, and I'll send you a Zoom invitation.
>
> Keep [this page](https://volksswitch.org/index.php/conversant/) handy. It has
> everything in one place: a button to open Conversant, the how-to videos, the
> known issues, how to tell us about a problem, and my email. The
> [Beta Test Plan](https://volksswitch.org/index.php/beta-test-plan/) explains
> what we'll ask of you and what the app sends back to us.
>
> Let me know if you have **any** questions.
>
> Thanks again,
> Ken

## 2. The kind decline

**When:** a sign-up, or an invited person, answers "No" to "Are you 18 or older and making your own decisions?"
**To:** the person who answered. Write it personally, and adjust as needed.

> Subject: Your Conversant AAC beta sign-up
>
> Hi [first name],
>
> Thanks for your interest in Conversant. If you chose "No" on the question about
> being 18 or older and making your own decisions by mistake, just tell me and
> we'll carry on.
>
> Otherwise, I'm sorry to say the beta is open only to adults who make their own
> decisions. That's because of how we've set up the beta, and it isn't a judgment
> about you.
>
> We do want Conversant to reach more people later. Would you like me to keep your
> details and get in touch when that happens? If not, I'll delete them.
>
> Best wishes,
> Ken

## 3. Thank you to the referrer

**When:** the "Tell us about someone" form arrives.
**To:** the person who filled it in.

> Subject: Thanks for telling us about [their first name]
>
> Hi [referrer's first name],
>
> Thank you for telling us about [their first name]. I'll write to them directly
> to explain the beta and ask whether they'd like to take part.
>
> Since our testers make their own decisions, I'll leave it to [their first name]
> to tell you whether they've joined.
>
> Thanks again for thinking of us,
> Ken

## 4. Invitation to the person referred

**When:** the "Tell us about someone" form arrives (send after email 3).
**To:** the person referred, and nobody else.

> Subject: An invitation to try Conversant AAC
>
> Hi [first name],
>
> [Referrer's name] told us you might like to try Conversant AAC, and said it was
> fine for me to get in touch.
>
> Conversant is a free app that helps people who use AAC reply in a few seconds,
> in their own voice, so they can keep up in a conversation. It listens to the
> other person and offers four replies. You tap one and the app speaks it. If none
> of them fit, you can type your own words.
>
> This one-minute video shows what it's for:
> [What Conversant Is For](https://volksswitch.org/index.php/conversant-videos/video-1-1/).
>
> We're looking for people to test it, and you're very welcome to join. Whether
> you do is entirely up to you. You can read more on the
> [beta page](https://volksswitch.org/index.php/conversant-beta/).
>
> If you'd like to join, you can fill in the "Sign up yourself" form on that page.
> Or just reply to this email with your answers to these five questions:
>
> 1. Are you 18 or older and making your own decisions?
> 2. What device would you use: an iPad, an Android tablet or phone, a Windows
>    computer or tablet, a Chromebook, or a Mac?
> 3. Would you like someone to help you during the beta? If so, who, and should I
>    copy them on our emails?
> 4. How do you choose things on a screen? Touch, a mouse, a head pointer, and eye gaze
>    that moves the pointer all work. If you use switches, tell me. We're still working
>    on those, and I'll explain what works today.
> 5. Will you use Conversant at a school, workplace or care program that has rules
>    against recording people, or against turning what they say into text? Conversant
>    listens to the other person through the microphone and sends what they say over
>    the internet to be turned into text. It doesn't keep the sound, but it saves the
>    text on your device unless you tell it not to. A place that doesn't allow
>    recording may not allow this either. You can still join; I'd just like to know so
>    we can plan for it.
>
> If you'd rather not join, you don't need to reply. I won't contact you again.
>
> Best wishes,
> Ken

## 5. When the invited person answers

**Yes, 18 or older:** if they answered every question, they're ready for step 3 of the
onboarding steps. If they filled in the sign-up form instead, send email 0.
**No on the age question:** send email 2.

## 6a. Your Conversant keys - computer

**When:** right after the welcome, for a Windows computer or tablet, a Chromebook or a Mac.
Only Ken fills in the key, and only here. Copy it from the password manager.
**To:** the tester, and their helper if the tester asked for the helper to be copied.

> Subject: Your Conversant keys
>
> Hi [first name],
>
> Here's the AI key you'll need to set up Conversant. Please keep this email in case you
> need the key again. It's only for setting up your device, so please don't share it with
> anyone else.
>
> **Your AI key.** Copy all of it, from "sk-ant" to the end:
>
> **[AI key]**
>
> The [Adding Your AI Key](https://volksswitch.org/index.php/conversant-videos/video-1-3/) video shows where to paste it.
>
> If Conversant ever stops suggesting replies, tell me and I'll look into it.
>
> If you ever lose your device, or think someone else has your key, tell me. I'll turn
> it off and send you a new one.
>
> Thanks,
> Ken

## 6b. Your Conversant keys - iPad or Android

**When:** right after the welcome, for an iPad or an Android tablet or phone.
Only Ken fills in the keys, and only here. Copy them from the password manager.
**To:** the tester, and their helper if the tester asked for the helper to be copied.

> Subject: Your Conversant keys
>
> Hi [first name],
>
> Here are the two keys you'll need to set up Conversant. Please keep this email in case
> you need them again. They're only for setting up your device, so please don't share them with anyone else.
>
> **Your AI key.** Copy all of it, from "sk-ant" to the end:
>
> **[AI key]**
>
> The [Adding Your AI Key](https://volksswitch.org/index.php/conversant-videos/video-1-3/) video shows where to paste it.
>
> **Your Deepgram key.** Copy all of it:
>
> **[Deepgram key]**
>
> The [Adding Your Deepgram Key](https://volksswitch.org/index.php/conversant-videos/video-1-6/) video shows where to paste it.
>
> If Conversant ever stops suggesting replies, tell me and I'll look into it.
>
> If you ever lose your device, or think someone else has your keys, tell me. I'll turn
> them off and send you new ones.
>
> Thanks,
> Ken
