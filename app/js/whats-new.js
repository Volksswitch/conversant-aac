/* "What's new" post-update notice.
 *
 * Conversant auto-updates itself on launch (a redeployed sw.js activates and the
 * controllerchange handler in index.html reloads the page — see index.html). After
 * that silent update, the freshly-loaded build shows the user a short, plain-language
 * summary of what changed since the version they last saw, so an update never happens
 * invisibly. Modeled on the Keyguard Designer web app's "What's new" system.
 *
 * The notes are BUNDLED in the app (the RELEASE_NOTES map below), not fetched — so
 * the notice works even offline / on locked-down networks: the freshly-loaded app
 * already IS the new version, so it carries its own notes.
 *
 * RELEASE_NOTES is generated from the user-facing CHANGELOG.md by
 * scripts/apply-release-notes.mjs (trigger: "apply release notes"). Do NOT edit the
 * block between the @@RELEASE_NOTES markers by hand — edit CHANGELOG.md and regenerate.
 */

import * as storage from './storage.js';
import * as platform from './platform.js';

// Clinician/user-facing "What's new" notes, keyed by app version string
// (major.minor.patch). Versions with no user-visible change simply have no key.
// @@RELEASE_NOTES_START@@
const RELEASE_NOTES = {
  "0.15.53": [
    "Fixed: your list of documents could be lost. If Conversant couldn't read the list for a moment, for example while OneDrive was still downloading it, adding a document could make the others disappear from My Documents. Now the list is left alone and Conversant asks you to try again.",
    "Fixed: a document could turn up blank. If Conversant was closed while it was moving your documents to their new folder, one of them could be listed with nothing in it. The next time you start Conversant, it finishes the move and brings the text back.",
    "Fixed: the paid voice could go silent and stay silent. If the connection stalled while a reply was downloading, that reply and everything after it went unspoken. Now Conversant gives up on it, says the reply in this device's own voice, and carries on.",
    "Fixed: two voices talking at once. When the paid voice failed and this device's voice took over, your next reply could play on top of it. Now the new reply takes over.",
    "Response options no longer wait forever. If the AI doesn't answer within 20 seconds, Conversant now says so and offers Try again. Before, a bad connection could leave you waiting with nothing on screen to say why.",
    "Fixed: Listen could stay on and hear nothing if the microphone's sound stopped more than once while Conversant was open. It now recovers every time, not only the first.",
    "Fixed: a topic you had switched off could still shape the response options. This happened when you switched it off, or changed to another topic, while its documents were still loading."
  ],
  "0.15.52": [
    {
      "for": "ipad",
      "note": "Coming back to Conversant with a paid hearing service. If the sound didn't come back with it, Listen used to stay lit while nothing was heard. Now Listen turns off, so you can tap it and carry on."
    },
    {
      "for": "ipad",
      "note": "A reply tapped just as listening restarts is no longer lost. Conversant waits for the microphone to finish before it speaks."
    },
    "Holding phrases stop when you leave Conversant for another app or lock the screen. They start again after you come back."
  ],
  "0.15.49": [
    "Fixed: \"Give me a second\" in Practice. After you chose an option that asks for a moment, the other person stayed silent until you tapped Listen twice. Now they reply the way they do after any other answer.",
    "What the other person says after you ask for a moment now appears on its own line, below yours. It used to be added to the end of their earlier line. The saved conversation is fixed too.",
    "Fixed: \"How well it heard them\" in your usage summary (Settings, Troubleshooting) always said no words were in doubt. It now starts fresh and counts only conversations from this version on, leaving out Practice."
  ],
  "0.15.48": [
    "Clearer wording when you delete Conversant from a device (Settings, About). The button now says \"Delete Conversant\", because your data folder is kept unless you check the box. The message that follows lists what is still in that folder."
  ],
  "0.15.47": [
    "Suggestions now come from a newer AI model, Claude Sonnet 5.6. In our tests its suggestions were shorter and fit the conversation better, and they arrived about as quickly. Each set costs slightly more than before, a little over half a cent. There's nothing for you to change."
  ],
  "0.15.46": [
    "A new \"Taking questions\" button for the Context band. Tap it when you're the center of attention and answering questions, such as after a talk. With a topic switched on, each question gets four answers drawn from that topic's documents: a short one first, then longer ones you can choose to go deeper. Add the button in Settings > Express Panel and Keyboard > Context. It switches off at End conversation, and \"Just listening\" and \"Taking questions\" switch each other off.",
    "Topics no longer have a \"Brief\" or \"In depth\" setting. A topic now just chooses which documents the AI uses. Whether you get your usual short options or longer answers depends on whether \"Taking questions\" is on. If you had a topic set to \"In depth\", tap \"Taking questions\" along with it to get the same longer answers.",
    "A topic now stays on after End conversation, like a place. After a talk, people often come up to keep talking about the same subject. Tap the topic again to switch it off.",
    "\"Just listening\" now suggests shorter ways to join in, a few words to one sentence, and uses the documents of any topic that's switched on.",
    "\"Show only the short label\" moved from the topic form to the \"Taking questions\" button's row in Settings > Express Panel and Keyboard > Context."
  ],
  "0.15.45": [
    "If ElevenLabs speaks for you, your voice may sound different. ElevenLabs is switching off its older voices (Roger, Sarah, Eric, Charlie, River and others) on December 31. If you chose one of those, Conversant now uses the replacement ElevenLabs names for it. The replacements don't sound exactly the same, so try yours with \"Test this voice\" in Settings > Speech, and choose another if you'd like. The list there now shows ElevenLabs' new voices, along with any voices you've made yourself."
  ],
  "0.15.44": [
    "The spending figure in Settings > About is more accurate. Three prices were out of date: Google Cloud's hearing price was a third too low, and Azure's speaking price and the AI's price for reused text were a little high."
  ],
  "0.15.42": [
    "New, to try: a \"Just listening\" button. For when other people are talking with each other and you might want to join in. While it's on, Conversant keeps listening but says no holding phrases, and its options are ways to join in. Each set stays on screen long enough to read (8 seconds; you can change this in Settings > Conversation > Listening). Saying anything turns it off. Add the button in Settings > Express Panel and Keyboard, in the Context section.",
    "Turning Listen off now stops the holding phrases. Conversant could still say \"I'm working on that\" several seconds after you had stopped listening. A phrase already playing finishes, and nothing more is said until you turn Listen back on."
  ],
  "0.15.41": [
    "My Topics now describes everything topics are for, not only taking questions after a talk. A Brief topic is just as useful at a doctor's visit, with your medicine list or test results."
  ],
  "0.15.40": [
    "Fixed: with \"Use switches\" turned on, Conversant could stop answering to touch, even on the start screen after closing and reopening it. It was taking taps for mouse clicks used as switches. Touch now works alongside the switches, as it should."
  ],
  "0.15.39": [
    "Fixed: pasting a key that had a line break or a space in the middle, which can happen when you copy it from an email, could say \"The key could not be saved on this device\", and Test would then fail. Conversant now takes those out of a pasted key."
  ],
  "0.15.38": [
    "You can ask about a choice before you make it. When the other person offers choices and you tap one of the choice buttons in the Express Panel, three of the new options choose it and the fourth asks about it, such as \"Can you tell me more about the risotto?\" Tap \"New 4\" for a different question.",
    "The choices come back after you ask about them. When you ask a question instead of choosing, the choice buttons stay up while the other person explains, and then their choices return to the Response Options. You can ask about as many of them as you like. The choices go away when you choose one, turn them all down, or the other person moves on."
  ],
  "0.15.37": [
    "Reframe keeps to what you typed. When you type something in \"In my own words\" and tap Reframe, all of the new options now say it, and they answer what the other person just asked. Before, one option might say it while the others declined or changed the subject."
  ],
  "0.15.36": [
    "In Settings, \"Gaps between buttons\" has moved from the Screen Layout tab to the Keyguard Design tab, right after \"Spacing\", so all the spacing settings are in one place.",
    "The Keyguard Design tab now says how much spacing a keyguard needs: a screen edge margin that, with the edge of the case opening, comes to at least 7 mm, and at least 2 mm of keyboard separation and button spacing.",
    "\"Reset spacing to default\" now sets the button spacing to 2 mm, the least a keyguard needs. It is also where a new install starts. If you already use Conversant, your spacing stays as it is.",
    "Button spacing is now set in millimeters, from none to 5 mm, so it means the same on every screen. Your current spacing stays as it is until you move the slider."
  ],
  "0.15.35": [
    "When a suggestion is about how something is spelled, it now says the letters out loud. For example, \"Marc, with a C. Most people write it with a K.\" Before, it might say \"Everybody writes Mark\", which sounds the same as \"Marc\" when spoken.",
    "Fixed: after Conversant had been left open for a day or more, all sound could stop, the voice and listening both, until you closed and reopened the app. Conversant now notices when its own repair hasn't brought the sound back, and restarts itself as soon as you aren't in the middle of a conversation."
  ],
  "0.15.34": [
    "Testing your API key now tells you when the key is fine but Anthropic won't accept the connection from where you are. This usually happens when a VPN is on. Before, it told you to check that you'd copied the key correctly, which didn't help."
  ],
  "0.15.33": [
    "New: \"Save keyguard design\" replaces the screen openings file and the layout file. On the \"Keyguard Design\" tab, choose your tablet under \"Your tablet\", then tap \"Save keyguard design\". It saves a file that the Volksswitch keyguard designer opens directly, with your tablet, which way the screen is turned, and the position of every button already filled in. Have Conversant filling the screen when you save it (full screen, or an installed app with nothing below it), or the openings come out in the wrong place. \"Generate Screen Openings\", \"Load layout file\", and the \"Title Bar Height\" and \"Device make and model\" boxes are gone: the app now works out the space above it, and the tablet you choose names the device."
  ],
  "0.15.32": [
    "New: spacing in millimeters, for keyguard design. On the \"Keyguard Design\" tab, choose your tablet under \"Your tablet\". Each spacing setting (Screen edge margin, Keyboard separation, Transcript separation and Button spacing) then shows the distance it sets in millimeters as you move it. The tablet list is the same one the Volksswitch keyguard designer uses. If your tablet isn't listed, choose \"My tablet isn't listed\" and measure the screen against a credit card. The round handles for dragging the layout borders are now their intended 10 mm across once the app knows your tablet."
  ],
  "0.15.31": [
    "New: a keyguard layout file. On the \"Keyguard Design\" tab, \"Save layout file\" saves a small file with just this screen's layout settings and measurements, to email to the person making your keyguard. Type your device's make and model in the box first. Nothing personal goes in it: no phrases, people, places, conversations or keys. \"Load layout file\" loads one someone sends back: it changes only how the screen is laid out, then restarts the app.",
    "Fixed: on a new topic, choosing \"In depth\" and then tapping \"My Documents\" before saving switched the choice back to \"Brief\". It now comes back as you left it."
  ],
  "0.15.30": [
    "\"Restart — clear all answers\" in About Me now also removes the Express Panel buttons and phrase lists of the people, places and topics it clears. Before, they stayed on the panel. If some are still left over from an earlier Restart, pressing Restart again removes them.",
    "Removing a person, place or topic in About Me now takes its button off the Express Panel straight away, and switches it off if it was on. Before, the button could stay on screen until the panel was next redrawn.",
    "Removing a person also removes the wording instructions you kept or typed for talking with them, which used to stay listed under \"How I Sound\". A practice scenario linked to them is kept, but no longer uses their About Me details. The warning before you remove someone says what will go.",
    "Documents for your topics now have their own place: \"My Documents\", at the top of About Me → \"My Topics\". Add a PDF or pasted text there, and replace or remove documents there too. Each document is kept once and any number of topics can use it, so a topic's form now just has a checkbox for each document plus a \"My Documents\" button. Before replacing or removing a document, the app tells you which topics use it. When you remove a topic, it asks whether to remove any document that no other topic uses. \"Restart — clear all answers\" keeps your documents unless you choose to delete them in a separate question afterwards.",
    "Each topic now has a \"Response options\" choice: brief or in depth. In depth is how topics have always worked: four answers drawn from the topic's documents, for taking questions after a talk. Brief gives your usual short response options, and the AI uses the topic's documents when they help. For example, a topic holding your test results or a week of meal notes, switched on at a doctor's visit, lets the AI answer \"What were your cholesterol numbers?\" from your own results. New topics start as brief; topics you already have stay in depth. \"Show only the short label\" now appears only on in-depth topics.",
    "Switching a brief topic off asks the AI again without its documents, so the response options on screen stop drawing on them right away.",
    "In your data folder, the folder that holds your documents is now called \"documents\" instead of \"sources\", to match \"My Documents\". The app moves your existing documents across by itself the first time it starts. If you use the same data folder on two devices, update both: until a device is updated, it won't see the documents."
  ],
  "0.15.29": [
    "In About Me, the answer for turning off joking replies now reads \"No — keep my response options straight\". If you had already chosen it, it is still chosen.",
    "With \"What the command buttons show\" set to words, the \"Ask them to repeat\" button now says \"What?\" instead of \"Pardon?\".",
    "On a topic's form, \"Show only the short label\" is now a checkbox that stays put. It used to be a button that disappeared once tapped, so you couldn't see your choice or change your mind there, and it didn't appear at all on the next topic. Now every topic shows it, checked or not, and unchecking it puts your response options back the way you had them."
  ],
  "0.15.28": [
    {
      "for": "ipad",
      "note": "If the sound on your iPad or iPhone stops working after Conversant has been left open for a long time, the app now notices. While Conversant is on screen it checks its sound every 30 seconds, and again when you come back to it, and quietly replaces any part that has stopped. A paid voice that can't play says your words in this device's own voice instead of staying silent. If paid listening hears nothing, your next tap on Listen starts it again with a fresh connection to the sound. If that still doesn't work, Conversant restarts itself the next time no conversation is under way, and you tap Start as usual."
    }
  ],
  "0.15.27": [
    "When a paid service is listening but no sound at all comes from the microphone, the conversation pane now turns faint red, and a problem report shows what happened. Before, the Listen button lit and nothing was heard, with no sign that anything was wrong."
  ],
  "0.15.26": [
    "Conversant no longer gets stuck on the Start screen when the browser won't answer about your data folder. After a recent Chrome update, Start and the \"send a report\" link could both do nothing at all. Now Start carries on after a few seconds and offers to let Conversant back into your folder. If that doesn't work, carry on and choose the folder again in Settings. If starting takes more than a second, the button says \"Starting…\", and the report link says \"Preparing the report\" as soon as you tap it.",
    {
      "for": "ipad",
      "note": "When a paid service hears the other person, the listening tone now plays once Conversant is actually listening. It used to play just before the microphone started to open, so someone who began talking at the tone could lose their first words. The tone may sound a little tinny now, because the microphone is already on when it plays. With an iPad or iPhone's own listening in Safari, nothing changes."
    }
  ],
  "0.15.25": [
    "When Deepgram hears the other person, listening is ready a little sooner. Conversant now connects to Deepgram while the microphone is still opening, instead of waiting until it's open. On an iPad it also connects while the listening tone plays. The Listen button lights up sooner, and the other person's first words appear sooner.",
    "A problem report now says how long the microphone took to start each time listening was turned on, step by step. Anything the other person says before the microphone is ready can't be heard, so this shows where the time goes on your device."
  ],
  "0.15.24": [
    "After you update an iPad from an iPadOS older than 26, the conversation area no longer turns red the first time you open Conversant, and what you had entered is saved properly from then on."
  ],
  "0.15.23": [
    "If Conversant can't save files on your device, it now tells you right after you press Start, every time until it's fixed, and Settings says so too, under \"Where Your Data Is Kept\" (or \"Data Folder\" on a computer). It says what is still kept, what isn't, and how to fix it. Before, it could say your data was safe when nothing was being saved.",
    "On an iPad whose iPadOS is too old to let Conversant save files, the conversation area no longer turns red every time the app opens. Updating iPadOS is still needed for your information to be saved.",
    "Testing a paid voice in Settings no longer waits forever. If the voice service hasn't answered within 15 seconds, the Test stops, says so, and lists a few things to try."
  ],
  "0.15.22": [
    "A problem report now checks the services Conversant depends on. While it's being prepared, the report tests the AI and any service you pay for to hear the other person or to speak for you, and says whether each one answered. That way we know right away whether they were working when you sent it. Nothing is played out loud, and the tests together cost a tiny fraction of a cent. The report also goes through each step of hearing the other person, in order, and says where it stops working."
  ],
  "0.15.19": [
    {
      "for": "computer",
      "note": "A stray right-click or wheel press no longer gets in the way. The right mouse button no longer opens the browser's menu over Conversant, and pressing the wheel no longer starts the browser's scrolling cursor. Neither did anything for Conversant, and a press by mistake could cover the buttons mid-conversation. In a text box, the right-click menu still works, so you can paste or pick a spelling. Rolling the wheel still scrolls."
    }
  ],
  "0.15.17": [
    "You can now delete everything Conversant keeps on a device, for when you decide to stop using it: Settings, About, \"Delete Conversant from this device\". It asks twice before it deletes anything, and offers to save a backup first. If you chose a data folder, it's kept unless you check \"Also delete what Conversant saved in my data folder\"; anything else in that folder is never touched."
  ],
  "0.15.15": [
    "Changing \"Don't save conversations by default\" in Settings now applies to your very next conversation. Before, the first conversation after the change still followed the old choice. A conversation that is already going keeps its own choice; use the \"Don't save\" button for that one."
  ],
  "0.15.14": [
    "Apple's Switch Control and VoiceOver can reach the Paste, Clear and Test buttons more easily. In Settings, each key box and its buttons are now marked as one group, so the scan reaches the buttons beside the box, not only the box itself."
  ],
  "0.15.13": [
    "No more false \"The app didn't start up properly\" message. Sometimes, mostly on an iPad, the app showed this red message at launch when nothing was wrong: it had only failed, for a moment, to check for a newer version. It now checks again when you press Start, and says nothing.",
    "The red start-up message now has its own \"Send a report\" button. On a short screen the message's top line could be cut off and the report link below it pushed out of sight. Now the message starts at the top, the rest scrolls into view, and you can report straight from the message."
  ],
  "0.15.12": [
    "When there's nothing from the other person to answer, the \"New 4\" button now suggests things you could say to keep the conversation going, or to start one. Before, it did nothing at all. Press it again for a different set. If you tap a person, place or feeling while these are showing, you get a new set that takes it into account.",
    "In Practice, if you ask the other person to speak again before you've answered, they now carry on talking. Before, nothing happened."
  ],
  "0.15.11": [
    "With a paid service hearing the other person, Conversant now waits until the microphone has actually gone quiet before it treats a gap as a pause. It could decide they had paused while they were still talking, because the service sends their words back in bursts, so new response options appeared partway through what they were saying. In a noisy room, where it never hears quiet, it waits at most 2 seconds longer than before."
  ],
  "0.15.10": [
    "Holding phrases such as \"I'm working on that\" no longer come back after every pause while the other person is still talking. After the first one, the next waits for a longer silence (\"Subsequent delay\", 10 seconds unless you change it), and there are never more than your \"Maximum per turn\" until you reply. On an iPad with a paid service hearing the other person, each holding phrase closes the microphone for a moment, so this also leaves them room to finish what they are saying."
  ],
  "0.15.9": [
    {
      "for": "ipad",
      "note": "With a paid service hearing the other person, Conversant could hear nothing at all, because since version 0.15.3 the iPad passed on the other person's voice far too quietly. Their voice now comes through at its normal level again."
    },
    {
      "for": "ipad",
      "note": "With Azure, Google Cloud or ElevenLabs hearing the other person, a sentence they finished just before Conversant said something, such as \"I'm working out my answer\", could be lost. It is now kept, and the suggestions answer it."
    },
    {
      "for": "ipad",
      "note": "With a paid service hearing the other person, leaving Conversant and coming right back just after it had said something could leave the Listen button lit while nothing was being heard, and tapping it did nothing. Listening now keeps going, and Listen always turns it off."
    },
    {
      "for": "ipad",
      "note": "With a paid service hearing the other person, leaving Conversant just after it had said something could switch listening off and turn the screen pink for an error that wasn't real. Listening now comes back when you return."
    },
    {
      "for": "ipad",
      "note": "With a paid service hearing the other person, the Listen button could stay dark while Conversant was listening, for example after tapping \"Ask them to repeat\" right after Listen. The button now shows when Conversant is listening."
    },
    {
      "for": "ipad",
      "note": "With a paid service hearing the other person, something you said right after one of Conversant's holding phrases could play quietly or sound like a phone call. It now plays clearly."
    },
    {
      "for": "ipad",
      "note": "With a paid service hearing the other person, ending a conversation or turning Listen off while Conversant was talking could turn the iPad's microphone back on for a moment afterwards. It no longer does."
    },
    "With a paid service hearing the other person, a quiet speaker who was already talking when listening started again, for example after Conversant said something, could go unheard. Conversant now remembers how quiet the room was, so they are heard from their first word.",
    "With a paid service hearing the other person, a fan, heater or kettle that came on while the other person was talking could keep Conversant sending sound to the service, and paying for it, until the noise stopped. It now stops within a few seconds of them finishing, or within about 15 seconds if the noise is nearly as loud as their voice.",
    "A Deepgram key pasted with a space inside it could leave the microphone switched on. It no longer does."
  ],
  "0.15.8": [
    {
      "for": "ipad",
      "note": "With a paid service hearing the other person, pressing Listen could show the iPad's microphone symbol while the Listen button stayed dark and nothing was heard. Listen now starts properly. If it ever cannot, the button stays dark and pressing it again starts it."
    }
  ],
  "0.15.7": [
    {
      "for": "ipad",
      "note": "With a paid service hearing the other person, the first Listen after opening Conversant could fail and turn the screen pink. It now works the first time."
    }
  ],
  "0.15.6": [
    {
      "for": "ipad",
      "note": "With a paid service hearing the other person, what Conversant says while it is listening, such as \"I'm working out my answer\", now plays at full volume and sounds clear. Conversant stops hearing for the moment it is talking, so it can't mistake its own words for the other person's."
    }
  ],
  "0.15.5": [
    {
      "for": "ipad",
      "note": "What Conversant says while it is listening, with a paid service hearing the other person, is louder again: twice the boost added in the last update."
    }
  ],
  "0.15.4": [
    {
      "for": "ipad",
      "note": "With a paid service hearing the other person, what Conversant says while it is listening is now louder, so the other person can hear it as well as everything else it says."
    }
  ],
  "0.15.3": [
    {
      "for": "ipad",
      "note": "With a paid service hearing the other person, what Conversant says while it is listening, such as \"I'm working out my answer\", should now sound as clear as everything else instead of like a phone call."
    }
  ],
  "0.15.2": [
    "Settings → About now names the app's license correctly: Apache License 2.0. It said MIT.",
    "If you pay for a service to hear the other person, Conversant now adjusts to how quiet your room is, so a microphone that reaches it quietly can still be heard. Before, quiet speech could go unheard with nothing on screen to say why.",
    {
      "for": "ipad",
      "note": "With a paid service hearing the other person, Conversant's voice could turn very quiet once it stopped listening, and stay quiet until you pressed Listen again. It should now stay at your normal volume."
    }
  ],
  "0.15.1": [
    "\"End conversation\" and \"Don't save\" now always ask for a second tap, even if you chose \"One tap\". Switch users already had this. You have at least 2 seconds for the second tap.",
    "A button that is waiting for its second tap now says \"Press again\" on it, so you can tell your first tap worked."
  ],
  "0.15.0": [
    "In \"In my own words\", the key where Enter used to be now shows the word the keyboard suggests. Tap it to finish the word; it adds the space for you. It's blank when there's no suggestion. Elsewhere, Enter is unchanged.",
    "A new keyboard layout, \"Most-used letters first\", puts the letters you type most at the start of each row. It's the same shape as QWERTY, so a keyguard made for QWERTY fits it. Choose it in Settings, on the Express Panel and Keyboard tab.",
    "\"Time allowed between the two taps\" (Settings, General, One tap or two) now also offers 2, 3 and 4 seconds."
  ],
  "0.14.0": [
    "You can now take questions on a subject you know, such as after a talk. In About Me, open My Topics and add a topic, the documents your answers should come from (pick a PDF, or paste text), and how you relate to the material. Put the topic's button on the Express Panel (Context band). When you tap it, each question you hear gets four answers drawn from your documents: a short one first, then three that go deeper. Ending the conversation switches the topic off. A topic can have its own Flex phrases, such as \"Thank you, next question\". After you speak one, the answers stay on screen so you can pick another to say more, and tapping Listen clears them for the next question. The documents are kept in a new \"sources\" folder inside your data folder.",
    "At a talk, if a question hangs on a word that could mean several things, such as \"covered\", a \"What do you mean by...?\" button appears at the end of the Flex band. Tapping it asks, and the answers that follow take their explanation into account. It needs a Flex band with at least one row.",
    "At a talk, tap an answer while it is being spoken to pause it. You can then say something else, such as a correction, and tap the answer again to carry on from the start of the sentence it was in.",
    "In About Me, a People entry can now be marked as a group, such as an audience (\"SLPs and OTs\"). The app then speaks to them as a group and doesn't greet them by name.",
    "At a talk, the app checks each answer for wording it should not use, such as \"to be honest\" or a British word. If it finds some, it asks for that answer to be reworded, and the new wording replaces it on screen a moment later, unless you have already tapped it.",
    {
      "for": "ipad",
      "note": "When the app is installed on the Home Screen of an iPad or iPhone, its warning about listening now suggests adding a paid service for hearing the other person, instead of suggesting you open it in Safari."
    }
  ],
  "0.13.38": [
    "On the Speech tab, the voice list and its Test button now appear right under the speech service you chose, instead of below all of them.",
    "If the app asks for an API key when you start it, adding the key in Settings and closing Settings now takes you straight into the app. Before, it asked for the key again.",
    {
      "for": "ipad",
      "note": "When you use the device's own voice, a response you tap is now said on the first tap. Before, a holding phrase could get stuck, and the next thing you tapped was lost."
    },
    {
      "for": "ipad",
      "note": "The listening tone now plays when you tap Listen, and the microphone opens just after it. Before, the tone could come out over the first words of your next reply."
    }
  ],
  "0.13.37": [
    "On a narrow screen, Azure's key box now fills the width like the other speech services, with its buttons on the line below. Azure's key and region now sit on separate lines on every screen."
  ],
  "0.13.36": [
    "On a narrow screen, the box for an API key keeps its full width and its Paste, Clear and Test buttons move to the line below, so you can see what you pasted."
  ],
  "0.13.35": [
    "When a doctor, nurse or therapist asks about your pain or other symptoms, the suggestions no longer answer for you. Asked how bad your pain is from one to ten, you'll see options like \"It's hard to put a number on it\", \"Let me give you a number\" or \"Is ten the worst?\", and the number button gives the number itself. Before, a suggestion could say \"Pretty bad today\", which is easy to tap by mistake and would be written down as your answer. Everyday questions from family and friends, like \"Did you sleep okay?\", still get the usual yes and no answers.",
    "Suggestions no longer start with an empty \"So\" or \"Oh\", and they copy your own Express Panel buttons less often. You tap those buttons yourself when you want them.",
    "OpenAI is no longer offered as a speech service. OpenAI is retiring the voices Conversant used in January, with no straightforward replacement. If you had chosen OpenAI to hear the other person or to speak for you, Conversant now uses this device's own hearing and voice, and your OpenAI key has been removed from this device. To use a paid service again, choose Azure (recommended), Google Cloud, Deepgram or ElevenLabs in Settings > Speech."
  ],
  "0.13.34": [
    {
      "for": "android",
      "note": "If you set Conversant to stay upright, it now opens upright. Before, an installed copy opened sideways until you pressed Start, with the Start button partly off the screen. Your phone may take a day or so to pick up the change."
    }
  ],
  "0.13.33": [
    "If a key you paste or type can't be saved on this device, the app now says so under the box. The key still works until the app closes, and Test uses it instead of saying the box is empty."
  ],
  "0.13.32": [
    {
      "for": "ipad",
      "note": "The \"Tap the Paste bubble\" hint is shorter, so Safari's bubble no longer covers part of it."
    }
  ],
  "0.13.31": [
    {
      "for": "ipad",
      "note": "When you tap a Paste button and Safari puts up its own small Paste bubble, the app now tells you to tap the bubble to finish."
    },
    {
      "for": "ipad",
      "note": "When a Paste button beside a key box can't paste, the message now gives the steps that work: tap the box, then touch and hold it until Paste appears, and choose Paste."
    }
  ],
  "0.13.30": [
    "When the app opens, it appears in your own layout straight away. A plain layout no longer flashes up for a moment first."
  ],
  "0.13.29": [
    "After an update, one tap on Start now takes you straight to the \"What's new\" notes. The app no longer restarts after that first tap and asks you to tap Start again."
  ],
  "0.13.28": [
    "In Settings, Express Panel and Keyboard, when you add a partner, place, feeling or sound, the list now scrolls so you can see the new one. Before, it could be added out of sight at the bottom, so it looked as if nothing had happened."
  ],
  "0.13.27": [
    "Fixed: the weekly usage report included your \"Words the voice gets wrong\" list. It now says only how many words are on the list, never the words themselves. The name of your saved settings profile is left out too.",
    "Before you restore a backup or load a saved settings profile, the app now tells you if it would change whether conversations are saved, or whether a chime plays when listening starts.",
    "A setting in a backup or profile that the app cannot use, for example one that was damaged or edited by hand, is no longer applied. Your own setting stays as it is, and the app tells you which one it was.",
    "Restoring a backup now saves a copy of what was on your device first, so you can go back if it was the wrong file. The message after the restore says where the copy is. On an iPad, the copy appears in the list of backups under Settings > General > Settings backup.",
    "Importing a practice scenario from a file now shows you the whole scenario first, and adds it only if you choose \"Add it\". A scenario from a file is also held to a sensible length, so a very long one can no longer run up your AI bill; the boxes where you write your own scenarios have the same limits.",
    "New: typing suggestions now offer the names of the people and places in About Me, and the words in your \"Words the voice gets wrong\" list, from the start, instead of only after you have typed them twice. They come with their capital letters as you wrote them, even when you type in lowercase: type \"sio\" and accept, and you get \"Siobhan\". Anything you marked Private is never suggested.",
    "New: Settings > Express Panel and Keyboard > Typing suggestions shows the words the keyboard suggests first because you use them. You can add a word, remove one, or clear the whole list.",
    "New: typing suggestions now work with accented letters. Names like José, Ramírez and Zoë can be learned and suggested, and you don't need an accent key: type \"jos\" and the suggestion offers \"José\", with the accent put in when you accept it."
  ],
  "0.13.26": [
    "The built-in goodbyes no longer end in exclamation points, so they're said calmly instead of excitedly: \"Bye.\" instead of \"Bye!\". If you haven't changed a goodbye yourself, it's updated for you. Any you've reworded stay exactly as you wrote them."
  ],
  "0.13.25": [
    "Sending a problem report is faster when you have many saved conversations, and while it is being prepared the message now shows moving dots, so you can see the app is still working.",
    "Problem reports and weekly reports now include errors again on devices where they had stopped. A saved marker could get stuck and make every later error look as if it had already been sent.",
    "The conversation pane no longer turns pink when your data folder is slow to open, for example when it is kept in Google Drive on an Android tablet. The app carries on normally in that case, so the pink only caused worry. The delay is still recorded for us."
  ],
  "0.13.24": [
    "In Settings, tapping a list near the bottom of the screen with your finger now opens the list. Before, the tap could land on the heading below it, which opened that section and closed the one you were in."
  ],
  "0.13.23": [
    "A saved key now always shows only its first and last few characters, even when you tap its box, so nobody can copy the whole key from Settings. To change a key, tap \"Clear\" and then paste or type the new one."
  ],
  "0.13.22": [
    "The AI key and each paid speech service now have a \"Clear\" button beside the key box, so you can empty the box in one tap instead of deleting the key a letter at a time. It asks before it removes a saved key."
  ],
  "0.13.21": [
    "On a Bluetooth speaker, the wait before the app speaks is back to a fifth of a second, after a pause of two seconds or more. The longer wait in the last release did not help enough to be worth it."
  ],
  "0.13.20": [
    "On a Bluetooth speaker, the app now gives the speaker a little longer to wake before it speaks, and does so after shorter pauses too. A phrase that would play instantly may start up to 0.4 seconds later.",
    "A problem report now carries only the errors we have not already been sent, each with its conversation, instead of every error since the app was first used. The full list is still in Settings > Troubleshooting."
  ],
  "0.13.19": [
    "With a paid voice on a Bluetooth speaker, the start of what the app says is no longer cut off after a quiet spell. The app now wakes the speaker first. A phrase that would play instantly may start a fifth of a second later.",
    {
      "for": "computer",
      "note": "\"Import a scenario\" now opens in your Downloads folder, where an exported scenario is saved."
    }
  ],
  "0.13.18": [
    "You can now share a single practice scenario. In Settings > Practice, tap \"Export\" beside one of your scenarios to save it to a file, and \"Import a scenario\" to add one from a file somebody gave you. Importing never replaces a scenario you already have."
  ],
  "0.13.17": [
    "On a new Express Panel, four buttons are now said more clearly in the paid voices: \"OK\", \"Maybe\", \"Bye\" and \"Thank you\". The words on the buttons are the same. If your panel is already set up, you can do the same yourself: tap the button in Settings and fill in its \"How to say it\" box (for example, \"Okay\" for \"OK\")."
  ],
  "0.13.16": [
    "Only one copy of Conversant can be used at a time. If it is already open in another window or tab, the new one says so and waits; close the other one and it is ready right away. Two copies would hear each other's voices and overwrite each other's saved files.",
    "On a computer or an Android device, choosing a data folder now starts with a short note: if OneDrive, Google Drive, iCloud or Dropbox backs that folder up online, your conversations are copied there too. On Windows, Documents and Desktop are often kept in OneDrive."
  ],
  "0.13.15": [
    "New in Settings > Speech: \"Words the voice gets wrong\". Type a word and spell it the way it sounds, and the app says it that way everywhere: your Express Panel phrases, the Commands phrases, and the suggested responses. A speaker button lets you hear it.",
    "Each phrase in Settings > Commands has a speaker button, so you can hear how it will sound before you use it.",
    "Express Panel phrases and the Commands phrases can now include the person's name or the time of day. \"Thank you, {name}.\" says \"Thank you, Mom.\" when Mom is selected, and \"Thank you.\" when nobody is. \"{time of day}\" says morning, afternoon or evening, so \"Have a good {time of day}!\" works all day. Use the \"Insert: Their name\" and \"Insert: Time of day\" buttons in the editors, so there is nothing to type. The button on the panel shows the words it will say.",
    "About Me has a new question: how your own name should be said, if the voice gets it wrong. Spell it the way it sounds, and the app says it that way everywhere, including in the suggested responses.",
    "With a paid voice, the phrases the app says over and over are now kept on your device: holding phrases, \"Ask them to repeat\", \"Hold on\", the wrap-up and goodbye phrases, openers that don't use a name, and your Express Panel phrases. They play right away from the first time each day, and they still play if the internet drops. After you press Start they are fetched quietly in the background, a few at a time; choosing a different voice fetches them again in the new voice.",
    "A holding phrase like \"I'm thinking about that\" now always finishes. Asking for different options, tapping one of the other person's choices, or using Reframe no longer cuts it off partway. When you tap something to say while one is playing, your words start half a second after it ends, so the two are never heard on top of each other or run together.",
    "The keyboard's number page now has a decimal point, so you can type 98.6 without switching back to the letters. It takes the place of \"&\", which you can type as \"and\".",
    "Tapping \"Ask them to repeat\" before anything has been heard still says the phrase, but no longer starts a saved conversation.",
    "Turning Listen off while a holding phrase is playing lets the phrase finish before the microphone closes. The button goes off right away, and nothing more is heard.",
    "If you turn \"Don't save this conversation\" on and then off again, what is saved afterward now shows normally in a problem report. Before, it was hidden as if it were private.",
    "A problem report now includes the list of what you did just before, even when automatic weekly reports are switched off."
  ],
  "0.13.14": [
    "Conversation Review can now show only the conversations where you and the app struggled. The new choice sits beside Real and Practice. It's grayed out when none of the conversations in the list had a struggle.",
    "In the Conversation Review list, the Who column is now blank when you didn't say who you were talking with, the same as the Where column. It used to say \"Someone\".",
    "When a conversation had more than one partner, the Who column now names all of them, in the order you talked with them."
  ],
  "0.13.13": [
    "The suggested layout now covers both keyboard positions. Move the keyboard from the bottom to the side, or back, and you get the layout suggested for that position: on a sideways tablet, the alphabet in four columns down the side, the response options two by two with \"New 4\" beside them, and more room for the conversation. How the response options are arranged is now kept separately for each keyboard position, like the keyboard layout. If you have already used the suggested layout, tap \"Use the suggested layout for this screen\" once more to fill in the other position."
  ],
  "0.13.12": [
    "Reporting a problem from Conversation Review no longer puts boxes across a keyguard. The box for your note sits where the last response option you didn't use was, so the conversation and the option you spoke stay in view. The report itself, and the message after it, sit where the conversation is shown."
  ],
  "0.13.11": [
    "A problem report now includes the conversation you're in, up to the moment you press Send. If you aren't in one, it includes your last conversation.",
    "In Conversation Review, a new Report button sends a problem report about the turn you're looking at. You can add a note first, and you see the whole report before it goes.",
    "\"Don't save this conversation,\" pressed partway through a conversation, now deletes the whole conversation from this device, not just what comes after. It asks first. The conversation itself carries on.",
    "In Conversation Review, a new Delete button removes the conversation you're looking at, and anything you rewrote in it, from this device. It asks first."
  ],
  "0.13.10": [
    {
      "for": "computer",
      "note": "The \"Screen orientation\" setting is gone from computers. A Windows tablet won't let the app hold the screen still, and laptops don't turn, so it never worked there."
    }
  ],
  "0.13.9": [
    "Every keyboard and Express Panel layout can now be used whether the keyboard sits at the side or the bottom of the screen. Each layout's name says what it looks like, for example \"Alphabet, 5 × 7, 32 buttons\".",
    "Two new layouts: QWERTY in two halves, five buttons across, for narrow screens; and the alphabet running down the columns is back.",
    "Seven layouts that only repeated another layout's shape are gone. If you used one, the app has switched you to the layout with the same shape, so your Express Panel buttons are where they were.",
    "You can now choose how the response options are laid out: in one row, or two by two with New 4 beside or below them. Look in Settings > Screen Layout.",
    "A new button in Settings > Screen Layout, \"Use the suggested layout for this screen\", sets up the screen to suit your device: a phone or tablet held upright, or one on its side.",
    "When you install the app on a new device, it now starts with the layout suggested for that screen.",
    "Restoring a backup or settings profile from a device with a different screen no longer changes this device's screen layout.",
    {
      "for": "android",
      "note": "A new \"Screen orientation\" setting in Settings > Screen Layout keeps the screen upright or sideways when you turn the device. It works when \"Use the whole screen\" is on or the app is installed on your home screen."
    },
    {
      "for": "computer",
      "note": "A new \"Screen orientation\" setting in Settings > Screen Layout can keep the screen upright or sideways on a computer that turns, such as a tablet. Not every device allows it; a line under the setting says whether yours did."
    }
  ],
  "0.13.8": [
    "In Conversation Review, only the response option you actually said can be tapped to rewrite it. The other options are grayed out.",
    "In Conversation Review, Undo and Redo now step back and forward through what you type in the box, a word at a time. Once the box is closed, Undo takes back a saved rewrite.",
    "The \"Rewrite this turn\" and \"Clear this rewrite\" buttons are gone from review. Tap the turn, the option you said, or \"In my own words\" to rewrite, and use Undo to take a rewrite back.",
    "\"Hear it\" reads out what is in the box while you are writing.",
    "The Save button in review shows a disk instead of a check mark.",
    "If you leave the box with changes you haven't saved, the app asks before throwing them away."
  ],
  "0.13.7": [
    "Conversation Review is simpler. Pick a turn that didn't sound like you, and the typing box opens with what you said at the time. Write the whole reply the way you'd have said it, and save it. Your rewrites with a person are used only when you talk with that person, and rewriting several turns with them does the most. Turns where you and the app struggled at the time are marked with a bar. Choosing a different response option, marking Express buttons, and correcting what the app heard are gone from review.",
    "About Me → People → \"How I talk with them\" has a new box for words you use a lot with that person, like \"nah\" or \"dude\". The app may use one of them in your suggestions when you're talking with that person.",
    "Settings now calls the suggested replies \"response options\" everywhere, the same word the User Manuals use, instead of sometimes calling them \"cards\".",
    "Keep a Reframe instruction with one tap. About Me → How I Sound → \"What the app has picked up\" now lists the instructions you typed with Reframe in your conversations. Tap \"Keep for everyone\", or \"Keep for\" the person you were talking with. A kept instruction is used every time, or only while that person's partner button is on.",
    "Asking for the same thing in different words now counts. \"Shorter\" and \"keep it to five words\" are the same request, so asking twice either way makes it a standing instruction. A request you make only with one person is kept for that person.",
    "Switching a partner button off now takes effect at once. The next suggestions no longer treat that person as still being there.",
    "Better at how long you like your replies. The app now compares the response option you pick only with others of the same kind, and leaves out the openers and goodbyes. It also uses your How I Sound answers about length.",
    "Short replies you type yourself are kept. A reply of one to three words used to be thrown away. Now it helps show how briefly you like to answer.",
    "Practice conversations are no longer used to learn how you talk. The other person there is the app playing a part.",
    "In How I Sound, choosing \"No idea, sorry.\" no longer tells the app you'd like joking replies."
  ],
  "0.13.6": [
    "Bigger writing in Settings. Text & Color → Text size now has a \"Settings panel\" choice. It enlarges the labels, the section headings, what you type in a box, and the choices in a list.",
    "Choices in a Settings list are easier to tap. When you open a list, each choice is now as tall as a button, with a line between them.",
    "Opening a section in Settings keeps its heading in view. The heading you tapped stays where it was, instead of sliding off the top of the panel.",
    "A goal button you switch on stays where it is. It moves to the front only when its place would otherwise be hidden behind More.",
    "The Always band stays on the page you chose. Tapping a button on its second page no longer jumps the panel back to the first page. Press Close to go back.",
    "Background noise no longer shows up as foreign words. When you hear through OpenAI or ElevenLabs, sounds like keyboard typing could appear in the conversation as words in other languages, or as labels like \"[Music]\". The app now tells these services to expect English and leaves sound labels out.",
    "The box in Troubleshooting → Report a problem now just asks for a few words describing what you experienced."
  ],
  "0.13.5": [
    "Your saved conversations are safer. Ending a conversation, or starting a new one, no longer wipes the record of the one you just finished. A data file the app cannot read (for example one OneDrive has not finished syncing) is no longer replaced with an older or empty copy. And choosing a data folder from About Me now brings in your people, places and Express Panel too, instead of writing over them.",
    "\"Don't save this conversation\" now keeps the whole conversation private: what the other person said, the words you typed and the card you chose are not kept anywhere, including in problem reports.",
    "The automatic weekly report no longer includes the names of the people you talk with or the places you go. It carries only counts.",
    "If you chose OpenAI, Google Cloud or ElevenLabs to hear the other person, the app now keeps using it after you reopen the app, instead of quietly going back to the device's own listening.",
    "Listening with a paid service is more reliable. A lost connection no longer leaves the microphone on and hearing nothing, and on an Android tablet or an installed iPad, switching to another app and back no longer leaves the app unable to hear.",
    "When the other person says \"What?\" and you choose a card to repeat, reword or expand what you said, it is now added to the conversation and listening comes back on.",
    "The app no longer restarts itself to update in the middle of a conversation. It waits until you are done.",
    "Your About Me answers now reach the AI under the right headings, so suggestions no longer say untrue things, such as calling the store where you work your \"school\".",
    "Restoring a backup now tells you if any part did not come across, and asks you to reconnect your data folder first when that is needed.",
    "Sentences you type in \"In my own words\" now help the app learn how you talk.",
    "Many smaller fixes, including better support for keyboards, switches and screen readers."
  ],
  "0.13.4": [
    "Fixed: in Conversation Review, one tap on the response option you used at the time opened its words for editing. It now takes two taps, like every other response option: the first chooses it, the second lets you change its words."
  ],
  "0.13.3": [
    "New: what you do in Conversation Review now changes how the app sounds. Words you type for a turn, and response options you reword, become examples of how you talk. A response option you pick as closer counts as your choice for that turn, and so does an Express Panel button you would rather have tapped: both help the app judge how long you like your replies to be. The app picks this up when you leave a review. You don't need to open About Me.",
    "New: a Jump button in Conversation Review, in place of the unavailable Play button. It takes you to the next turn where you asked for something else at the time, such as pressing New 4 or typing your own words. It is grayed out when there are no more.",
    "New: Conversation Review shows only the last week's conversations at first. Choose \"Show conversations from\" to go back further. A line under the list says how many older ones are hidden, with a button to show them all."
  ],
  "0.13.2": [
    {
      "for": "ipad",
      "note": "Fixed: after ending a conversation or turning listening off, the Listen button could keep pulsing red as if it were still listening. It now goes off right away."
    }
  ],
  "0.13.1": [
    "Fixed: in longer conversations the app sometimes said \"AI is unavailable\" even though the connection was fine, and \"Try again\" only worked some of the time. The suggestions now come back reliably.",
    "Fixed: after pressing \"Try again\" with the panel on the side, the four suggestions came back in one row instead of two-by-two. They now come back where they belong."
  ],
  "0.13.0": [
    "Changed: the double-tap setting now covers the whole conversation screen, not just the Express Panel. It has moved to Settings > General and is called \"One tap or two\". With two taps chosen, anything that speaks, changes your suggestions, or takes you to another screen needs two taps: the response options, the buttons across the middle, New 4, and every Express Panel button, including the people, places and feelings. The first tap puts a ring around the button; the second tap does it. Typing on the keyboard, stopping a sound, and everything inside Settings still take one tap.",
    "New: Conversation Review. Open Settings and choose Conversation Review to see your saved conversations in a table: when, who, where, how long, and how far you have gotten. Tap a column heading to sort by it, and tap it again to reverse the order. Pick a conversation to go back over it a turn at a time on the screen you already know. Tap a different response option to say it would have suited you better, and tap it again to change its words. You can also tap one of your Express Panel buttons, type what you wish you had said, press New 4 to say you would have wanted a different set, or mark who you were with or how you felt. Tap the other person's line twice to say the app wrote down the wrong words. Nothing is spoken and nothing changes anywhere else, and Settings takes you back out.",
    "Fixed: if you hear or speak through ElevenLabs, the running cost on the About tab was too high - about double for hearing, and a quarter too much for speaking. ElevenLabs has lowered its prices and ours were out of date. What you were actually charged was never affected; only the figure the app showed you.",
    "If you use ElevenLabs to hear the other person, the app now asks for the current version of their hearing service. ElevenLabs has retired the older one the app had been asking for. Worth trying a conversation if this is your setup, and telling us either way."
  ],
  "0.12.2": [
    "Two more OpenAI voices: Marin and Cedar. These are OpenAI's newest and the two they recommend for the best quality. Settings, Speech tab, under your speaking voice.",
    "Testing your API key now also tells you which AI the app is using, and whether a newer one has been released since. It says nothing about whether the newer one is better - that is a judgment, and moving to one is not always an improvement."
  ],
  "0.12.1": [
    "Fixed: choosing an OpenAI, Google Cloud or ElevenLabs voice did not work. The app was sending those services a Deepgram voice name, which they refused, so every sentence came out in this device's voice instead. Testing the voice in Settings worked, which made it look as though the service was fine.",
    "Fixed: those same three services were also being handed the Deepgram key.",
    "Brief noises are no longer sent to be transcribed. A cough or a door closing could come back as a sentence the other person never said, recorded as though they had.",
    "Fixed: stopping the microphone on a paid transcription service logged an error and tinted the transcript red, as though something had gone wrong when nothing had.",
    "Changing which service does the listening now takes effect right away. It used to need the app restarted, and the note saying so appeared next to a different service's key, so it was easy to switch service and go on being heard by the previous one.",
    "If the listening service stops working, the app now says so instead of listening in silence. Before, a service that refused every request left the microphone on with nothing appearing and nothing reported.",
    "When a paid speech service refuses a request, the message now tells you what the service itself said, instead of only our guess that the key is wrong. It also names the voice and the model it was refused for. Covers OpenAI, Google Cloud and ElevenLabs; Azure and Deepgram already gave specific messages.",
    "Suggestions arrive about twice as fast. The app now uses a newer version of Claude, and in side-by-side testing on the same conversation a set of four response cards took about three seconds where it used to take about six. Nothing changes in how you use the app.",
    "The same change costs about a third less per conversation. If you watch the running total on Settings → About, expect it to climb more slowly from now on.",
    "Settings, Speech tab: Azure Speech is now the recommended paid speech service. It is listed first and marked \"(Recommended)\", followed by OpenAI, Google Cloud, Deepgram and ElevenLabs. The free choice, this device, is still first and is still where the app starts, and anyone already using another service does not need to change anything.",
    "Setting up Azure is easier. Three new buttons under the Azure key - \"1. Create Microsoft Account\" (skip it if you already have one), \"2. Create a \"Pay as you Go\" Azure account\" and \"3. Create my free speech service\" - open Microsoft's own pages in order and create a free Azure speech service for you. Conversant never sees your password or credit card.",
    "The Azure Region box now sits beside the key, is a plain box with its own Paste button, and accepts the region however you copy it (for example \"(US) East US\" becomes \"eastus\"). Test works once both the key and the region are filled in.",
    "When Azure refuses a key, the message now also says the speech service may have been deleted or the Azure subscription canceled or switched off, not only that the key or region may be mistyped."
  ],
  "0.12.0": [
    "When an Express Panel band has more buttons than room, its last spot becomes a More button. Tap it to see the rest; on the last set it reads Close, which puts the panel back as it was. Tapping any other button except \"Hold on\" does the same. More follows your single-tap or double-tap setting.",
    "A new setting, \"Tapping More shows the rest\", on the Express Panel tab chooses whether the rest appear in that band only or across the whole panel.",
    "A partner, place, feeling or goal you switch on now moves to the front of its band so it is always in view, and goes back to its usual spot when you switch it off.",
    "Always phrases that don't fit no longer spill into the Flex band. Reach them with the Always band's More button instead.",
    "Sound buttons. The Always and Flex bands can now hold a button that plays a recording: your own recorded voice, someone else's voice, or a sound or music. Add one on the Express Panel tab with Add a sound, then choose an MP3 or M4A file (up to 10 MB). A tap plays it and mutes the microphone; a second tap stops it and the microphone comes back. The conversation shows what was played, and the sounds are included in your backups so they move to another device with everything else. A sound needs a data folder to be kept in."
  ],
  "0.11.2": [
    "Topics for a person or a place. In About Me, each person in People in Your Life and each place in My Places now has \"Topics I'd like to talk about\" and \"Topics to avoid\". Separate topics with commas, just like the topic questions elsewhere in About Me. While you are talking with that person, or are at that place, your suggested replies lean toward the first list and never raise the second on their own.",
    "Make a practice scenario your own, or build one for a conversation coming up. On the Practice tab in Settings, any scenario can be copied and changed: say who the other person is, add details like names and what happened, and choose how they are behaving, from warm and easy to angry with you. The details are treated as true, so your suggested replies can use them. To start a new one, describe the conversation in a sentence and the app writes it for you, or fill in a blank form. Your scenarios are saved with your other data, and can be deleted when the occasion has passed.",
    "Give each practice scenario its own voice. Set the doctor's voice once and the doctor sounds like that every time. Leave it alone and the general practice voice is used, as before.",
    "Start a practice scenario from someone in About Me. The form fills in from what you already wrote about them, and while you practice, how you talk with that person shapes your suggested replies.",
    "Ways to start when you speak first. In a practice where you open the conversation, Start conversation now offers opening lines written for that conversation, ahead of your usual ones."
  ],
  "0.11.1": [
    "Saved conversations now record every set of suggestions the app offered you, not only the ones you picked from - and how each set ended, whether you chose a card, asked for different options, typed your own words, or the other person carried on talking. Until now a set you turned away from was thrown away, so the sets that were no use to you left no trace.",
    "Saved conversations also record which goals you had switched on for each turn, alongside who you were talking to, how you felt and where you were.",
    "A saved conversation now begins with what you had already selected - the person, the place, how you felt, your goals - recorded as of the moment you pressed Listen or Start conversation, and every later change to any of them is recorded when you make it.",
    "The floor-holding phrases the app says while you are choosing (\"I'm thinking about that.\") are now in the record too. They are spoken aloud in your voice and the other person hears them, so a saved conversation was missing part of what was actually said.",
    "Fixed: choosing a wind-down statement or a goodbye recorded the wrong thing - it saved the suggestions from an earlier point in the conversation, and filed the goodbye under the wrong kind of response.",
    "A saved conversation also records when the microphone went on and off, when the app asked for a set of suggestions and why it asked, and what you typed in \"In my own words\" - including a Reframe, and including text you typed and then canceled.",
    "Which command button you pressed is now recorded by name, rather than only that one of them was pressed.",
    "None of this is recorded for a conversation you asked the app not to save.",
    "Your goals, and everything else about a person or a place, now save as you change them. Adding a goal saves it right away, and so does moving one, removing one, or typing a short label for it. The \"Save\" button at the foot of those forms is now \"Done\" and simply takes you back to the list.",
    "Fixed: a goal you added to a person or a place looked saved and was not. It appeared in the list with a number beside it, but nothing was written until you found the \"Save\" button below the next section and pressed it - and there was nothing on screen to tell you that.",
    "The \"Goals For Any Conversation\" screen no longer has a \"Save\" button either. It tells you it saved instead."
  ],
  "0.11.0": [
    "A goal can now come from a place, or from anywhere at all. Goal buttons used to appear only for someone you had added in About Me, which left out most of the conversations you have at a counter. Now they come from three lists, and the panel shows them in this order: what you want from the person you picked, what you come to the place you picked to do, and then your general goals — the ones you can switch on with anyone, anywhere. A goal that is in two of those lists shows once. A place's goals are set in About Me → My Places under \"What I come here to do\"; the general ones in the new About Me → Goals For Any Conversation.",
    "Goals now expire with whatever they belonged to. Change who you are talking with and that person's goals switch off; say you are somewhere else and that place's goals switch off. A general goal stays on until the conversation ends, because it was never about who you were with or where you were.",
    "Fixed: how to say a place's name was being forgotten every time the app started. If you had written a respelling for a place — so the voice says it properly — it worked for the rest of that session and was blank the next time you opened the app. A person's name was never affected.",
    "Your goals for a person are now buttons on the Express Panel. Pick who you are talking with, and the goals you recorded for them in About Me appear at the front of the Flex band, in the order you put them in. Tapping one says nothing out loud — it asks the AI for a fresh set of suggestions with that goal in mind, and the button stays lit for as long as it is in force. You can have more than one on at once, and turning one off does not ask again. Goal buttons carry a small arrow so they are tellable from the phrases beside them, using whatever \"Telling buttons apart\" setting you already chose for the Context band. If you typed a goal in your own words, its row in About Me now has a Button label box for the short version to show on the button — the twelve ready-made goals already have one. Goals only appear if your Flex band has room for them: if it has none, the Express Panel tab says how many are waiting, and you make room by giving the Flex band a row or two.",
    "You can now record more than one thing you want from a relationship, in your own order of importance, and they have their own section. In About Me, open a person and the first section is \"What I want from this relationship\": pick from the list, or type your own, and each one appears numbered with buttons to move it up or down or take it off. The order matters — the app tells the AI your goals most important first, and that the earlier ones win where two of them pull in different directions. Before this you could record only one, and it was a single dropdown buried in \"How I talk with them\" alongside everything else. Anything you had already set is carried over as the first goal in the list, and none of these are ever mentioned out loud — they only steer which wording the app suggests."
  ],
  "0.10.18": [
    "Telling the app who you are with, where you are, or how you feel now takes effect right away. Before, tapping one of those buttons part-way through a conversation only changed the suggestions you got the next time the other person paused, so the four suggestions in front of you were still the ones written before you said anything. Now, if there are suggestions on screen, they are replaced with ones that take the new information into account. Turning one of those buttons off does not do this, since that is not a request for new suggestions. Nothing changes before a conversation starts, and nothing changes while you are being offered ways to start or finish a conversation.",
    "\"Tapping to speak\" has moved from the Conversation tab to the \"Express Panel and Keyboard\" tab. Both of its settings — whether one tap or two is needed to speak a phrase, and how long you have between the two taps — only ever applied to the Express Panel, so they now sit on the tab where you set that panel up, just below the buttons themselves. Nothing about how they work has changed, and your current choice is unaffected.",
    "There are ten more phrases to choose from in each of the two placeholder lists, so what the app says while you are choosing repeats itself less often. They are added to the end of your lists; anything you had written or deleted is left exactly as it was. New: \"I'm working on that\", \"I'm getting my thoughts together\", \"I'm figuring out what to say\", \"I'm choosing my words\", \"I'm thinking it over\", \"I'm putting a reply together\", \"I need a moment to think\", \"I'm considering that\", \"I'm coming up with something\" and \"I'm working out my answer\" for what it says first; \"Still working on it\", \"I'm still on it\", \"Still choosing my words\", \"Still putting it together\", \"Still figuring out what to say\", \"Still thinking about how to say it\", \"I'm not quite done thinking\", \"I'm getting closer\", \"I'm nearly there\" and \"I'm taking a little longer with this one\" for while you are still choosing. As always, you can edit or remove any of them on the Placeholders tab."
  ],
  "0.10.17": [
    "When you check \"Let me drag the borders to resize\", three colored circles now appear on the borders you can move — one on each, in the middle of its length. Drag a circle and the border follows it. They are big enough to grab with a finger, so you no longer have to land on the thin line itself, and pressing one can no longer set off the button underneath. The circles are now the only marking while the box is checked — the colored lines along the borders have gone, since a circle says the same thing and is also the thing you take hold of. The circles disappear as soon as you uncheck the box or start a conversation, and they are hidden while the Settings panel is open, since it covers the screen they would be adjusting."
  ],
  "0.10.16": [
    "The backup section is now called \"Settings backup\", with \"Backup settings\" and \"Import settings…\".",
    "Backing up now asks first, and shows its progress. On a tablet, collecting hundreds of saved conversations takes long enough that a silent wait looks like a crash — the same problem the import side already had. You get a chance to say \"not now\", a count while it works, and a card at the end telling you where the file went.",
    "On a computer, \"Import settings…\" opens the file dialog in your backups folder, where the app puts them, instead of wherever the browser last happened to be."
  ],
  "0.10.15": [
    "Back to one backup. \"Export everything\" saves your answers, people, places, buttons, phrases, conversations, settings and saved profiles into a single file, and one \"Import from a file…\" brings it all back. The separate settings export is gone: it turned out almost nothing genuinely needs holding back, so asking you to manage two files was asking you to solve a problem that was not there.",
    "What little does need holding back is now decided when you import, not when you export — because only then does the app know what kind of device it is arriving on. Bring a backup to a different kind of device and four settings stay as they are here: on-screen or physical keyboard, how the app hears the other person, use the whole screen, and the screen edge margin. Bring it to the same kind of device and everything comes across. Either way the app tells you which, if any, stayed behind.",
    "Your answers, people, places, buttons, phrases and conversations always come across in full, whatever device the backup came from. Nothing you wrote is ever held back.",
    "A backup is named \"conversant-backup-…\" again, and every file the app has ever written still restores — including ones you have renamed yourself."
  ],
  "0.10.14": [
    "Importing a backup now holds the screen while it works, and counts its way through so you can see it is still going. On a tablet a large restore takes a while, and the small \"Importing…\" line under the button was easy to miss — it looked as though the app had frozen. Nothing else can be tapped until it finishes, which also fixes the real damage: pressing the restore button again part-way through could leave the backup not imported at all.",
    "When it finishes, the app asks you to restart it rather than restarting on its own, so you know the import worked and you choose when it happens. If a settings file brought in a profile renamed to avoid replacing one of yours, that is said here too."
  ],
  "0.10.13": [
    "Your data and your settings now back up as two separate files. \"Export my data\" saves your answers, people, places, buttons and conversations, and no longer includes your settings. Settings have their own \"Export my settings\" button beside it. The reason is moving to a second device: your answers belong on any device you use, but the layout, button sizes and chosen voice suit the device they were set up on, and carrying them onto a differently shaped screen makes it worse rather than better. Move whichever you want, separately.",
    "The settings file takes your saved profiles with it — all of them, plus a note of which one you are using — so importing it on another device puts your profiles back and picks up on the one you were on. Before this they were in neither backup, which on an iPad meant they had no way off the device at all.",
    "When you export your settings, if you have changed something since you last saved the profile you are using, the app offers to save those changes into it first. Say yes and your backup and your profile agree; say no and your changes are still in the backup while the profile stays as it was.",
    "Importing settings never replaces a profile you already have. If the file contains a profile with the same name as one of yours, it comes in as “Ken iPad (2)”, and the app tells you it did that. Both are kept, so nothing you built is lost, and if the renamed one was the profile in use it is the one selected afterwards.",
    "Neither file ever contains a key — not the Anthropic key and not any of the paid speech service keys. That was already true of a data backup and is now true of the settings file as well, which matters because a settings file is the one you are likely to email to yourself.",
    "Importing data no longer changes any of your settings, and importing settings no longer touches your data. Each says plainly what it is about to replace before it does it. If you restore a backup made before this release, it still has settings inside it and they are deliberately ignored — the app tells you so rather than quietly skipping them.",
    "The section is now called \"Data and settings backup\"; it was \"Backup & transfer\".",
    "Both kinds of backup are saved to the same place: your data folder, where you can see them, alongside each other. Only where the app cannot make a data folder — an iPad, or before you have chosen one — does a backup leave through the save sheet instead. Each has its own list of what is already saved, so you can put either one back without hunting for a file.",
    "A data backup is now named \"conversant-data-…\" rather than \"conversant-backup-…\", since the settings file is a backup too and the old name did not tell them apart. Backups you already have keep their old name, still appear in the list, and still restore normally.",
    "On the Placeholders tab, the up and down arrows beside each phrase are gone. The app picks one at random, so moving a phrase up never made it likelier to be said — the buttons invited effort that changed nothing."
  ],
  "0.10.12": [
    "Settings looks like one app again. Buttons of the same kind now look the same wherever they are, boxes of the same kind use the same typeface and height, and a button looks like a button — several used to be plain white squares because nothing had styled them, which is why the profile and backup buttons stood out. About Me and the editors had also grown black, pale blue and green buttons alongside the ordinary ones, which made those screens look like they belonged somewhere else; color there now means one of two things, red for something that deletes and a highlight for a setting that is switched on. The text boxes on the Express Panel and Keyboard tab are the same height as the ones on the Speech tab, and the Anthropic key row on the General tab matches the five paid-service rows exactly.",
    "The practice partner's voice now always comes from the same service as your own speaking voice. Choosing a service sets the partner to \"Auto\" — a voice from that service that isn't the one you speak with — and you can change it from there. Before this, picking an ElevenLabs voice for yourself left the practice partner showing one of your device's own voices, which looked like a setting that hadn't caught up.",
    "Every button that tries something out is now called \"Test\", whether it is checking a key or playing a voice. It used to be \"Test\", \"Test this voice\" or \"Test partner voice\" depending on where you were.",
    "Testing a key now also fetches the voices your account can actually use, and says how many it found. If your key works but the list can't be loaded, it says that too, rather than leaving you with the standard voices and no explanation.",
    "The Backspace, Shift and Enter keys on the on-screen keyboard now tell a screen reader their names instead of reading out their symbols.",
    "Fixed: with OpenAI, Google Cloud or ElevenLabs as your voice, the practice partner and the spoken help in Settings were falling back to a device voice instead of speaking through the service you chose.",
    "Fixed: on a touch screen, the buttons on the start-up cards and on the red \"are you sure?\" card stayed looking pressed after you tapped them."
  ],
  "0.10.11": [
    "The \"Test\" button beside each key on the Speech tab now does the same thing for every service: it quietly checks that the service accepts your key, without speaking and without costing anything. For OpenAI, Google Cloud and ElevenLabs it used to say a phrase out loud and charge you for it. To hear a voice, use the \"Test this voice\" button under the voice list — that is what it is for.",
    "Fixed: a saved key is shown shortened, like \"sk-ant-…4f2a\", and that shortened form was only being drawn in the even-width type it needs for four of the six boxes. All of them match now.",
    "Fixed: if you speak or listen through OpenAI, Google Cloud or ElevenLabs, the spending estimate on the About tab was charging you Deepgram's rates and putting Deepgram's name beside the figure. It now names the company you actually hold the account with and uses that company's own prices."
  ],
  "0.10.10": [
    "The Speech settings now keep all your paid-service keys in one place, under \"Keys for paid services\", instead of giving each service a section of its own. Deepgram and Azure sit together there, each still with its own name, key box and Test button — and Azure still has its region field beside its key. Nothing about how they work has changed; there is simply one heading to open instead of two, which matters more as further services are added.",
    "Three more paid speech services: OpenAI, Google Cloud and ElevenLabs. Each can speak as you, and each can also hear the other person, so there are now six ways to set up speech and you can mix them — hear through one service and speak through another. Their keys go in the same \"Keys for paid services\" section as the others, and each has a Test button that says a few words so you can hear the voice before committing to it. OpenAI offers eleven voices; Google's and ElevenLabs' lists are fetched from your own account once your key is in.",
    "Choosing one of the three new services for hearing works a little differently from Deepgram: they transcribe a phrase at a time rather than word by word, so what the other person said appears when they pause rather than as they speak. The Speech settings say so beside the choice."
  ],
  "0.10.9": [
    "The app now eases off on the phrases it says to hold your place. It speaks up promptly at the start of a conversation, when the other person has not yet worked out that a pause means you are choosing, and then waits a little longer each exchange once they have. It never stops covering a genuinely long silence, and Hold on still says one whenever you want it. Set how quickly it eases off, or turn the easing off entirely, under Settings → Placeholders → Wait longer each exchange."
  ],
  "0.10.7": [
    "When someone asks you for something the app has not been told — your date of birth, your allergies, an address — it no longer makes one up. It used to: asked \"are you allergic to anything?\" with nothing on file, the top suggestion was \"No allergies.\" Now the first suggestion is a plain \"I don't know\", which is the honest answer and the one a nurse or a doctor can actually act on. If the fact IS in your About Me, it still answers right away.",
    "There is a new kind of suggestion for those moments: \"Give me a second and I'll type it.\" It buys you a moment out loud, and — unlike every other suggestion — it does not close off what the other person asked. Their question stays open, so when you have typed your answer it goes back against the right question. It never appears in the first position, because the first suggestion is always one that settles the matter and lets the other person get on.",
    "About Me has a new topic, Health & Safety — allergies, medications, conditions, foods you can't have, date of birth, and who to contact in an emergency. These are the things a doctor, a pharmacist or a paramedic asks for, and until now there was nowhere to put them, so the app could only ever say it didn't know. Like your contact details, they are private: the app knows them, never brings them up on its own, and offers one only when somebody asks or you ask for it yourself.",
    "And when something comes up that About Me has no question for at all, it now becomes a question. Nobody can write a list of every fact a life needs — an insurance number, a ward, your dog's name, whether you can manage stairs — so instead the conversations add them. If the AI needed something and had no way to ask you for it, that turns into a row in \"Questions worth answering\", and your answer is kept under \"Other things about me\" where you can change or remove it. Those answers are always private. This works in practice conversations too, so rehearsing an appointment can tell you what the app doesn't know about you while there is still time to fill it in.",
    "\"Questions worth answering\" in About Me now actually fills up. It is meant to show the things the AI needed during real conversations and did not have, so that answering them has the biggest payoff — but the AI was never told which questions About Me can ask, so it made up names for them, and anything that did not happen to match was quietly dropped and never shown. It is now given the real list. The same question can also no longer be logged twice under two different names, and any of those dead entries already in your file are cleared the next time About Me opens.",
    "And where the detail genuinely does not matter, you can hand it back: \"Just put whatever name is easiest.\" A name on a coffee cup is not worth a minute of typing. That option is deliberately never offered where something depends on the answer being right — at a pharmacy counter, a bank, or a doctor's office.",
    "The typing keyboard along the bottom of the screen now starts out as a normal QWERTY keyboard. Most people who use this app typed on QWERTY for years before they needed it, and hunting for letters in alphabetical order slows them down. Every alphabetical layout is still there under Settings, Buttons & Keyboard, if you prefer one. This changes the shape of the grid, so the Express Panel above the keyboard is laid out differently too — the same buttons, in three rows of twelve rather than four rows of nine.",
    "When the other person did not catch what you said, there is now a fourth card: \"Sorry, let me try that again.\" It says that out loud to buy you a moment, then reopens your typing with what you said already in the box, so you can fix a word rather than start over. It is the one choice that helps whatever went wrong — saying it again cannot help if a word came out wrong in the first place.",
    "If the app had to guess what you meant, the two reworded cards now say so. When what you typed had a slip in it, the app works out what you probably meant — type \"put me down for the erly one\" and it offers \"sign me up for the early one\", which is a reasonable guess and is still a guess. Those cards are labeled \"My best guess\", so you can tell them apart from your own words before you say them. Where what you typed was clear enough, they are not labeled and nothing changes.",
    "You can change the wording of that \"let me try that again\" card under Settings, Commands, the way you already can for asking someone to repeat themselves."
  ],
  "0.10.6": [
    "The practice partner can no longer end up sounding exactly like you. If you set the partner to a particular voice and later choose that same voice for yourself, the partner quietly goes back to \"Auto\", which always picks a voice that isn't yours. If instead you deliberately choose your own voice for the partner, it is kept — it is your choice — and a line underneath tells you the two will sound the same."
  ],
  "0.10.5": [
    "The list of paid voices now comes from your own account instead of a short built-in list. Once your Azure key is in, you can choose from every English voice your account offers — hundreds rather than sixteen — with the American ones at the top. Deepgram's list is unchanged at sixteen: its catalog cannot be read from inside a web page, so there is nothing to fetch.",
    "Both paid voice lists now stay empty until you have entered that service's key, because there is nothing to show you until then. The list appears as soon as the key is in, without reloading.",
    "If you are using a voice your account does not list — after changing your key or your region, say — the app carries on speaking with it and marks it in the list, rather than quietly moving you to a different voice."
  ],
  "0.10.4": [
    "New: Azure Speech is now offered alongside Deepgram, for both hearing the other person and speaking as you. You choose them separately, so you can hear through one service and speak through the other. Both are on Settings, on the \"Speech\" tab, and both still need only your own account — nothing goes through us.",
    "Which one is cheaper depends on how you use the app, and neither wins both halves. Azure speaks for about half what Deepgram charges and hears for about twice; Azure also gives a monthly free allowance that renews, where Deepgram gives a one-time credit. If you mostly want a better voice, Azure is likely to be cheaper, and may well be free.",
    "Azure asks for two things rather than one: your key, and the region your account is in. The region matters as much as the key — a perfectly good key with the wrong region beside it is refused just as a wrong key would be — so the Test buttons tell you which region they tried.",
    "The cost estimate on Settings → About now uses the rates of whichever services you have actually chosen, and names each company separately, so the figures can be checked against the bills you get.",
    "Your Azure key is kept on this device only. Like your other keys, it is never written into a settings profile or a backup, and never included in a problem report. The region is not a secret and does travel, so a restored setup only asks you for the key again.",
    "Worth knowing if you choose Azure for hearing: it works a phrase at a time rather than word by word, so the transcript of what the other person said fills in when they pause rather than as they speak, and lands about a second later than Deepgram's. Everything else behaves the same, including your silence period and \"Ask them to repeat\"."
  ],
  "0.10.3": [
    "New: you can now resize the areas of the conversation screen by dragging the borders between them, instead of using a slider. Turn it on in Settings, on the \"Screen Layout\" tab (which used to be called \"Button Sizes\"), under \"Resizing the screen areas\", and the borders between the transcript, the controls, the responses and the keyboard become draggable. Dragging a border resizes the area directly below it and leaves everything further down where it is; the transcript at the top gives or takes the space.",
    "The borders are locked until you turn that on, so a stray touch cannot move them, and they cannot be dragged while you are talking to someone. They CAN be dragged in Practice, which is the best place to judge a layout: there is real text on the cards and in the transcript, and nobody is waiting. Talking to someone turns the switch back off by itself, so it is never left on by accident; Practice does not, so you can keep adjusting while you rehearse. There is a \"Put the layout back\" button beside the switch if you want to start again, and your layout is saved with your settings profile like everything else.",
    "Your existing settings carry over, including from a settings profile or a backup saved before this version: a button size you had set becomes the same layout you had, and a minimum spacing becomes your spacing. Nothing needs doing.",
    "The \"Button size\" slider has gone. Dragging the keyboard's border does what it used to do, and does it where you can see the result; the half of it that only widened the gaps is what \"Button spacing\" already does.",
    "The Settings screen no longer has a separate \"Minimum spacing\" control. It did the same job as \"Button spacing\" — the app always used whichever of the two was larger — so there is now one control for the space between buttons, and it sets the space around the outside of the screen as well. If your minimum was set higher than your spacing, your spacing has been moved up to match, so nothing looks any different.",
    "Buttons in Settings no longer take their size from the Express Panel. They were being sized from a different screen, which meant resizing your keyboard quietly changed them; they now use the app's standard button size. On a side keyboard they are slightly smaller than before, and still comfortably larger than they used to be.",
    "Fixed: the buttons on the Express Panel and the keys on the on-screen keyboard now sit in exactly the same places. On most keyboard layouts the row holding the space bar did not quite line up between the two, so a keyguard cut for one was slightly out over the other.",
    "Fixed: text too long for the space it is in is now shortened with a \"...\" on the end, on the Express Panel, on the response cards and on the command buttons when they are set to show words. Before, it was cut off mid-word with nothing to show that anything was missing, and a long phrase could stretch its own row taller than the rest of the Express Panel.",
    "Fixed: the warning boxes that ask you to confirm something ran the full height of the screen. They are now the size of what they say.",
    "Fixed: with the command buttons set to show words, the word on the Listen button was larger than the words on the others, and could run over the edge of the button on a narrow keyboard dock."
  ],
  "0.10.2": [
    "The paid Deepgram voice now starts speaking as soon as the first sound is ready, instead of waiting for the whole sentence to arrive. Measured on a Windows laptop, a Surface Pro, a Chromebook, an Android tablet and an iPad, that is about two seconds off the wait before every single thing you say."
  ],
  "0.10.1": [
    "Fixed: your Tester name could go missing on its own. Loading a saved settings file emptied it if that file had been saved before you typed the name in, and restoring a backup made on another device replaced it with that device's name. It now stays as you set it, whatever you load or restore. If you filled that box in once and later found it blank or showing somebody else, this was why."
  ],
  "0.10.0": [
    "Conversant now tells Deepgram not to use your conversations to train their systems. It asks this on every request, for what the other person says and for what you say. Nothing looks or works differently; it is about where the words end up.",
    "New: seven color schemes. Settings, on the tab now called \"Text & Color\", has \"Color scheme\": Default, Bold outlines, High contrast light, Dark, High contrast dark, Yellow on black, and Color-blind safe. Each changes the whole app at once, Settings and About Me included, and takes effect right away so you can try them with the panel still open.",
    "Bold outlines is the smallest change and probably the one to try first: the familiar colors, with every edge drawn heavily so a card reads as a block.",
    "Dark and High contrast dark suit a dim room, or anyone bothered by bright screens. Yellow on black is the highest contrast the screen can produce.",
    "Color-blind safe changes the four kinds of reply so they stay apart for red-green color blindness, and gives each one a different edge — solid, double, dashed, dotted — so they can be told apart without relying on color at all.",
    "The app stays on Default unless you change it, and remembers your choice.",
    "Nothing moves when you switch. Every button and card is in the same place at the same size in all seven, so one keyguard fits any of them.",
    "The \"Text Size\" tab is now \"Text & Color\", since it holds both.",
    "The amber used for the \"declining\" reply is a shade darker, so the small label on that card is easier to read.",
    "Everything on screen now has a clearly visible outline. The words were always easy to read, but the lines that separate one thing from another — the edge of a response card, the box around the conversation, the outline of a button — were so faint that the screen could look like one gray field with words floating in it. That is hardest on anyone whose eyes struggle with faint differences, which becomes more common with age and is common alongside cerebral palsy. Every one of those lines is now dark enough to make out.",
    "The empty response spaces that wait at the start of a conversation are visible again. They were faded so far that the four places a suggestion will appear were hard to find before anything had been said.",
    "The transcript's scroll bar, the warning line that appears when something has gone wrong, and the amber notices are all easier to see for the same reason.",
    "Nothing moved. Every button and card is in exactly the same place, at exactly the same size, so an existing keyguard still fits."
  ],
  "0.9.5": [
    "Fixed: the first word of a statement could be missing when the app spoke it in a Deepgram voice. It happened after a quiet stretch — most noticeably when you had spent a while typing in \"In my own words\" — because the sound was starting before the audio had finished waking up. Whole sentences are spoken now.",
    "The “How to say it” boxes no longer try to complete what you are typing. A respelling is meant to be spelled oddly, so guessing the real word there fought you on every letter — and accepting a guess put back the very spelling the voice was getting wrong. Word completion is unchanged everywhere else.",
    "When you send a problem report, the line telling you to read it through first has gone. It sat behind the pop-up while it applied and was still on screen afterwards, asking you to do something you had already done. The report itself is still shown in full for you to read before anything leaves your device."
  ],
  "0.9.3": [
    "The Express Panel now starts with a set of everyday phrases chosen by speech and language therapists, and with six feelings in the Context band. Your panel is updated to the new phrases the first time you open this version. Anything you had already written yourself is kept, and from here on the panel is yours — it will not be replaced again.",
    "The Express Panel is now measured in whole rows to begin with, with one row set aside for context buttons and none for situational phrases. You can change any of that in Settings → Express Panel."
  ],
  "0.9.2": [
    "Your manual may be out of date, and it is worth taking a fresh copy. The Android manual told Android readers their device was not supported and listed a computer’s hardware; a picture that had gone missing was put back in all three manuals; and the instructions for reporting a problem now match the single “Send” button."
  ],
  "0.9.0": [
    "Android phones and tablets are now supported.",
    {
      "for": "android",
      "note": "Welcome. The app now recognizes the device it is running on, so a problem report says \"Android\" instead of \"desktop\"."
    },
    {
      "for": "android",
      "note": "Hearing the other person needs the paid transcription service. The built-in listening still works if you want to try the app first, but it drops words and the device plays a tone of its own each time it restarts. Once a Deepgram key is saved, it is used for listening automatically."
    },
    {
      "for": "android",
      "note": "Your browser will ask permission to open your data folder every time you start the app. That is the device asking, not the app losing your folder."
    }
  ],
  "0.8.15": [
    "Less of the first word is lost when the other person starts speaking, on the paid transcription service. The app holds back a moment of sound and sends it once it is sure someone is talking; it now keeps three times as much, so a sentence that starts quietly is not clipped.",
    "Listening now survives you switching to another app and coming back. On some devices the microphone was shut off the moment the app went into the background and did not come back on, so you had to notice and press Listen again in the middle of a conversation. The app now pauses listening deliberately when it is put aside and picks it up again when you return."
  ],
  "0.8.13": [
    "The conversation area no longer turns pink when opening your data folder takes a while. The tint means \"something went wrong\", and a slow folder is not something going wrong - it finishes a moment later. The app now says nothing unless the folder genuinely never opens."
  ],
  "0.8.9": [
    "The app no longer forgets your data folder. If your browser turned down its request to open the folder, the app treated that as the folder being gone and erased it - so the folder was still sitting there and you had to go and find it again. It is now remembered, and getting back into it is part of pressing \"Start\". Some devices ask your permission every time the app opens; that is the device asking, not the app losing your folder.",
    "Connecting a data folder from Settings now shows your saved settings profiles and backups right away. They were there all along, but the two lists didn't redraw until you closed Settings and opened it again, which made it look as though your profiles had been lost.",
    "The app asks your browser to promise not to erase its stored settings, every time it starts, instead of only when you found a button in Settings. The browser answers silently, so there is nothing to do and nothing to see."
  ],
  "0.8.8": [
    "The box that shows a report before you send it is now as wide as the settings panel beside it, and follows the app as you resize the window."
  ],
  "0.8.7": [
    "\"Tester name\" has moved out of the \"Weekly reports\" section into its own section near the top of Settings > Troubleshooting. It was never only about weekly reports - the same name goes on a problem report you send yourself.",
    "Reporting a problem is now one button: Send. \"Save to a file\" and \"Copy\" have gone - they carried exactly the same report, and both left you to find a file or somewhere to paste it before we ever saw it.",
    "The app can now tell whether a report actually arrived, so it says so. If it cannot get through, it keeps the report and sends it by itself the next time you open the app - you are never asked to check whether something worked.",
    "The \"If something is wrong\" link on the opening screen now sends the report too, showing you exactly what it contains first.",
    "Before a report is sent you now read it in the confirmation box itself, and that box stays inside the settings area so it never sits under a keyguard. The description of what is in a report was wrong in places and has been corrected - it also contains how you have been using the app, including the names of people you have talked to.",
    "Usage reports now wait until you have actually started using the app, rather than going a few seconds after it opens. They also now count the conversations saved in your data folder, which they were often missing before.",
    "Your data folder now gets its \"settings\", \"conversations\" and \"backups\" folders as soon as you connect it, instead of each one appearing the first time it is needed. So when you copy a saved settings profile or a backup over from another device, there is already somewhere to put it and you can just press Load."
  ],
  "0.8.6": [
    "The command bar buttons can now show a short word instead of a picture. Settings &rarr; Commands &rarr; \"What the command buttons show\" switches between the two, and the buttons stay exactly the same size and in exactly the same places either way, so a keyguard still fits.",
    "The Settings tab that used to be called \"Controls\" is now called \"Commands\". It has everything the command bar buttons say, so its new name says where to look."
  ],
  "0.8.5": [
    "Settings → About now estimates what you have spent with each company separately. You hold an account with Anthropic for the AI, and — if you pay for the better hearing and the better voice — one with Deepgram. Those are the two bills you actually get, so those are now the two figures shown under the total, by name. The Deepgram figure is broken open underneath into hearing and speaking, because they are two very different rates and which one is carrying the cost is the thing worth knowing. If you are not paying Deepgram, nothing changes: the total is the Anthropic figure and there is no list."
  ],
  "0.8.4": [
    "The Command Bar buttons now work while \"In my own words\" is open. Before, pressing one left the typing box sitting over your response options, so the button seemed to do nothing. Now the box closes, your response options come back, and the button does its job. Nothing you had typed is spoken — the box is put away exactly as if you had pressed Cancel. Two buttons are deliberately left out, because they are useful in the middle of typing and neither disturbs your words: \"Hold on\", which says something to hold your place while you finish, and \"Don't save this conversation\". Those two leave the box open with your typing untouched.",
    "\"Hold on\" is no longer written into the conversation. It says one of your holding phrases, drawn at random from the same list the app uses when it fills a pause by itself — and those have never been recorded. Now neither is this one, so a phrase means the same thing in the record whether you asked for it or the app said it. The phrase still appears on screen while it plays, so you can always see what your voice just said. \"Repeat what I said\" and \"Ask them to repeat\" are unchanged and still recorded.",
    "\"Ask them to repeat\" and \"one more thing\" are lists now, not one fixed sentence. Both start with five phrases, and you can reword them, add your own, or put them in the order you like under Settings → Controls. Asking someone to repeat themselves picks a different one each time, so a person who has to be asked twice in one conversation does not hear the identical sentence twice. The \"one more thing\" card shows one phrase at a time and stays exactly where it is; pressing the button for different suggestions moves it on to the next wording.",
    "The placeholder wait can now be as short as one second. Settings → Placeholders → Initial delay used to start at two.",
    "Settings → About now shows what the paid hearing and the paid voice each cost. They were always part of the total; now the amount for each is shown beside how much you have used, so you can see what you are paying for rather than only what you have spent. The heading no longer says \"API\", since the figure was never only the AI."
  ],
  "0.8.3": [
    "The app no longer rewrites what it heard the other person say, and asks the AI one less time per exchange. It used to send their words back to be written out neatly. That happened after you had already picked your reply, so it could never improve the suggestions you were choosing from — and it could quietly reword something that had been right. Their words are now recorded exactly as heard. Roughly a third fewer requests, and one less thing that can fail.",
    "Instead, the app now notes words it thinks may have been misheard. This costs nothing extra — it comes back with the suggestions that were already being requested. Settings → Troubleshooting reports how often it happens, broken down by who you were with, where you were, and what was listening. Over time that shows which rooms and which people the microphone struggles with. Nothing is shown during a conversation and nothing changes about the suggestions you are offered. Treat the figure as a lowest estimate: a mishearing that still reads like a normal sentence — \"can\" where someone said \"can't\" — looks like nothing, so it is not counted. It is most useful for comparing one setting against another.",
    "Fixed: the on-screen keyboard did not appear when you added a phrase to the Express Panel. Pressing Add a phrase put the cursor in the new box, but the panel stayed in front of you instead of the keyboard, so there was no way to type until you tapped outside the box and back in again. It now comes up right away, in every band. Only affects people using the app's own on-screen keyboard."
  ],
  "0.8.2": [
    "\"Wind down\" is now called \"Wrap up\", and you can change your mind. Pressing it shows the wind-down statements as before, but the button now stays lit while they are showing, and pressing it a second time puts back whatever was on screen. Nothing is spoken either way. Before, a tap you did not mean left you with no way back that did not either say something or end the conversation. To page through a different set of wind-downs, use the New 4 button, which already pages the openers and goodbyes.",
    "\"Start conversation\" no longer ends the conversation you are in the moment you press it. The openers appear and the button stays lit; press it again and you are back where you were, with the conversation untouched. The conversation you were having ends only when you actually choose an opener — which is the moment the new one begins. This means an accidental press costs you nothing, and you can look at the openers while deciding whether you really want to start again.",
    "\"Hold on\" now says one of your own placeholder phrases. It used to say one fixed sentence of its own, edited in a different place from the phrases the app says by itself — two lists saying the same kind of thing. Now it draws on the same list and follows the same rule, so it will not repeat the phrase the app has just used. Because of that, the \"Hold on\" phrase has gone from Settings → Controls: the words to edit are the placeholder ones, on the Placeholders tab.",
    "The marks that tell partner, place and feeling buttons apart are easier to see. The feeling mark was a diamond, which at that size is a rotated square and looked much like the circle used for a partner. It is now a square: round, pointed and flat-sided are as different as three small shapes get.",
    "Setting up the Express Panel reads the way the panel looks. The tab is now called Express Panel and Keyboard, and its sections are in the same order as the bands on screen — Always, then Context, then Flex. In the Flex section, the situations you have already set up are a drop-down list rather than a row of buttons, so a long list no longer pushes the phrases off the bottom of the tab, and the ✕ beside it deletes the situation shown.",
    "\"Report a problem\" has a Clear button. It empties the box you describe the problem in, and asks first, so a stray tap cannot lose what you have written.",
    "Fixed: the buttons showing the choices your partner offered now appear where the panel says they will. The Context band reserves its last few places for them and says so in faint lettering. If you had given the Flex band any size, the choices were landing on Flex phrases instead, while those reserved places sat unused.",
    "Fixed: the app copes better with a connection that is working badly rather than not at all. If the website is reachable but slow or in trouble, the app now falls back to the copy saved on your device instead of waiting indefinitely or showing an error page where the app should be. A completely absent connection already worked and is unchanged.",
    "The feeling box is a plain text box now, and looks like one. It used to show a pull-down arrow at the end without being a pull-down, which is confusing. Type whatever word best describes how you are — dog tired, stretched thin, wrung out — rather than picking from a list of moods somebody else chose. The AI understands ordinary turns of phrase, so your own words work better than the nearest item on a list would.",
    "The speaker beside a \"how to say it\" box now works before you have typed anything. In About Me, tapping it plays whatever is in the box — and if the box is empty it says the name itself, so you can hear the voice get it wrong and decide whether writing a respelling is worth it. The name row plays the name, the \"what you call them\" row plays what you call them, and the same goes for a place.",
    "The Express Panel no longer asks a second time what you call someone. Setting up a partner button under Settings → Express Panel used to have its own \"what you call them\" box, which could end up saying something different from About Me. It is gone: you pick the person, and the button shows whatever About Me says you call them. Change it there and the button follows, with nothing to re-enter."
  ],
  "0.8.1": [
    "The app no longer goes silent while you are typing in \"In my own words\". It used to stay quiet for as long as the box was open, however long you took — so the longest pauses in a conversation were the ones nobody heard anything during. Choosing your own words is the same kind of moment as reading the suggestions, so it now holds your place the same way: the same phrases, the same delays, and the same limit on how many it may say. It still never speaks over you.",
    "You can now change the phrases the app says while you are choosing. There is a new Placeholders tab in Settings holding both the wording and the timings that used to sit under Conversation. Edit, add or remove any of them, and tap the speaker beside a phrase to hear how it sounds in your voice before you keep it. Two things worth knowing: the app does not know whether the other person asked a question or just said hello, so each phrase has to fit either; and a phrase is picked at random, so the order of a list does not decide what gets said. There is a Reset to default if you want the original wording back, and your phrases travel with your backups.",
    "The two sizes of writing on a response card are now set separately. Under Settings → Text Size, \"the full response\" and \"the short version\" have a size each, so you can make the short label big enough to read at a glance while keeping the full wording modest, or the other way round. Each size follows its own form of words, whichever of them the card is showing larger."
  ],
  "0.8.0": [
    "The Express Panel is now in three bands. The top band holds the words that never move — yes, no, please, help — so they are always in the same place. Below it sit the buttons that never say anything out loud: who you are talking to, where you are, how you feel, and the choices the other person has just offered. The rest of the panel fills with phrases that suit the partner and place you have selected.",
    "Your panel has been replaced with a new starting set. This is a one-time change that comes with the new bands. Anything you set up from now on is yours and will not be touched again.",
    "You can write phrases for a particular person, a particular place, or both. On the Express Panel tab, pick who and where, then list the phrases you would want. They fill the bottom band whenever that person or place is selected, most likely first, and anything you have not filled comes from your general list.",
    "Every phrase can now say how it should be pronounced. There is a second box beside the words, and a speaker button so you can hear it before you settle on a spelling. Useful for names the voice gets wrong.",
    "Choosing your keyboard layout has moved to the Express Panel tab, next to the band sizes, so you can try a different grid and see what it does to your phrases without changing tabs. The other tab is now called Button Sizes.",
    "The Express Panel stays visible while you set it up. Putting the cursor in a phrase box brings the keyboard up over the panel, as it must; tapping anywhere else on the tab now puts the panel straight back. Previously the keyboard stayed up until you found the small Hide icon on its toolbar.",
    "Opening the layout section shows the keyboard instead, so you can see the key positions and the letter and number pages while you choose a grid. Opening any other section closes it again and brings the panel back.",
    "Four buttons are always kept for the choices the other person offers, so a set of choices can never push one of your own buttons off the panel. Until a choice arrives they read \"Choice button #1\" and so on in muted text, so you can see the space is spoken for. You can still tap one to put a partner, place or feeling there - the choices only borrow it for one exchange.",
    "On some layouts the Context band takes two rows even if you ask for one. Room for four choices has to come from somewhere, and on a layout whose bottom row is only two buttons wide, one row cannot hold them. The band takes the whole row above rather than half of it, so the bands still line up in straight rows. It can look sparse if you have not filled it, and that is the price of the choices always fitting.",
    "The \"In my own words\" icon now grows with its button. On a layout where that key fills a whole row it was a tiny mark on a large dark bar, so the button looked blank.",
    "Only one Settings section is open at a time now. Opening one closes the others on that tab, so what you are working on stays on screen instead of being pushed down the panel. Each tab still remembers which section you had open.",
    "Dropdown lists open downward, under their own label, instead of upward where they covered it and appeared to belong to the setting above.",
    "Buttons no longer have a color each. The color says which band a button is in, which is what makes the three bands readable at a glance.",
    "The button for answering with a number now always reads 123. It used to read something like \"1-10\" when the other person named both ends of the scale, which suggested it would offer ten buttons to choose from. It does not, and never did — it opens the keyboard on its number page so you can give any answer you like, including one it would never have listed, such as seven and a half.",
    "That button and the buttons for choices the other person has offered no longer have a dashed outline. They are the same kind of button, they both last for a single exchange, and they now look the same as each other."
  ],
  "0.7.16": [
    "If you use the split keyboard layout (Bottom Layout 8), your Express Panel was showing two identical “In my own words” buttons — one for each of that layout’s two space keys. There is now one, and the space it was taking is a button you can use, so that layout has one more slot than before."
  ],
  "0.7.15": [
    "The number button announced last time did not actually appear. It does now. When the other person asks for a rating or a count, a small numbered button shows up with your buttons and opens the number keys."
  ],
  "0.7.14": [
    "When the other person asks for a number rather than a choice — “on a scale of one to ten”, “how many would you like?” — a small numbered button now appears beside your buttons. Tapping it opens “In my own words” with the number keys already showing, so you can type the number, see it as you build it, and press Enter to say it. Your suggested replies still appear as usual; the number keys are there for when you want to be exact."
  ],
  "0.7.13": [
    "When the other person offers you a choice of answers, those choices now appear at the bottom of the Express Panel instead of at the top. Before, they pushed every one of your buttons along a place or two for the rest of that turn, so “Yes” was not where you left it and the last few buttons dropped off the panel. Now nothing moves — the choices simply appear in the last few spaces, and whatever was there comes back when the turn ends."
  ],
  "0.7.12": [
    "Five numbers on the Troubleshooting tab were wrong or hard to read, and are fixed. \"Per week\" was scaling a few days of use up to a whole week, so light use could read as heavy use; it is gone, and the week-by-week table below it already showed the honest version. The typical wait now skips conversations saved before the app could time a wait at all, which were pulling it down to well under a second; it says how many it skipped. The two lists showing where your words came from and which kind of reply you chose now say how many turns they cover, so they no longer look like they contradict the total above them. And the error line now says the count is everything since you began, which is a different figure from the one in a weekly report."
  ],
  "0.7.11": [
    "The weekly report now sends only the errors since the last one, instead of everything it had ever recorded. It was re-sending the whole list each time, so a week with one new problem was reported as several. Your own error list in Settings is unchanged and still holds everything.",
    "A problem report no longer says \"no errors recorded\" when there were errors. The app keeps two copies of what went wrong -- one in the browser, one alongside your saved conversations -- and the browser's copy is lost whenever browser storage is cleared. The report used to read only that copy, so it could come out empty, and worse, arrive with none of the conversations attached. It now falls back to the saved conversations, and says that it did."
  ],
  "0.7.10": [
    "The suggestions no longer vanish while the other person is still talking. When they paused again, the app used to take the cards away and leave the space empty for the several seconds it took to think of better ones -- so the answer you were reaching for disappeared, and there was nothing on screen to say why. The cards you are reading now stay where they are for the whole of that wait, and take on the faint \"working on it\" look that was always meant to appear there. A new set arrives only when it is ready, and replaces the old one in one go. You can still tap a card, an Express Panel phrase or In my own words at any point while it is thinking -- and if you do, the new suggestions are abandoned rather than landing on top of you.",
    "Reporting a problem now takes one tap. Settings -> Troubleshooting -> Report a problem has a new Send button that sends the report straight back to us, so you no longer have to save a file, find it, and work out what to do with it. Before anything leaves your device the app shows you the exact text it will send and asks you to confirm it -- and that text includes what was said in any conversation an error happened in, which is why it asks. Conversations you marked \"Don't save\" are never in it, and neither are your keys. If you have no signal the report waits and goes the next time you open the app. Save to a file and Copy are both still there."
  ],
  "0.7.9": [
    "Settings is easier to move around in. Settings that belong together now share a single expanding section instead of each having one of their own -- the three placeholder timings are one \"Placeholders\" section, the silence period has joined the two listening settings, the four text sizes are one section, and the keyboard and Express Panel choices are one. Nothing changed about what any setting does.",
    "You can now choose what a response card shows. Each suggestion comes with the full wording the app will speak and a short version of it, and Settings -> Conversation -> \"What a response card shows\" lets you pick between the full response, the short version, both with the full response larger, or both with the short version larger. Cards that have no separate short version, such as the conversation starters and goodbyes, always show their words."
  ],
  "0.7.8": [
    "The response options now show when the app is asking the AI for a new set. A marker travels along the top of the response area and the cards fade gently in and out, so a fresh set arriving is never a surprise. Before, the options could change while you were still reading them, with nothing to warn you.",
    "You no longer have to wait for that new set. Choosing one of the options already on screen, tapping an Express Panel phrase, or going to \"In my own words\" now cancels the request and takes your turn. Your choice wins; the new options are dropped rather than appearing on top of you. Going to \"In my own words\" in particular used to let a fresh set of options — and sometimes a spoken filler — arrive while you were still typing.",
    "The buttons along the Command Bar — Listen, Start and End conversation, Repeat what I said, Hold on, Ask them to repeat, Wind down, Don't save and Settings — and the \"New 4\" button now all behave like the response cards: a soft shadow when the pointer is over them, and a small nudge when pressed. None of them turns dark any more, which could look like a button had stayed switched on after you pressed it. A filled button on that bar now means one thing only: that control is currently on — the microphone is live, or this conversation is not being saved."
  ],
  "0.7.7": [
    "Each suggestion card now also shows a short summary of itself, in smaller gray text under the full wording — a few words naming what the response does, so you can tell the four cards apart at a glance without reading all of them. The AI has always worked this out; it just was not shown until now. This is here so we can judge whether it helps; say so either way."
  ],
  "0.7.6": [
    "Settings → Troubleshooting now shows a week-by-week breakdown, so you can see how things are going over time rather than only a running total since you started. It also now shows how long you spent choosing between the suggestions, whether your paid voice ever dropped back to this device's voice for a sentence, which people you have talked with more than once, and how much of the app you have filled in and made your own.",
    "The weekly report carries those same counts. As before, it never carries anything you or anyone else said, and never your keys. Settings → Troubleshooting lists exactly what is in it, and the switch that turns the report off now also stops the counting.",
    "Problem reports now include what you did in the minutes beforehand — which buttons, in what order, and how long things took. No words are recorded, only counts and timings, and it is there so that \"it stopped working\" is something we can follow."
  ],
  "0.7.5": [
    "New in Settings → Practice: A tour of the buttons. It walks you through the row of buttons across the middle of the screen one at a time, telling you what each one is for and waiting while you press it — Listen, Start conversation, Repeat what I said, Hold on, Ask them to repeat, New 4, In my own words, Wind down, Don't save this conversation, and End conversation. It talks, so you can listen rather than read, and it waits as long as you like. Press the wrong thing and it tells you what the right button looks like and where it sits, then goes on waiting. It needs no API key, so it is something you can do on your first day, before anything else is set up."
  ],
  "0.7.4": [
    "Editing an Express Panel button no longer hides the panel. Picking a button used to put the cursor straight into its text box, which brought the on-screen keyboard up over the panel — so you could not see the button you were about to move or add next to. The cursor now stays out of the box until you tap it, and pressing Enter when you have finished typing puts the keyboard away and brings the panel back.",
    "The fixed color shown on a Partner, Feeling or Place button is now drawn smaller, as a sample rather than a button. It looked exactly like the color choices on a phrase button, so it invited a tap that could do nothing — those three types have one color each and it cannot be changed."
  ],
  "0.7.3": [
    "Fixed: in Settings, a phrase button in the Express Panel now opens its edit card on a single tap, even when you have chosen double tap. The double tap is there so a stray touch cannot say something out loud, and nothing is spoken in Settings. Your choice is unchanged on the conversation screen.",
    "Fixed: \"Add an API key to Settings\" on the opening screen now takes you to the API Key box with its section already open, instead of leaving you on a list of headings.",
    "Express Panel buttons are now set up in Settings only. Tapping an empty slot on the conversation screen used to open the editor; it no longer does anything, so a mistaken tap while you are talking to someone can't put an editing screen in front of you. Open Settings → Express Panel and tap the empty slot there instead — it works exactly as before, and the panel beside it is the one you are editing."
  ],
  "0.7.2": [
    "Settings is one column now, and each heading opens and closes. The old two- and three-column tabs shuffled the controls around as things resized, which made them hard to learn. Every tab is now a single list of headings — tap the heading, or its arrow, to open that group, and tap again to close it. Every group arrives closed, so a tab fits on the screen without scrolling and you can see everything on it at once. Opening one leaves the others as they are, and the app remembers what you had open until you close the app altogether.",
    "What is inside a section is now indented under its heading, so you can see at a glance which settings the heading covers.",
    "The paragraph at the top of a Settings tab that says what the tab is for is now bigger and darker. It was set in the same small gray type as the little status notes, which made it hard to read.",
    "The Controls tab is organized into sections too — \"Hold on\", \"Ask them to repeat\", the conversation starters, the wind-down statements, the goodbyes and \"one more thing\" each open and close on their own. What you have open stays open while you edit, including when you add or reorder cards.",
    "Sections can hold sections. Button size, Button spacing and Minimum spacing now sit together inside Button sizes and gaps, with the button that resets them at the same indent, so it is clear it puts all three back. The keyguard tab's Title Bar Height and Generate Screen Openings are grouped the same way, under Screen openings.",
    "The Express Panel settings tab now works one button at a time. It used to list every button as a row, which was a lot to wade through and which broke outright when the tab was narrow — the colors and the little arrows ended up on top of each other. Now the tab says \"tap a button in the Express Panel to edit or move it\", and when you tap one you get just that button: what it says, how it sounds, its color, and buttons to add before, add after, move up, move down, delete and done. Tapping an empty slot still adds a button there. Everything stacks and wraps, so it stays usable however narrow the tab gets.",
    "Deleting a button now asks first, because it also pulls every button after it up one place. Delete is grayed out on an empty button, which has nothing to delete — to be rid of an empty one, use Move down until it reaches the end of the panel.",
    "Add before and add after push everything after the new button along one place, so when the panel is full the button on the end drops off it — and there would be no way to reach it again. If that is about to happen the app tells you first, naming the button that will be deleted, and you can go ahead or cancel.",
    "If you already have buttons past the end of the panel from an earlier layout, the tab now tells you and offers to clear them.",
    "Add API key to Settings on the opening screen now opens the API Key section for you, rather than leaving you to find it among the headings.",
    "Every setting now sits under a heading, including the few that used to stand on their own — so there is nothing loose between the sections, and the ? button has something to tell you about every one of them. The two listening settings, resuming automatically and the chime, now share a section called Listening.",
    "The \"How I talk with them\" section in About Me → People no longer carries a line of explanation under its heading. Tap the ? in the Settings title bar and then a heading to hear what that section is for."
  ],
  "0.7.1": [
    "Settings → Troubleshooting now has a button that opens the known-issues page. It is a web page rather than a list built into the app, so it stays up to date between releases — worth a look before you report something, in case it is already on it.",
    "New Express Panel button: \"This device listens and speaks for me.\" It is there so you can tell someone what the device is doing with one tap, instead of having to explain it. It is amber — a new Notice color for anything you say about the device rather than as part of the conversation — and you can reword it, recolor it or remove it like any other phrase. It appears on a panel you have not edited yet; if you have already made the panel your own, add it yourself if you want it.",
    "The version number is back on the opening screen, under Start. If you are ever asked which version you have, it is there without opening Settings — which matters most when the app is too stuck to open Settings at all.",
    "Automatic weekly reports are now switched on. About once a week, when you open the app, it sends back a short summary of how it has been going — how many conversations, how long things took, and any errors it recorded. It never includes anything you or the other person said. Put the name you were given in Settings → Troubleshooting so we know whose report it is; the same place shows exactly what a report contains, lists everything already sent, and has the switch to turn it off.",
    "Fixed: a problem report was leaving out whether the app can use this device's speech recognition — the first thing worth knowing when the app cannot hear anyone.",
    "The first time you open the app after this update, it sends a report right away rather than waiting for the week to come round, so you and we can both see that reporting is working before you rely on it.",
    "Fixed: with a screen edge margin set, the keyboard did not move in with everything else, so its keys no longer lined up with the Express Panel buttons behind them — and a keyguard cut for one would not fit the other. The keyboard now sits inside the margin like the rest of the app.",
    "When you tap a button in the Express Panel to set it up, that button now stays highlighted while you work on it, so you can see which one you picked. The highlight moves when you tap a different button, and clears when you leave the Express Panel settings or close Settings.",
    "\"How I talk with them\" now looks like something you can open. In About Me → People I Know, when you add or edit a person, that section had no arrow and no box, so it read as a heading rather than a control — and everything inside it, including the conversation starters and goodbyes for that person, looked as though it simply wasn't there. It is now a proper button with an arrow that turns when it opens, and it says what you'll find inside.",
    "Settings → Speech now offers a silence period of 0 seconds: instead of waiting a set time, the app asks for suggestions the moment it hears the other person stop. It is the quickest setting available, and it will ask more often during a long turn, which costs a little more."
  ],
  "0.7.0": [
    "Empty Express Panel buttons now show, and you can tap one to fill it in. The panel arrives half filled on purpose, and until now the cells you hadn't used yet were simply nothing. Each one is now drawn as an empty outlined button, and tapping it takes you straight to Settings → Express Panel with that exact button ready to set up — so you choose where a button goes by tapping the spot you want it in, instead of adding it to the end of a list and moving it up. Everything stays exactly where it was on screen, so a keyguard still fits. Tapping an empty button does nothing while you're in a conversation.",
    "The Express Panel works while the Express Panel settings are open. You can tap a button in the panel to jump to its row in the list, so you're editing the panel while looking at the panel. Tapping a button there sets it up rather than speaking it.",
    "You can tell the app how to say a word it gets wrong. Names are the usual culprit — your own, a friend's, a place you go. There is now a \"how to say it\" box next to each Express Panel phrase, next to a person's name and what you call them, and next to a place, each with its own 🔊 so you can try a spelling and hear the result right away. Spelling it the way it sounds is what works: \"Shiv-awn\" for Siobhan. Only the voice sees it. The button, the person, the place and the conversation transcript all keep the real spelling — so nothing on screen changes, and a saved conversation still reads properly.",
    "The good voice no longer drops out for a single sentence. If you pay for the Deepgram voice, it used to fall back to your device's own voice whenever the connection to the voice service had quietly closed — usually after a quiet stretch in a conversation — which came out as one odd-sounding sentence and then back to normal. The app now keeps that connection alive between sentences, and tries once more before falling back. When it does still fall back, the conversation record now shows which sentence it was.",
    "Every phrase in the Express Panel settings has a 🔊 button to hear it. It reads the phrase aloud in your own voice, exactly as it will sound when you tap that button in a conversation — because a phrase can look right on screen and land wrong when it's spoken. The same idea as \"Speak my answer\" in About Me.",
    "The app no longer answers general-knowledge questions for you. If someone asks you something like a date, a figure, a definition or how something works, the app used to hand over the answer out of its own knowledge — which quietly turned you into a search engine other people could look things up in, and put words in your mouth that you might not actually have known. It now offers what a person offers: saying you don't know, turning the question back, or giving what you do have. If you do know the answer, type it into \"In my own words\" and tap Reframe — what you type is always treated as true, and the suggestions are built around it.",
    "You can tell the app which subjects you genuinely know well. About Me → Passions & Hobbies has a new question: \"What do you know a lot about?\" Anything you list there, the app will answer on properly and in detail, because you have said it is yours. Everything outside your list stays off limits.",
    "Answers are shorter and less lecture-like. Even when the app does answer, it now says the thing you were asked and stops, instead of adding background you didn't ask for.",
    "New About Me section: \"Humor & Playfulness\". Three questions — what your sense of humor is like, whether you enjoy back-and-forth teasing, and whether the app should ever offer you a cheeky or joking response. Nobody gets a joking suggestion unless they have asked for one, and if you say no, every suggestion stays straight. Even when you say yes, only one of the four suggestions on a turn is ever the light one, so there is always a plain way to say the same thing — and never on a serious, upsetting or medical turn.",
    "Three more About Me sections finish the personal half of the questionnaire. \"Beliefs & Convictions\" — faith, outlook, and whether you hold strong social or political views. The app never raises any of it, never argues a side, and never agrees with a claim on your behalf; when someone else brings it up, one of your suggestions is always a way not to get into it. \"How I Am With Different People\" — whether you're more formal, more open or more guarded with family, close friends, strangers, children and people in authority. Suggestions shift to match whoever you're talking to, and anything you've recorded about a particular person still wins. \"How I Handle Things\" — what you do when there's tension, and one thing you'd want people to understand about you.",
    "Sound Check has three new questions about taking the edge off — how you'd answer when you don't know something, when you knock something over, and when someone has kept you waiting. Picking the lighter reply teaches the app your particular way of brushing something off, which is the difference between a suggestion that sounds like you and one that just sounds polite. It won't repeat the exact line you picked; it writes a fresh one in the same spirit.",
    "Conversations now cost noticeably less to run. The app sends the AI a large set of standing instructions plus everything it knows about you on every single suggestion — and until now it paid full price for all of it, every time. It now sends that part once and refers back to it for the rest of the conversation, which cuts the bill for a typical conversation by around a third to a half. Nothing about the suggestions themselves changes. Settings → About shows how much is being saved, as the share of each request that did not have to be sent again; it climbs as a conversation goes on and resets when you start a new one.",
    "The running cost on Settings → About is more accurate. It now prices the discounted part of each request at the lower rate it is actually billed at, so the figure matches your Anthropic bill instead of estimating high.",
    "Two new sections in About Me: \"What I'm Like\" and \"What Matters to Me\". Ten short questions each. The first is about your personality, the second describes people and asks how much each one sounds like you. Every question is optional and none of it is ever brought up in conversation — it only helps the app judge how you would react and which of several suggestions actually fits you. Answering in the middle counts as no answer, so you can skip anything you do not feel strongly about.",
    "You can now tell the app how you talk with each particular person. Open someone in About Me → People and tap \"How I talk with them\": whether you are more relaxed or more careful with them than you usually are, shorter or fuller, warmer or more matter-of-fact, more direct or more hedged, more playful or more serious. You can also say what you want out of the relationship, and add anything else in your own words. When you tap that person in the Express Panel, your suggestions are worded the way you actually speak to them. None of it is ever raised as a subject — it only changes how things are put.",
    "A person can have their own conversation starters, wind-downs and goodbyes. When they are the person you are talking with, theirs come up first and your usual ones follow, so adding one for somebody takes nothing away anywhere else.",
    "If you use Reframe to correct a suggestion — \"keep it short\", \"be more direct\" — and find yourself asking for the same thing more than once, the app now takes that as a standing preference instead of making you repeat it every time. You can see what it has picked up, with how many times you asked, and remove anything you disagree with. Corrections typed in a conversation you marked \"don't save\" are not kept.",
    "How I Sound now also covers the things you say when you start a conversation, not only when you reply — opening, asking for something, and finishing up.",
    "The same section can now read back your own past conversations and pick out the sentences you typed yourself, to use as a guide to your wording. It only reads when you ask it to, it never uses the app's own phrases or the suggestions it wrote for you, and you can remove anything that does not belong — removals stick. Conversations you marked \"don't save\" are not read, because they were never written down.",
    "New How I Sound section in About Me. It shows a few ways of saying the same thing and asks which you would rather say. The app uses your answers to write suggestions in your words instead of its own. The situations are made up and nothing you pick is kept as a fact about your life — it is only about wording. You can hear any of them read aloud before choosing, and change any answer later.",
    "The same section has a Things I never say list. Anything you put there is off limits for the app when it suggests responses.",
    "Two new About Me topics: Topics I Seek and Avoid and Dislikes & Pet Peeves. Anything you list under \"what would you rather not be asked about\" is something the app will never bring up on its own, and if the other person raises it you will always be offered a way to move the conversation on.",
    "The Express Panel now starts half full instead of completely full. The everyday words are still there — Yes, No, Okay, Please, Thank you, Sorry, Hi, Bye, Wait, Help — and the rest of the buttons are blank, waiting for your own words. Nothing is removed from a panel you have already set up.",
    "Practice Mode no longer switches the microphone on. Starting a practice conversation with one of the conversation starters used to turn on real listening, which Practice Mode is never meant to do — the AI plays the other person, so there is nothing to listen to.",
    "Starting a conversation with a phrase from the Express Panel — or by typing one in \"In my own words\" — now turns listening on right away, so the other person's reply is picked up. Before this, if you opened a conversation that way without first tapping Listen, the app stayed quiet and missed what they said back. Tapping Listen yourself, and the \"resume listening automatically\" setting, both work exactly as they did.",
    "Once a week, when you open the app, it now sends us a short report so we can see how it is holding up without having to ask you. It contains counts and timings only — never anything you or anyone else said, and never your API keys. The Troubleshooting tab lists exactly what is in one, shows when reports were sent, and has a switch to turn them off.",
    "A Tester name field on the same tab. It is the only thing that tells us whose report is whose, so please leave it as we set it.",
    "New Troubleshooting tab in Settings. If something goes wrong, write a line about it in your own words and either save it as a file or copy it — everything technical is attached for you, so you never have to describe your device or dig out a version number.",
    "There is also a small \"If something is wrong — save a report\" link under the Start button, for the case where the app is too stuck to reach Settings at all.",
    "The same tab shows a plain summary of how the app is being used — how many conversations you have had, how often one of the suggested cards fitted, and how long the other person waited. It is built from your saved conversations, and it contains only counts and timings, never anything anyone said.",
    "Your API keys are never included in a report, on purpose. It says whether a key is set, and nothing more.",
    "The error log has moved from the About tab to Troubleshooting, alongside everything else you would need when reporting a problem.",
    "The app now offers you responses much sooner after the other person pauses. It used to wait two seconds of silence before asking the AI; it now waits half a second, and refines the suggestions each time they pause again. You can change this under Settings → Conversation → Silence period.",
    "The short phrases the app says while you are choosing (\"I'm thinking about that.\") now start two seconds after the other person stops, instead of waiting for the suggestions to arrive. Previously they could land at the same moment the cards appeared, which is too late to be of any use in holding the conversation.",
    "Those phrases have been rewritten so they make sense after anything the other person says — a question, a comment, or a greeting. The app no longer says \"Good question.\" when no question was asked."
  ],
  "0.6.7": [
    "Tapping where you are now means you are standing there, rather than nudging the conversation onto that place as a subject. What the place is for still shapes the suggestions — at your comic shop, comics are an obvious thing to be talking about — but the app no longer steers there when the other person has asked about something else. It also stops offering options that treat the place as somewhere you visit and remember, like \"what did you find here last Saturday?\" asked while you are standing in the shop. What the app knows about the place is still fully in play; it is used to make the options fit where you are, instead of being read back to someone who is standing there with you. The same goes for tapping who you are talking with: it says who is being spoken to, not who you want to talk about."
  ],
  "0.6.6": [
    "Stopping and restarting Listen in the middle of what someone is saying no longer throws away the first half of it. The Listen button controls the microphone, not the conversation: if you stop it while the other person is still mid-turn and start it again, what they had already said is kept and the rest is added on, so their turn arrives whole. Their turn is finished when you reply, ask them to say it again, or end the conversation — not when you tap the button.",
    "Fixed: when using Deepgram for transcription, the Listen button went dark as soon as you started speaking, even though the app was still listening. Tapping it again then looked like it did nothing, but it quietly started a new recording and threw away what the other person had said so far — so a long turn came out with only the last few words kept. The button now stays lit for as long as it is listening, and tapping it stops listening as it should."
  ],
  "0.6.5": [
    "Suggested responses will no longer contain swearing or crude language. This is not something the app should decide for you, so a later release will let you allow it for particular people you talk to; until then it is simply off.",
    "Suggested responses are no longer written with texting shorthand. The AI was not being told that everything it writes gets spoken out loud, so it could offer something like \"I fw it\" — which looks like a normal reply on the card but is not something a speaking voice can say. Responses are now written the way they are said. How casual or slangy you sound is still up to you and comes from About Me.",
    "The Test button beside the Deepgram key now makes the same connection the app makes when it listens, instead of a simpler one. It could previously report that your key was working while listening itself failed, which sent you looking in the wrong place. It also now reports the microphone rate it used and, when a connection is refused, the reason the service gave.",
    "If you use Deepgram for transcription, the Listen button no longer lights up red for a moment and then goes dark when the connection cannot be made. It now lights up only once listening is really running, and when a connection is refused the reason is written to the error log (Settings → About) instead of being lost.",
    {
      "for": "computer",
      "note": "Turning on \"Use the whole screen\" while the Settings panel was open drew the conversation screen on top of Settings, hiding it until you closed Settings and opened it again. Settings now stays in front."
    },
    {
      "for": "ipad",
      "note": "\"Use the whole screen\" has been removed. It did nothing when the app was installed on the Home Screen — an iPad always shows its status bar, so there was nothing to gain — and in the Safari browser it stopped Settings from opening and left the Listen button stuck on. If you had switched it on, it no longer has any effect."
    }
  ],
  "0.6.4": [
    "Making a keyguard: the Title Bar Height box now looks after itself. If the app is using the whole screen there is no bar above it, so the box grays out and says so, and the openings file is generated with no offset. Before, a height left in the box from an earlier setup would have shifted every opening down the screen — something you would only discover after the plastic was cut.",
    "\"Use the whole screen\" now starts switched off. It was on when it first shipped. Off is a better place to start: the title bar is the easiest way to close the app and costs very little height, and if you want the extra room you can simply maximize the window and keep the title bar. Use the setting when you want to expand the app right out, and turn it off again to come back. If you already chose one way or the other, your choice is kept."
  ],
  "0.6.3": [
    "My Places — tell the assistant where you are. A new section in About Me where you add the places you go and anything worth knowing about each one: what you usually order, who you go with, the address if it's one particular branch. You choose what to record — every place is different, so nothing is a fixed question.",
    "Place buttons in the Express Panel. Add a place the same way you add a person, then tap it during a conversation to say \"I'm here right now\". The assistant then suggests responses that fit where you are, and knows what you told it about the place. Unlike the partner and feeling buttons, a place stays on when a conversation ends — ending a conversation doesn't move you, so several conversations in the same place cost one tap, not one each. Tap it again to turn it off, or tap a different place to switch.",
    "Buttons no longer stay highlighted after you tap them. On a touchscreen a button kept the dark \"pointing at it\" coloring after being tapped, because there is no mouse to move away — most obvious on the \"New 4\" button, which turned dark and stayed that way. Every button on the conversation screen now only highlights on a device that really has a pointer.",
    "The choice you tap now stays lit up. When the other person offers you a set of options and you tap one in the Express Panel, that button now shows as chosen and stays chosen — so when you ask for a new set of responses, you can see they are still about the option you picked.",
    "The app now uses the whole screen. A new \"Use the whole screen\" setting on Settings → General, on to begin with, hides the bars around the app so the conversation gets the extra height — about a tenth more room top to bottom. Turn it off if you have a keyguard cut for the smaller layout, because filling the screen moves every button.",
    "A place can be marked private, which works exactly as it does for a person: the assistant knows about it, but won't raise it on its own. It will offer it if the other person asks, or if you ask for it yourself by typing what you want to say in \"In my own words\" and tapping Reframe. And as always, nothing is said aloud until you tap it."
  ],
  "0.6.2": [
    "The two buttons at the top of Settings are much bigger. The help and close buttons now follow the same minimum size as every other button, so it is far harder to close Settings when you meant to ask for help. This makes the bar across the top of Settings taller.",
    "Settings can now tell you what a setting does, out loud. There is a question mark button next to the X at the top of the Settings panel. Tap it, then tap any setting, its label, or a tab, and the app says what that one does. Tapping a setting while help is on does not change it, so you can ask about something without altering it by mistake. It answers one question at a time and then switches itself off, so you are never stuck in help mode when you actually want to change a value. If you have heard enough, tap anywhere to stop it — and tapping the same setting again both stops it and does what that setting normally does.",
    "New \"Screen edge margin\" setting, for keyguards in a tight tablet case. Some cases have an opening that fits so closely to the screen that a keyguard has nowhere to rest around the outside. Settings → Keyguard Design now has a Screen edge margin slider that moves the whole app inwards from the edges of the screen — including the Express Panel and keyboard, which sit closest to the edge. Everything shrinks to fit, so nothing is pushed off. It starts at zero, so nothing changes until you move it. Note that it does move every button, so a keyguard cut before you change it will no longer line up. This is separate from Keyboard separation, which sets the gap between the keyboard and the rest of the screen and leaves the keyboard where it is; the two can be used together without doubling up.",
    "The Settings title bar is easier to pick out. It was the same dark color as the bar at the top of the app window, so the two ran together and looked like one band. The Settings bar is now light gray with dark lettering.",
    "Buttons and dropdowns in Settings are much bigger, and now follow the size you chose for your Express Panel buttons. Some were far too small to tap reliably — the Copy and Clear buttons by the error log were about a third of the width of a regular button, and every dropdown was shorter than any button in the app. Settings controls are now at least 70% as wide and as tall as one of your Express Panel buttons, so making your Express Panel buttons bigger makes these bigger too. Not 100%, because Express Panel buttons also get wider when a layout shows fewer of them at once, and a Settings button does not need to be that wide.",
    "The app no longer records an error every time you start it. A line reading \"storage warm-up did not finish within 6000ms\" was being written to the error log at Settings → About at the start of every session, and it turned the conversation area faintly red as though something had gone wrong. Nothing had: the app was finishing that step in a few thousandths of a second and then reporting a problem anyway. It no longer does. The app still tells you if that step genuinely stalls, and it now also waits patiently while your browser asks you to confirm your data folder, instead of treating your answer as being slow."
  ],
  "0.6.1": [
    "Conversant AAC has its own web address: conversant.volksswitch.org. Everyone now uses the same one — the iPad was briefly served from a separate address while iPad support was being worked out, and that is finished. The old address still works and sends you to the new one, but please update any bookmark or Home Screen icon to the new address. The move matters for more than tidiness: a browser keeps a site's saved information separate by web address, so having our own address means nothing else published under volksswitch.org can reach your API key or the information the app has saved about you. One thing to expect the first time you open the new address: the app will look brand new — no settings, no API key, and it will ask you to choose your data folder again. Nothing has been lost. Your About Me answers, the people you know, your Express Panel and your saved conversations are all in your data folder, exactly where they were. Choose that folder again, load your saved settings profile, and paste your API key back in. On an iPad there is no folder to choose, so export your data from the old address before switching, then import it at the new one.",
    "The “What’s new” summary now only tells you about changes that affect your own device. A change that only shows up on an iPad is no longer described to someone on a Windows tablet, and the other way round — instead you get a single line saying there were improvements for the other kind of device, so you know the update was not empty for other people. Changes that affect everyone, which is most of them, are shown to everyone exactly as before.",
    "Garbled characters in Settings are fixed. Dashes, quotation marks, bullets and ellipses were coming out as short runs of nonsense letters in several places, including the shortened form of your API key. This was only ever how the text was drawn; no setting or key was affected, and nothing needs to be re-entered.",
    "Settings is much less cluttered. The paragraph of explanation that sat under nearly every single setting has been taken out, so each tab now shows the settings themselves rather than pages of text to read past. Nothing was removed except the words — every setting still does exactly what it did. The explanations have moved to the user manual, where there is room to say more than a cramped panel ever allowed. Descriptions of what a whole tab is for are still there at the top of the tab."
  ],
  "0.6.0": [
    "The wording about where your information is kept now fits the device you are on. A setting called \"Do not save conversations to my data folder\" makes no sense on a tablet, which has no folder to name — it is now simply \"Do not save my conversations\". On a device where there is no folder to choose, the Data Folder section of Settings retitles itself \"Where Your Data Is Kept\" and explains where your information actually lives, instead of offering a button that could not lead anywhere.",
    "Settings closes with an X in its title bar. The full-width Close button along the bottom took a whole button's height out of every tab to hold one control. It is now a small X at the right-hand end of the blue \"Settings\" bar, and the space it used to occupy goes to the settings themselves — about four more lines of the panel on every tab.",
    "Everything about hearing and speaking is now on one Settings tab, called Speech. Voices could be set from two different tabs, and the key for the paid services could only be reached through the transcription choice — so if you wanted a better voice but were happy with how the app heard people, the box to put your key in was nowhere on screen. Settings → Speech now holds the key, how the app hears the other person, your speaking voice and the practice partner's voice, in that order. The two choices are independent: you can hear through your browser and speak with a paid voice, or the other way round. Only the voice list for the service you chose is shown. The tab that used to be called \"Speech & Input\" is now Buttons & Keyboard, and holds what its name says.",
    "The joke voices are out of the way. Devices — iPads especially — offer a set of novelty voices (Bahh, Boing, Zarvox, Trinoids) that are no use for talking to someone, and on an iPad they were 19 of the 68 in the list, so most of choosing a voice was scrolling past them. They are now hidden, with a Show this device's joke voices checkbox under Settings → Speech if you want them back. The practice partner's \"Auto\" setting never picks one either — on an iPad it now chooses a real voice with a British accent instead of speaking to you as Zarvox.",
    "You can now speak with a much better voice, using a Deepgram key. On an iPad the device's own voices are a dead end — there is one ordinary voice (Samantha) and a set of joke voices, and installing better ones does not make them available to the app. Under Settings → Speech → Your speaking voice you can now switch to a Deepgram voice and pick from sixteen, including British and Australian ones, with a Test this voice button so you can hear each one before choosing. It uses the same key as transcription, and the practice partner gets its own voice too. Phrases the app repeats — placeholders, your Express Panel buttons, starters and goodbyes — are remembered after the first time, so they are instant and cost nothing to say again. It costs roughly three cents per thousand characters spoken. If the service cannot be reached, the app speaks with your device's own voice instead, so you are never left unable to say something. The cost shown in Settings → About now includes transcription and speaking alongside the AI.",
    "The voice list now tells you which voices are the better ones. Devices often offer the same voice twice — a plain version and a higher-quality one you downloaded — under exactly the same name, so the list showed two identical entries with no way to tell them apart. Each voice now says which it is, such as \"Ava — Enhanced\" or \"Zoe — Premium\". Voices that come in only one quality are listed exactly as before. This applies to both your own voice and the practice partner's.",
    "The screen can no longer be zoomed by pinching or double-tapping. A keyguard's holes are cut in plastic and cannot zoom with the screen, so any zoom — usually an accidental one — puts every button out from under its hole. It was also making the layout itself go wrong: zooming while you were in Settings could shrink the Express Panel and leave it shrunken until you restarted the app. If you want things bigger, the size settings are the way: Settings → Text Size for each area, and Buttons & Keyboard → Button size.",
    "Settings profiles now have an \"Update\" button, beside Load and Delete. Adjust a setting and one tap puts the change back into the profile you are using — previously you had to retype the profile's exact name in the box below and confirm an overwrite, and a small typo left you with two nearly identical profiles instead. The buttons have also moved onto their own full-width row beneath the profile list, so they are easier to hit.",
    "In Practice Mode the other person no longer sounds exactly like you. If you had never picked a voice of your own — leaving it on \"Browser default\" — \"Auto\" was handing the practice partner that very same voice, so both sides of the conversation spoke in one voice. Auto now works out which voice you are actually using and picks a different one, preferring another voice in the same language rather than simply the next one on the list.",
    "The practice partner's voice now has a Test button, like your own voice above it. It works for Auto as well, and tells you which voice Auto picked — so you can hear whether the other person will sound different enough from you before you start practicing, rather than finding out mid-conversation. Both Test buttons are now full width, matching the setting above them, so they are easier to hit.",
    "\"Generate Screen Openings\" now tells you what size screenshot it measured, and refuses to run at all if the screen is zoomed. If your screenshot is not exactly the size it names, the screenshot was resized somewhere along the way — mail apps shrink attached images by default — and that alone will make the openings miss.",
    "The opening screen now shows which build you are running, in small type under the Start button — the version plus the exact code it was built from. Settings → About has the version too, but you can't reach Settings before pressing Start, so if start-up itself misbehaves this is the only way to tell a fresh delivery from a cached older one.",
    "The Start button can no longer be left waiting on your saved data. If reading your data takes too long or never finishes, the app now gets on with it after a few seconds and opens the conversation, rather than sitting on the opening screen indefinitely.",
    "The Paste button beside your API key now tells you what happened. If it can't reach the clipboard it says so and tells you to touch and hold the box and choose Paste instead, rather than looking like a button that does nothing.",
    "You can now back up everything in one file, and put it back. Settings → General has a new Backup & transfer section. Export my data saves your About Me answers, the people you know, your Express Panel, your starters and control phrases, your settings, and your saved conversations into a single file you can keep somewhere safe or carry to another device. Import from a backup puts it all back. Before anything is replaced you are shown exactly what the file contains and when it was made, so you can be sure it is the right one. Your API key is never written into a backup, and importing someone else's backup will not disturb the key already on your device.",
    {
      "for": "ipad",
      "note": "Conversant AAC now runs on the iPad, as a supported platform. Open it in Safari — either as a page, or added to your Home Screen so it gets the whole screen — and see the new User Manual for iPad for the difference between the two, which is worth understanding before you choose. One thing to know up front: Apple does not allow a Home Screen app to use the iPad's own speech recognition, so hearing the other person there needs the same paid Deepgram key as the voice above. Many smaller iPad fixes — layout, start-up, the Express Panel, the listening tone — landed alongside it and are not listed individually."
    },
    {
      "for": "computer",
      "note": "Backups are now saved into your own data folder. \"Export my data\" used to hand the file to your browser, which dropped it into Downloads among everything else you have ever downloaded. It now writes it to a backups folder inside the data folder you chose — beside the data it protects, in the place you already know and already copy between machines. The backups it finds there are listed by date underneath, so putting one back is choosing it from the list and tapping Restore selected backup; you no longer have to go hunting for the file. Importing a file from somewhere else still works, for a backup that came from another machine. On a device with no data folder to choose, nothing changes — the backup is saved through your browser exactly as before."
    }
  ],
  "0.5.98": [
    "When someone offers you a set of choices, you now get all of them. If your partner asks something like \"would you say it's mild, moderate, or severe?\", the response cards are now the choices they actually offered — one card each, in the order they said them — plus a card for when your real answer isn't on their list (\"it's somewhere in between\"). Previously all four cards were different ways of saying the same one of their choices, so the others were out of reach unless you typed them yourself. This works however they offer the choices — whether they ask \"mild, moderate, or severe?\" or simply mention what's available, as in \"we've got muffins, croissants, and a few different pastries — anything jump out at you?\". If one of the things they mention is vague, its card asks about it (\"What kind of pastries do you have?\") rather than guessing. Just listing things in passing — \"I picked up milk, eggs, and bread\" — is not an offer and is left alone. If they only offer two choices, the two spare cards are filled with the answers people actually give — \"About the same.\", \"It comes and goes.\" — or a question back to them, rather than being left empty.",
    "Choice buttons in the Express Panel, for when you want to say more. Those same choices also appear as green buttons at the start of the Express Panel. Tapping one — \"moderate\", say — asks the AI for a full set of responses all about that choice: a plain way to say it, a more hesitant one, one that adds a detail. So you can answer in one tap from the cards, or take a moment and say something fuller about one of them. The buttons appear only while a choice is on offer, and take only as many spaces as there are choices — your phrases shift along to make room and slide back afterwards. You can cap how many appear, or turn them off, under Settings → Conversation.",
    "The listening beep no longer sounds after every single exchange. If you have \"resume listening automatically\" turned on, the microphone restarts each time you reply, and the beep was sounding every time — which turned a one-time \"this device is listening\" cue into a constant interruption. It now sounds once, at the start of the conversation. With automatic resuming turned off, every time you tap Listen still beeps, because each one is a fresh, deliberate start.",
    "\"Actually, before you go —\" when someone starts saying goodbye. When the other person begins wrapping up, the goodbyes now come with one extra card that holds them a moment, so you are not limited to either saying goodbye or scrambling to type. Choosing it speaks the phrase, keeps the conversation open, and hands the floor back to you. You can reword it under Settings → Controls, and it stays put when you press \"New 4\" for different goodbyes.",
    "Better at noticing when someone is wrapping up. People rarely end a conversation by saying \"goodbye\" — they start with \"Well…\", \"Anyway…\", \"I should let you go\", \"It was good seeing you\", or \"Have a good one\". The app now recognizes these as the beginning of a goodbye, while still leaving well alone when the same words simply introduce a new topic (\"Anyway, what did you think of the film?\").",
    "You can see what your partner is saying as they say it. While they were speaking, their words-so-far often sat just out of sight below the bottom of the conversation area, hidden behind the row of buttons — and only came into view once they finished. The conversation now keeps their in-progress words in view the whole time they are talking.",
    "\"New 4\" no longer forgets what you asked for. If you picked one of their choices — or typed something into Reframe — and then pressed New 4 for different wording, it used to throw that away and go back to the plain options. Now it keeps it: you get four different ways of saying the same thing. Your steering lasts as long as their turn, so once you reply it starts fresh.",
    "Practice Mode moved into Settings. Practice now lives on its own Practice tab in Settings, instead of a button on the opening screen — so you can drop into a practice conversation at any time, not just before you start. The tab lists the scenarios to choose from, and while you are practicing it shows which one you are in, with an End practice button to stop. Ending a practice conversation (either with that button or with End conversation) now returns you straight to the normal conversation screen, ready for a real conversation, rather than back to the opening screen."
  ],
  "0.5.97": [
    "Practice Mode — rehearse a conversation with the AI. On the opening screen, tap \"Practice a conversation\" and pick a scenario (ordering coffee, meeting a new colleague, a doctor's visit, catching up with a friend, a job interview). The AI plays the other person — it speaks their part aloud in its own voice — and you reply by choosing response cards, exactly like a real conversation, but with no microphone and no time pressure. Tap \"Start Listening\" to hear the other person's next turn, just as you would in a real chat. You can set the practice partner's voice in Settings → Speech & Input, and End conversation returns you to the opening screen. (Practice needs a Claude API key, since the AI both plays the partner and suggests your responses.)"
  ],
  "0.5.96": [
    "A clearer, one-at-a-time startup. The opening screens now appear in order — press Start, then (if the app just updated) the \"What's new\" summary, then a note about the API key — instead of the API-key note piling on top of the \"What's new\" screen. The API-key note explains that a key is what lets the AI suggest responses, with two buttons: \"Close\" to go straight into the app (listening and speaking in your own words work without a key) and \"Add API key to Settings\".",
    "A clearer sign that the device is listening. When you start listening, the app now plays a short chime and the Listen button turns red and gently pulses while the microphone is on. The chime is an audible heads-up for the person you're talking with — they're facing you, not the screen — that the device has started listening. You can turn the chime off in Settings → Conversation (\"Play a chime when listening starts\"); it's on by default."
  ],
  "0.5.95": [
    "No more flicker when you pick a response. Selecting a response card no longer makes a scrollbar flash across the whole screen and the command buttons and cards briefly shrink and jump left. Only the conversation area scrolls now, and the buttons stay put.",
    "The conversation scrollbar is wider and easier to grab. The scrollbar on the conversation area is now a chunky, high-contrast bar — much easier to use with limited hand control.",
    "Your spoken statements now sit in a neat bubble. Each of your statements in the conversation is now only as wide as its words (a bubble on the right), instead of a wide blue band that stretched most of the way across."
  ],
  "0.5.94": [
    "The app now tells you when your API key is missing or looks wrong. On the opening screen, if you haven't added your Claude API key yet, a clear notice appears above Start explaining the AI can't suggest responses until you add one (you can still Start and speak in your own words). In Settings → General, typing a key that doesn't look right (wrong start, spaces, too short) shows a red note under the field.",
    "New \"Test\" button for your API key (Settings → General, next to Paste). Tap it to check your key against Anthropic — it tells you \"✓ Your key is working\" or \"✗ The key was rejected,\" which catches a key that was pasted incompletely. The test costs nothing."
  ],
  "0.5.93": [
    "Winding down and saying goodbye are now two separate steps. Tapping Wind down shows statements that signal you'd like to wrap up (\"I should get going.\", \"Great catching up with you.\") — not goodbyes. Once you pick one, the actual goodbyes (\"Bye!\", \"Take care!\") appear automatically. If the other person doesn't take the hint, tap Wind down again to politely restate it.",
    "More wind-down statements and goodbyes to choose from. When you've set up more than fit on screen, the New button (and tapping Wind down again) brings up a different set — it also works this way for your conversation starters."
  ],
  "0.5.92": [
    "\"Ask them to repeat\" now keeps the reply as its own turn. After you ask the other person to repeat, what they say next appears as a new turn after your \"could you say that again?\" line — instead of being tacked onto the end of what they said before.",
    "Sentences no longer run together in the transcript. When someone's speech comes in as separate pieces, they're now joined with a space (\"Good morning. How was your weekend?\") instead of stuck together (\"Good morning.How was your weekend?\")."
  ],
  "0.5.91": [
    "A placeholder no longer talks over a button you pressed. Pressing a button that speaks — a response, an Express Panel phrase, or Repeat what I said / Hold on — now stops any \"let me think\" placeholder instantly, so it can't cut in partway through what you're saying. (Your response options still appear as usual.)"
  ],
  "0.5.90": [
    "The app's own speech no longer leaks into the other person's words. When the app spoke — a placeholder, or a repeated statement from \"Repeat what I said\" — the microphone sometimes caught a piece of it (often slightly mis-heard, like \"still\" as \"steel\") and tacked it onto what the other person said. The filter that removes the app's own voice is now much better at catching those partial and mis-heard pieces, so they're kept out of the conversation. The microphone still stays on the whole time, so the other person can still talk over the app."
  ],
  "0.5.89": [
    "Fixed: a repeated statement no longer jumps above the other person's words. When you used Repeat what I said (or Hold on / Ask them to repeat) while the other person's latest words were still on screen, your spoken line was shown above theirs. It now appears in the right place — after what they said — matching the saved record."
  ],
  "0.5.88": [
    "Saved conversations are now written as they happen. The conversation file kept in your data folder now mirrors what's on screen moment to moment — it's created the instant you start listening, the other person's words are saved at each pause (and updated as they keep talking), and your responses are saved the moment they appear. So if the app ever hiccups mid-conversation, the saved record still shows exactly what led up to it."
  ],
  "0.5.87": [
    "The settings-profile picker now shows which profile is in use. After you save or load a profile — and after restarting — the drop-down reflects the profile that's actually in effect (with an \"In use\" note), instead of resetting to the first name in the list. (Your settings were always applied correctly; only the name shown was wrong.)",
    "Press Enter to save a settings profile. Typing a name in the profile box and pressing Enter now saves your current settings under that name.",
    "\"Ask them to repeat\" no longer erases what the partner said. Tapping it asks the partner to say it again and keeps listening, but it now keeps everything they'd already said in the conversation — their repeat is added to it, nothing is thrown away.",
    "Renamed the setting \"'Pardon?' phrase\" to \"'Ask them to repeat' phrase\" to match the button's name.",
    "Fixed: the partner's full words are kept when you interrupt them. If you cut in (with an Express Panel phrase or \"In my own words\") while the partner was mid-sentence, sometimes only their first few words were saved. Now everything they'd said up to your interruption is kept in the conversation and the saved transcript."
  ],
  "0.5.86": [
    "The partner's last words are kept when you end a conversation. If the partner spoke but you ended (or restarted) the conversation before choosing a reply, their words are now saved to that conversation instead of being dropped. This also fixes a bug where those words could reappear at the top of your next conversation as if the partner had just said them, even though no one had spoken."
  ],
  "0.5.85": [
    "Move between Settings tabs with the arrow keys. If you use a physical keyboard, you can now Tab once to the column of Settings tabs and then use the up/down arrow keys to jump straight to another tab — General, About Me, Speech, and so on — instead of tabbing through everything on the current tab first.",
    "The on-screen keyboard's keys are no longer part of keyboard \"Tab\" navigation. Tabbing through Settings with a physical keyboard used to walk through all forty-odd on-screen keys; it now skips them (you still tap them as before).",
    "A \"Save\" button on each Express Panel item. When you edit a phrase, partner, or feeling and are using the on-screen keyboard, tap that item's Save to keep the change and put the keyboard away so you can see the panel again.",
    "Clearer names for the keyboard/Express Panel layouts. In Settings they're now \"Side Layout 1\", \"Bottom Layout 1\", and so on (they set the layout for both the on-screen keyboard and the Express Panel).",
    "Simpler wording on the button that loads a saved settings profile: just \"Load\"."
  ],
  "0.5.84": [
    "Fixed: wind-down replies now show the right number of cards. When the other person replied to your wind-down and the app offered your goodbyes again, it showed eight of them even when you'd chosen one card per category. It now matches your setting — four cards (or eight, if you picked eight).",
    "Faster goodbyes. While you're wrapping up, if the other person simply says goodbye, your closing cards now come back right away instead of after a short wait — so you can say your own goodbye sooner. (If they say something other than a plain farewell, the app still asks the AI for suggestions as usual.)",
    "You can now Tab between the controls in the \"In my own words\" box. Pressing Tab (or Shift+Tab) on a physical keyboard cycles through the typing box and the Speak, Reframe, and Cancel buttons instead of jumping away to controls behind the box.",
    "Keyguard-design settings are together on the Keyguard Design tab. \"Keyboard separation\" moved there from Speech & Input, and a new \"Transcript separation\" sets the gap between the transcript and the buttons below it (by making the transcript a little shorter). Both leave room for a keyguard bar without moving any button holes."
  ],
  "0.5.83": [
    "About Me now opens like every other Settings tab. Instead of taking over the whole screen with its own title bar and \"Done\" button, About Me appears in the panel next to the Settings tabs, just like General, Text Size, and the rest. Use the same Close button to return to the conversation.",
    "Save and reload your settings as named profiles. In Settings → General → Settings profiles, you can now save all of your settings (voice, silence period, dock and layout, button and gap sizes, tap mode, text sizes, placeholders) under a name, and bring them back later in one tap. Handy for keeping a known setup to return to, or copying your setup to another device — the profiles are stored in your data folder. Your API key and cost counters are not included.",
    "Fixed: saying goodbye no longer repeats the other person's last words. When you picked several farewells in a row from Wind down (for example \"Great seeing you,\" then \"This was really nice,\" then \"Bye!\"), the other person's final sentence was wrongly repeated in the conversation before each of your goodbyes. It's now recorded just once, the way it was actually said."
  ],
  "0.5.82": [
    "The app no longer goes quiet trying to guess when the other person is finished. Every time the other person pauses, it offers response suggestions (and refines them if they keep talking), until you pick one or end the conversation — you decide when their turn is over, not the app. This removes a whole class of glitch where a conversation you started could stall with no responses and no thinking-out-loud placeholder."
  ],
  "0.5.81": [
    "Fixed: conversations you start yourself now work. When you opened a conversation with a starter (for example \"Hi Tyler, got a minute?\") and the other person replied with a short go-ahead (\"Yeah, sure — any time\"), the app could go silent: no thinking-out-loud placeholder and no suggested responses. It now correctly treats their reply as your cue to lead and offers responses as expected."
  ],
  "0.5.80": [
    "Fixed a leftover clipped-looking border on the \"In my own words\" box. A thin framing line around the box had a rounded corner that got cut off at the edge of the response area, making it look broken. It's now flush and borderless, matching the response cards behind it."
  ],
  "0.5.79": [
    "The app keeps working when the AI can't be reached. If the AI service (or your internet) is unavailable, response suggestions can't be generated — but the partner's words are still shown in the transcript in blue italics (raw, since the AI couldn't tidy them up), the transcript takes on a faint red tint to flag the hiccup, and the problem is recorded in the error log. You can keep the conversation going with the Express Panel and \"In my own words\" — everything you say is spoken, shown in the transcript, and saved as usual. (Note: the browser's speech recognition itself needs an internet connection, so with no internet at all the partner's words can't be transcribed — the red tint is your signal that something's wrong.)",
    "Cleaner \"In my own words\" box. The typing box no longer draws a border around itself, and the Cancel button now has the same dark border as Reframe."
  ],
  "0.5.78": [
    "When the partner asks you to repeat, all three options now show the actual words. If the partner doesn't catch what you said, the \"say it again / say it differently / explain it more\" choices now display the real, ready-to-speak sentences on the cards (prepared the moment they ask), so you can read and pick — instead of showing a label and only producing the wording after you tap.",
    "\"Don't save this conversation\" now covers everything. When a conversation is marked not to be saved, the partner's words are also kept out of the app's error records and out of any copied bug report — previously a technical hiccup could still tuck a snippet of what the partner said into those. Nothing from a private conversation is written down now.",
    "With 8 response cards chosen, you now see 8 slots everywhere. When \"Suggestions per category\" is set to 2 (8 cards), the response area now shows eight slots when the app opens and between turns — not four — so it matches what you see while choosing a reply, and a keyguard lines up the same way throughout.",
    "More conversation closings, so \"Wind down\" fills all eight. There are now eight built-in closings (added \"I need to head out.\", \"Let's talk again soon.\", \"Take care!\", \"Catch you later.\") to match the eight starters, so an 8-card layout fills every slot when you start or end a conversation.",
    "New built-in starters and closings now appear automatically. When an update adds new default conversation starters or closings, they're added to the end of your existing list on their own — you no longer have to reset to see them. Anything you've edited or removed is still respected: your own wording stays, and a card you deleted won't come back.",
    "A placeholder now plays after anything the partner says — including a greeting. Previously the \"I'm thinking…\" placeholders only played after a question. Now the partner always hears a short response coming while you choose, so they're never left wondering whether you heard them or can communicate. After a question you'll hear a question-style \"Good question.\"; after a greeting or statement, a neutral \"Let me see.\" / \"One moment.\" (The initial delay and the per-turn limit still apply, so a quick pick plays none, and you can still set the limit to 0 to turn placeholders off.)"
  ],
  "0.5.77": [
    "Interrupting the partner now records what they had said. If you cut in with an instant statement (like a \"Bye\" Express phrase) while the partner is still talking, the words they'd said up to that point are now saved in the transcript — placed just before your interruption — instead of vanishing. If auto-listen is on, the partner keeps being recorded afterward too if they continue."
  ],
  "0.5.76": [
    "Errors are now saved inside the conversation file, in order. If something goes wrong during a conversation, the problem is written into that conversation's saved record at the moment it happens, in time order with what was said — so a support report shows exactly what failed and when. (Your turns were already saved as they happened; this adds the errors alongside them.)",
    "Each conversation is saved to its own file again. A second conversation in the same session no longer gets appended to the first conversation's file.",
    "More ways to start a conversation. Five new conversation starters were added, and when you have \"Suggestions per category\" set to 2 (eight cards), Start conversation now fills all eight cards with different openers.",
    "Your own statements go straight into the transcript. When you pick a response, type your own words, or tap an Express phrase, it is added to the conversation right after it has been spoken, instead of appearing first as a faint \"about to say\" preview line. That preview line is now only used for the app's place-holding phrases.",
    "\"Repeat what I said\", \"Hold on\", and \"Ask them to repeat\" now appear in the transcript. Anything the app says out loud for you is now part of the written conversation.",
    "Saying goodbye is quicker. After you pick a wind-down or closing line, the closing options (including \"Bye!\") stay on the cards so you can sign off without waiting for the other person to reply first.",
    "\"In my own words\" while you hold the floor now suggests statements to steer the conversation. If you've just spoken and it's your turn to lead, type where you'd like things to go and tap Reframe — the app offers statements that take the conversation there, instead of replies to a question.",
    "Fixed-purpose buttons show an icon. Buttons whose job never changes (like \"In my own words\") now show a clear icon with a tooltip, matching the rest of the control buttons."
  ],
  "0.5.75": [
    "The conversation area turns faintly red if the app hits a problem. If something goes wrong while getting responses, the conversation box gets a soft red tint — a quiet heads-up that a hiccup happened and things may act oddly for a moment (and worth mentioning if you report it). It clears on its own the next time responses come through normally, or when you start or end a conversation."
  ],
  "0.5.73": [
    "Error reports now include the conversation. The error log groups errors by the conversation they happened in (newest first), and Copy puts a full report on the clipboard — each conversation's transcript together with its errors — so you can send the whole picture, not just the error message."
  ],
  "0.5.72": [
    "The app now keeps an error log you can look at. When something goes wrong — most importantly when the AI doesn't return any response options — it's recorded with a timestamp and the conversation it happened in, so a problem from a live demo leaves a trace. View it in Settings → About → Error log (with Copy and Clear); it's also saved as errors.log in your data folder.",
    "You now see why response options didn't appear. If a generation request fails, the response area shows the reason and a Try again button instead of just sitting empty."
  ],
  "0.5.71": [
    "Word prediction: tap the box to accept a suggestion, not space. The suggested word completion is now taken only when you tap anywhere in the typing box — typing a space, comma, period or Enter no longer accepts it. This fixes cases like typing \"Yes\" and ending up with \"Yesterday\" when you only wanted \"Yes\" followed by a space (which could happen without you even seeing the box)."
  ],
  "0.5.70": [
    "The on-screen keyboard now stays put when you open \"In my own words.\" On the tablet the keyboard could still fail to appear (or vanish immediately) when the typing box opened — especially right after using an Express Panel phrase. It now stays up the whole time the typing box is open, in both the side and bottom layouts.",
    "A \"Reload the app\" button in Settings → About. Forces a fresh reload to pick up the latest version — the same as a hard refresh, but without needing to attach a keyboard to press Ctrl+Shift+R.",
    "\"In my own words\" buttons are now a single row in the side layout too. Speak, Reframe and Cancel sit in one horizontal row in both the side and bottom layouts (previously Speak and Reframe were stacked in the side layout)."
  ],
  "0.5.69": [
    "Conversations you start yourself are now saved. When you opened a conversation with an opener or an Express Panel phrase, that first thing you said wasn't being recorded — and if the whole conversation was just you speaking (no partner captured), nothing was saved to your data folder at all. Now the conversation is recorded from your very first words.",
    "The keyboard now always appears when you open \"In my own words.\" In some situations — especially right after using an Express Panel phrase — the typing box could open without the on-screen keyboard showing. It now comes up reliably.",
    "The \"In my own words\" buttons now line up with the response cards. Speak and Reframe sit exactly over the response-card area and Cancel over the \"New 4\" button, so a single keyguard fits both the response cards and the typing buttons — in both the side and bottom layouts."
  ],
  "0.5.68": [
    "The \"What's new\" notice is easier to read — it fills the transcript area, drops the header line, and moves the Close button up next to the title, so more of the space is given to the list of changes."
  ],
  "0.5.67": [
    "The \"What's new\" notice now appears in the transcript area (rather than centered on the screen), so it stays clear of a keyguard. Press Start to see it, then tap \"Got it\" to begin."
  ],
  "0.5.66": [
    "The \"What's new\" notice now appears right after you press Start, instead of on the opening screen. It stays up until you tap \"Got it\", so you can read it at your own pace."
  ],
  "0.5.65": [
    "The temporary welcome line beneath the Start button has been removed.",
    "The \"What's new\" notice now stays on screen until you dismiss it. It no longer disappears on its own when the app finishes updating — read it at your own pace, then tap \"Got it\" (or just press Start)."
  ],
  "0.5.64": [
    "A short welcome line now appears beneath the Start button on the opening screen."
  ],
  "0.5.62": [
    "See what's new after an update. When the app updates itself to a newer version, it now shows a short \"What's new\" summary of the features and fixes you've just received, so you always know what changed. You can also reopen it any time from Settings → About → \"See what's new in this version\"."
  ],
  "0.5.61": [
    "Cleaner About Me pages. Removed the redundant back button from the bottom of the About Me question pages; use the \"‹ Back to topics\" link at the top."
  ],
  "0.5.60": [
    "\"Prefer not to say\" no longer erases your answer. Marking a question as \"Prefer not to say\" now keeps whatever you had already entered, hidden from the AI, and an Undo brings your answer back. Previously it could discard an answer you had saved.",
    "Clearer buttons in About Me. The button that returns to the topic list is now labeled \"‹ Back to topics\", so it's no longer confused with the Done button that closes About Me.",
    "Simpler setting names. \"Minimum gap\" is now Minimum spacing, \"Optional Responses silence period\" is now Silence period, and the two \"Placeholder Statement Delay\" settings are now Initial placeholder delay and Subsequent placeholder delay."
  ],
  "0.5.59": [
    "\"Don't save this conversation.\" A new button on the command bar lets you keep the current conversation from being written to your data folder — useful for a private exchange you don't want stored. You can also set this as the default for every conversation in Settings → Conversation.",
    "Adjust text sizes. A new Text Size tab in Settings lets you set the size of the response cards, the transcript, the \"In my own words\" box, and the Express Panel buttons independently.",
    "Placeholders no longer talk over a returning partner. If the other person pauses and then keeps speaking, any \"still thinking\" placeholder that was about to play is now canceled so it doesn't speak over them."
  ]
};
// @@RELEASE_NOTES_END@@

// --- semver comparison (major.minor.patch) -----------------------------------
// Returns -1 if a < b, 0 if equal, 1 if a > b. Tolerates missing parts and a
// leading "v". Non-numeric parts are treated as 0.
export function compareVersions(a, b) {
    const parse = (v) => String(v).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
    const pa = parse(a);
    const pb = parse(b);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
        const da = pa[i] || 0;
        const db = pb[i] || 0;
        if (da < db) return -1;
        if (da > db) return 1;
    }
    return 0;
}

// --- platform scoping (Ken, Aug 1 2026) --------------------------------------
// A change that only affects one kind of device should not be announced to
// everyone: an iPad user reading about a data folder they do not have learns
// nothing, and the reverse wastes the one screen we get after an update. A note
// is either for everyone (a bare string, the common case) or scoped to one
// platform ({ for: 'ipad' | 'computer', note }).
//
// When the range DID contain notes for the other platform, we say so in one
// plain line rather than silently dropping them — the user should know the
// update was not empty for other people. Never in engine words: the reader is a
// user or a supporter, and "WebKit" means nothing to them.
export const PLATFORMS = { IPAD: 'ipad', COMPUTER: 'computer', ANDROID: 'android' };

// One line naming the OTHER kinds of device, so nobody is left thinking an update was
// empty. Written per platform rather than assembled from a list, because "a Windows
// tablet, Chromebook or Mac" is how a person says it and no amount of joining
// produces that. With three platforms each line names the two it is not.
const OTHER_PLATFORM_NOTE = {
    computer: 'There were also improvements for people using Conversant AAC on an iPad or iPhone, '
        + 'or on an Android phone or tablet.',
    ipad: 'There were also improvements for people using Conversant AAC on a Windows '
        + 'tablet, Chromebook or Mac, or on an Android phone or tablet.',
    android: 'There were also improvements for people using Conversant AAC on a Windows '
        + 'tablet, Chromebook or Mac, or on an iPad or iPhone.',
};

const noteText = (n) => (typeof n === 'string' ? n : (n && n.note) || '');
const noteScope = (n) => (typeof n === 'string' ? 'all' : (n && n.for) || 'all');

// Flat combined list (Ken's choice) of every note for versions newer than
// `sinceVersion` and no newer than `currentVersion`, ordered newest-version-first
// so the most recent changes read at the top.
//
// `platform` is PLATFORMS.IPAD or PLATFORMS.COMPUTER. Omitting it returns every
// note regardless of scope, which is what the generator's own checks and any
// caller that just wants "was there anything at all" should use.
export function collectWhatsNew(sinceVersion, currentVersion, platform) {
    const inRange = Object.keys(RELEASE_NOTES)
        .filter((v) => compareVersions(v, sinceVersion) > 0 && compareVersions(v, currentVersion) <= 0)
        .sort((a, b) => compareVersions(b, a))                 // newest version first
        .flatMap((v) => (RELEASE_NOTES[v] || []).filter(Boolean));

    if (!platform) return inRange.map(noteText).filter(Boolean);

    const mine = [];
    let sawOther = false;
    for (const n of inRange) {
        const scope = noteScope(n);
        if (scope === 'all' || scope === platform) {
            const t = noteText(n);
            if (t) mine.push(t);
        } else {
            sawOther = true;
        }
    }
    // Only worth a line if there is something of their own to read it beside; a
    // panel consisting solely of "other people got improvements" is not an
    // announcement, it is a shrug.
    if (sawOther && mine.length && OTHER_PLATFORM_NOTE[platform]) {
        mine.push(OTHER_PLATFORM_NOTE[platform]);
    }
    return mine;
}

// Which set of notes this device should see. Deliberately a CAPABILITY test, not
// a user-agent one: iPadOS Safari reports itself as a Mac, so a UA check gets
// this exactly backwards. The folder picker is the same signal Settings already
// uses to decide whether to offer "Choose Folder", and it divides the two
// configurations precisely.
//
// Known edge, and it is the same one the Architecture Overview flags as
// unmeasured: a Mac running Safari would be classified as an iPad here. It would
// see the iPad notes, which is the better of the two wrong answers — a Mac
// without a folder picker has more in common with an iPad than with Chrome.
export function currentPlatform() {
    // ⚠ ANDROID IS ASKED FIRST, and it is the one case that must NOT be decided by the
    // folder picker: Android HAS one, so the capability test below would file it as a
    // computer - which is how Android users were reading notes about "your computer"
    // until Android became a supported platform (August 31 2026).
    //
    // This is the deliberate exception to the capability-not-user-agent rule stated
    // below, and it is safe for the reason that rule exists: that rule guards against
    // iPadOS Safari, which lies about being a Mac. Android does not lie - it says
    // "Android" - so there is nothing here to get backwards.
    if (platform.isAndroid()) return PLATFORMS.ANDROID;
    return storage.supportsUserChosenFolder() ? PLATFORMS.COMPUTER : PLATFORMS.IPAD;
}

// The notes to announce for this version, or [] if there's nothing to show. Also
// handles the silent baseline: a run with no prior record (brand-new user, OR the
// first version to ship this feature) just records the current version — the version
// that INTRODUCES the notice cannot announce itself. Does NOT render anything.
export function pending(currentVersion) {
    const seen = storage.loadLastSeenVersion();
    if (seen == null) {
        storage.saveLastSeenVersion(currentVersion);       // baseline, no notice
        return [];
    }
    if (compareVersions(seen, currentVersion) >= 0) return []; // already current
    return collectWhatsNew(seen, currentVersion, currentPlatform());
}

// Render the announcement as a card INSIDE the pre-start block — i.e. within the
// Transcript control's footprint, a keyguard opening, so nothing (including "Got it")
// is obscured (Ken, July 4 2026, Spatial Stability). Called after the user presses
// Start; the app has already re-rendered itself post-update, so the transcript's
// location is known. `onDismiss` runs after "Got it" (which also records the version
// as seen — deferred to that explicit acknowledgment, never at render time).
export function renderPanel(currentVersion, notes, onDismiss) {
    const panel = document.getElementById('whatsNewPanel');
    if (!panel) return;
    panel.textContent = '';

    // Defensive: never draw an empty card (title + Close but no notes). If there's
    // nothing to announce, record the version as seen and hand straight off to the
    // caller's dismiss (which enters the conversation) so the user is never left
    // staring at a contentless card that greys the command bar behind it.
    const items = (notes || []).map((n) => String(n).trim()).filter(Boolean);
    if (!items.length) {
        markSeen(currentVersion);
        panel.hidden = true;
        if (onDismiss) onDismiss();
        return;
    }

    // Header row: title on the left, Close on the right (saves the vertical space a
    // bottom button row would take — Ken). No decorative graphic.
    const head = document.createElement('div');
    head.className = 'whatsnew-head';
    const h = document.createElement('h2');
    h.className = 'whatsnew-title';
    h.textContent = "What's new in Conversant AAC";
    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'whatsnew-ok';
    okBtn.textContent = 'Close';
    head.append(h, okBtn);

    const list = document.createElement('ul');
    list.className = 'whatsnew-list';
    // Named, and the notes are the Close button's description, so a screen reader
    // reads them rather than only "Close, button" (CR-122).
    h.id = 'whatsNewTitle';
    list.id = 'whatsNewList';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-labelledby', h.id);
    okBtn.setAttribute('aria-describedby', list.id);
    for (const note of items) {
        const li = document.createElement('li');
        li.textContent = note;
        list.appendChild(li);
    }

    let settled = false;
    okBtn.addEventListener('click', () => {
        if (settled) return;
        settled = true;
        markSeen(currentVersion);
        panel.hidden = true;
        panel.textContent = '';
        if (onDismiss) onDismiss();
    });

    panel.append(head, list);
    panel.hidden = false;
    okBtn.focus();
}

// Record that the user has seen the current version's announcement, so it won't
// reappear on the next launch. Called only when the user taps "Got it" — deferred to
// that explicit acknowledgment, never at render time (so nothing marks it seen early).
export function markSeen(currentVersion) {
    storage.saveLastSeenVersion(currentVersion);
}
