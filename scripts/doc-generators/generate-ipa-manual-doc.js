/* Generates docPath("Conversant AAC IPA Pronunciation Manual.docx") - how each paid
 * voice service accepts a pronunciation written in the International Phonetic Alphabet,
 * and what the device's own voices do with one.
 *
 * WHY THIS EXISTS. On November 30 2026 Ken read that all four paid speech services
 * accept IPA and asked for a manual on invoking it in each, plus an investigation of
 * the on-device voices. CLAUDE.md had recorded (September 4 2026, from documentation)
 * that Deepgram "offers nothing at all". That was out of date: Aura-2 gained an inline
 * pronunciation form. So every claim in this document was MEASURED, by
 * scripts/ipa-pronunciation-probe.mjs, rather than copied from a page.
 *
 * ⚠ THE TEST SUBSTITUTES A DIFFERENT REAL WORD ("tomato" spoken with the IPA of
 * "potato"), which is what makes a speech-to-text round trip a fair judge. A respelling
 * of the same word cannot be checked that way, because the recognizer snaps back to the
 * real word. Keep that design if the probe is extended.
 *
 * ⚠ NOTHING IN THIS DOCUMENT IS BUILT. The app still uses respelling only. Section 11
 * lists the questions a build would have to answer; it decides none of them.
 *
 * Run: node generate-ipa-manual-doc.js
 */
const { docPath } = require('./doc-paths');
const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        Header, Footer, AlignmentType, LevelFormat,
        HeadingLevel, BorderStyle, WidthType, ShadingType,
        PageNumber } = require('docx');

const PAGE_W = 12240;
const MARGIN = 1440;
const BS = '\\';
// Prose gets the curly apostrophe the house style uses; examples keep what you would type.
const curl = (t) => String(t).replace(/'/g, '’');

const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border,
                  insideHorizontal: border, insideVertical: border };
const cellMargins = { top: 80, bottom: 80, left: 120, right: 120 };

function heading1(text) {
    return new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, children: [new TextRun(curl(text))] });
}
function heading2(text) {
    return new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, children: [new TextRun(curl(text))] });
}
function para(text, opts = {}) {
    return new Paragraph({ spacing: { before: 0, after: opts.after ?? 160 },
        children: [new TextRun({ text: curl(text), ...opts.run })] });
}
function lead(label, text) {
    return new Paragraph({ spacing: { before: 0, after: 160 },
        children: [new TextRun({ text: curl(label), bold: true }), new TextRun(curl(text))] });
}
function bullet(label, text) {
    const children = text === undefined ? [new TextRun(curl(label))]
        : [new TextRun({ text: curl(label), bold: true }), new TextRun(curl(text))];
    return new Paragraph({ numbering: { reference: "bullets", level: 0 },
        spacing: { before: 0, after: 100 }, children });
}
// An example the reader would type, in a fixed-width font so every symbol is visible.
function example(text) {
    return new Paragraph({ spacing: { before: 0, after: 160 }, indent: { left: 360 },
        children: [new TextRun({ text, font: "Courier New" })] });
}
function emptyPara() { return new Paragraph({ children: [] }); }

function simpleTable(headers, rows, widths) {
    const headerCell = (text, w) => new TableCell({
        width: { size: w, type: WidthType.DXA },
        shading: { type: ShadingType.CLEAR, fill: "D5E8F0" }, margins: cellMargins,
        children: [new Paragraph({ spacing: { before: 0, after: 0 }, keepNext: true,
            children: [new TextRun({ text: curl(text), bold: true })] })] });
    const bodyCell = (cell, w) => {
        const isObj = typeof cell === 'object' && cell !== null;
        const text = isObj ? cell.text : cell;
        return new TableCell({ width: { size: w, type: WidthType.DXA }, margins: cellMargins,
            children: [new Paragraph({ spacing: { before: 0, after: 0 },
                children: [new TextRun({ text: isObj && cell.code ? text : curl(text), bold: isObj && !!cell.bold,
                    font: isObj && cell.code ? "Courier New" : undefined })] })] });
    };
    return new Table({ width: { size: 9360, type: WidthType.DXA }, borders,
        rows: [
            new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => headerCell(h, widths[i])) }),
            ...rows.map(r => new TableRow({ cantSplit: true, children: r.map((c, i) => bodyCell(c, widths[i])) })),
        ] });
}

const dgExample = `I would like a ${BS}{"word": "tomato", "pronounce": "pətˈeɪtoʊ"${BS}}, please.`;

const doc = new Document({
    styles: {
        default: { document: { run: { font: "Arial", size: 22 } } },
        paragraphStyles: [
            { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
                run: { size: 30, bold: true, font: "Arial", color: "1F4E79" },
                paragraph: { spacing: { before: 320, after: 180 }, outlineLevel: 0, keepNext: true } },
            { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
                run: { size: 26, bold: true, font: "Arial", color: "1F4E79" },
                paragraph: { spacing: { before: 220, after: 140 }, outlineLevel: 1, keepNext: true } },
        ]
    },
    numbering: { config: [
        { reference: "bullets",
            levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
                style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ] },
    sections: [{
        properties: { page: { size: { width: PAGE_W, height: 15840 },
            margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN } } },
        headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: "Conversant AAC — IPA Pronunciation Manual", italics: true, color: "808080", size: 18, font: "Arial" })] })] }) },
        footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
            children: [
                new TextRun({ text: "Volksswitch.org  |  November 2026  |  For internal use  |  Page ", size: 18, font: "Arial", color: "808080" }),
                new TextRun({ children: [PageNumber.CURRENT], size: 18, font: "Arial", color: "808080" }),
                new TextRun({ text: " of ", size: 18, font: "Arial", color: "808080" }),
                new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, font: "Arial", color: "808080" }),
            ] })] }) },
        children: [
            new Paragraph({ spacing: { before: 0, after: 60 },
                children: [new TextRun({ text: "Conversant AAC", bold: true, size: 44, color: "1F4E79" })] }),
            new Paragraph({ spacing: { before: 0, after: 60 },
                children: [new TextRun({ text: "IPA Pronunciation Manual", bold: true, size: 32, color: "444444" })] }),
            new Paragraph({ spacing: { before: 0, after: 80 },
                children: [new TextRun({ text: "How each voice service takes a pronunciation written in the International Phonetic Alphabet, and what the device’s own voices do with one", italics: true, size: 24, color: "555555" })] }),
            new Paragraph({ spacing: { before: 0, after: 320 },
                children: [new TextRun({ text: "Kenneth R. Hackbarth  |  Volksswitch.org  |  November 2026  |  Last updated November 30, 2026", size: 20, color: "808080" })] }),

            // ===== 1 =====
            heading1("1. What This Is For"),
            para("A voice gets a name wrong when it has to guess the sounds from the spelling. Today Conversant fixes that by respelling: the user types “Shiv-awn” in the “How to say it” box, and the voice reads the respelling instead of the name. That works with every voice, because the voice never knows it happened."),
            para("The International Phonetic Alphabet (IPA) is the other way. It writes the exact sounds, one symbol per sound, so nothing is left to guess. “Siobhan” is ʃɪˈvɔːn, and a voice that accepts IPA will say those sounds and no others."),
            para("Each paid service accepts IPA, but each one wants it handed over differently. This manual shows how, for each service, and what happens on the device's own voices. Nothing here is in the app yet. It's the reference for deciding whether to build it."),
            lead("Everything in this manual was tested. ",
                "On November 30, 2026 we sent every form described here to the real services with real keys, and checked the result. Section 3 explains how. Where something comes only from a service's own documentation and wasn't tested, the text says so."),

            // ===== 2 =====
            heading1("2. The Short Answer"),
            simpleTable(
                ["Voice", "Does IPA work?", "How you give it", "If the IPA has a mistake"],
                [
                    [{ text: "Azure", bold: true }, "Yes, on every voice tested", "A tag around the word, inside the instructions Conversant already sends", "The whole sentence is refused. Conversant would fall back to the device's voice"],
                    [{ text: "Google Cloud", bold: true }, "Yes, on both voice families tested", "A tag around the word, or a separate list of words and their sounds", "The tag is ignored and the word is read as written"],
                    [{ text: "Deepgram", bold: true }, "Yes, English and Spanish", "A short note written into the sentence itself", "The voice makes its best guess and sends back a warning"],
                    [{ text: "ElevenLabs", bold: true }, "Only on some models, and NOT on the one Conversant uses", "Depends on the model: slashes around the IPA, or a tag", "Garbled, with no warning. On the wrong model the word disappears"],
                    [{ text: "The device's own voice", bold: true }, "On one device of six: an iPad on iPadOS 27", "A tag inside an SSML document. Most devices ignore it, and some read it aloud", "Not tested. On Windows, a Mac and a Chromebook the tag's words can be read out loud"],
                    [{ text: "Downloaded on-device voice", bold: true }, "Yes, if the app hands it the sounds directly", "Only by changing how the app calls it", "Not tested"],
                ], [1700, 2100, 2780, 2780]),
            emptyPara(),
            lead("The finding that matters most for Conversant: ",
                "ElevenLabs only takes IPA on its v3, v4 and Flash v2 models. Conversant uses Multilingual v2, and on that model a tag makes the word vanish: “We saw a cat in the yard” came out as “We saw a in the yard.”"),

            // ===== 3 =====
            heading1("3. How We Tested It"),
            para("We asked each service to say “I would like a tomato, please” while giving it the IPA for “potato”, and “We saw a cat in the yard” with the IPA for “dog”. Then we ran each recording through Deepgram's transcription and read what came back."),
            bullet("“Potato” or “dog” came back: ", "the service used the IPA."),
            bullet("“Tomato” or “cat” came back: ", "the service ignored the IPA and read the word."),
            bullet("The tag's own words came back: ", "the service read the markup aloud."),
            para("Swapping in a different real word makes this a fair test. A transcription service tends to hear the word it expects, so it can't confirm that a name sounded right. It can tell potato from tomato."),
            para("Every form was run twice, with the plain sentence alongside as a check. All 76 recordings agreed with each other. The recordings are kept on the project computer in Reports\\ipa-probe-2026-11-30, and the test can be run again with scripts\\ipa-pronunciation-probe.mjs. One run costs a few cents."),

            // ===== 4 =====
            heading1("4. Writing IPA That Works"),
            para("The services agree on most of the alphabet and disagree on a few details. These rules keep you out of trouble on all four."),
            bullet("Use the real stress mark. ", "Primary stress is ˈ and secondary stress is ˌ. An ordinary apostrophe looks the same and isn't the same character."),
            bullet("No spaces inside a word. ", "Azure refuses IPA that contains a space."),
            bullet("Use ɹ for the English r. ", "Plain r means a rolled r in IPA."),
            bullet("Write the sounds, not the letters. ", "“Kitten” is ˈkɪtən. Google asks for one vowel in every syllable."),
            bullet("Start from a dictionary. ", "Most online dictionaries show IPA for a word, and Wiktionary shows it for many names. Copy it rather than building it from scratch."),
            heading2("Where the stress mark goes"),
            simpleTable(
                ["Service", "Where the stress mark goes", "Example for potato"],
                [
                    ["Azure", "Before the stressed syllable. Its documentation says to mark every syllable with a period when you do this", { text: "pə.ˈteɪ.toʊ", code: true }],
                    ["Google Cloud", "At the start of the stressed syllable. Periods between syllables are allowed", { text: "pəˈteɪtoʊ", code: true }],
                    ["Deepgram", "Directly before the vowel, not before the consonant", { text: "pətˈeɪtoʊ", code: true }],
                    ["ElevenLabs", "Before the stressed syllable", { text: "pəˈteɪtoʊ", code: true }],
                ], [1800, 4760, 2800]),
            emptyPara(),
            para("In our test Azure also accepted the form with no periods, and Deepgram accepted a stress mark before the consonant. Deepgram sent back a warning when it did. The rules above are the safe form, not the only form that works."),

            // ===== 5 =====
            heading1("5. Azure"),
            heading2("How you give it"),
            para("Azure is spoken to in SSML, a set of instructions that wraps the text. Conversant already sends SSML to Azure, so IPA is one more tag around the word. The word stays inside the tag as written. Azure uses the IPA in place of it."),
            example('I would like a <phoneme alphabet="ipa" ph="pə.ˈteɪ.toʊ">tomato</phoneme>, please.'),
            heading2("What we found"),
            bullet("Both forms worked: ", "with and without the syllable periods, on the Ava and Jenny voices, every time."),
            bullet("A mistake fails the whole sentence. ", "With a symbol that isn't IPA, Azure refused the request outright and said nothing. In Conversant that refusal would make the app say the sentence in the device's voice instead, because that's what the app does whenever a paid voice fails."),
            bullet("Each language has its own set of sounds. ", "A sound that doesn't exist in the voice's language can be refused too."),
            heading2("A word list instead"),
            para("Azure can also read a list of words and their IPA from a file, so every sentence gets the same pronunciations. The catch is that the file has to sit at a public web address that Azure can fetch. Conversant has no web server of its own, so the tag is the better fit."),
            heading2("What Conversant would need"),
            para("Little. The app already builds the SSML for Azure, so it would put the tag around each name it has IPA for."),

            // ===== 6 =====
            heading1("6. Google Cloud"),
            heading2("How you give it"),
            para("Google offers two ways, and both worked."),
            lead("A tag in SSML. ", "The same tag as Azure, inside Google's SSML:"),
            example('<speak>I would like a <phoneme alphabet="ipa" ph="pəˈteɪtoʊ">tomato</phoneme>, please.</speak>'),
            lead("A list of words beside the text. ", "The request carries the plain sentence and, separately, each word with its IPA. Nothing in the sentence changes, which makes this the simpler of the two to build:"),
            example('"customPronunciations": { "pronunciations": [ { "phrase": "tomato", "phoneticEncoding": "PHONETIC_ENCODING_IPA", "pronunciation": "pəˈteɪtoʊ" } ] }'),
            heading2("What we found"),
            bullet("Both ways worked on both voice families tested: ", "Neural2 (the voices Conversant lists first) and the newer Chirp 3 HD voices. A developer forum post says the word list doesn't work on Chirp 3 HD. In our test it did."),
            bullet("A mistake is ignored quietly. ", "With a symbol that isn't IPA, Google simply said “tomato”. There was no error and no warning."),
            bullet("SSML counts toward the bill. ", "Google charges for the characters in the tags, not only the words. The word list may avoid this, but Google's pages don't say."),
            bullet("Chirp 3 HD takes SSML only one request at a time, not streaming. ", "Conversant doesn't stream to Google, so this doesn't matter today."),
            heading2("What Conversant would need"),
            para("The app sends Google plain text today. It would either switch to SSML, or add the word list to the request. The word list is the smaller change."),

            // ===== 7 =====
            heading1("7. Deepgram"),
            heading2("How you give it"),
            para("Deepgram's Aura-2 voices take no SSML. Instead, the IPA goes into the sentence as a short note that names the word and gives its sounds. The curly brackets have to be preceded by a backslash, exactly as shown:"),
            example(dgExample),
            heading2("What we found"),
            bullet("It worked every time, ", "both as a single request and over the continuous connection that Conversant uses to speak."),
            bullet("A mistake gets a best guess and a warning. ", "With a symbol that isn't IPA, the voice said something like “petito” or “potty toe”, and sent back a warning naming the bad symbol."),
            bullet("Only the word is billed. ", "Deepgram charges for “tomato” and not for the IPA."),
            bullet("English and Spanish only. ", "Deepgram's documentation says pronunciation control works in those two languages."),
            heading2("Limits from Deepgram's documentation"),
            bullet("Up to 500 pronunciations in one request."),
            bullet("Each IPA spelling up to 128 characters, and no more than ten times as long as the word it replaces."),
            bullet("Up to 2,000 characters of text in one request."),
            heading2("What Conversant would need"),
            para("The app would replace each name in the sentence with the note before sending it. The rest of the Deepgram path stays the same."),

            // ===== 8 =====
            heading1("8. ElevenLabs"),
            heading2("It depends on the model"),
            para("ElevenLabs offers several voice models, and IPA works differently on each. This is the service where getting it wrong costs the most."),
            simpleTable(
                ["Model", "What works", "What we heard"],
                [
                    [{ text: "Multilingual v2 (what Conversant uses)", bold: true }, "Nothing", "With a tag the word vanished. With slashes the voice read the symbols as letters: “a pita tooth”"],
                    ["Flash v2.5", "Nothing", "With a tag the word vanished"],
                    ["Flash v2", "A tag around the word, English only", "“Potato” and “dog”, every time"],
                    ["v3", "IPA between slashes", "“Potato” and “dog”, every time"],
                    ["v4", "IPA between slashes", "“Potato” and “dog”, every time"],
                ], [2900, 2900, 3560]),
            emptyPara(),
            heading2("How you give it"),
            lead("On v3 and v4, ", "the IPA replaces the word, between forward slashes:"),
            example("I would like a /pəˈteɪtoʊ/, please."),
            lead("On Flash v2, ", "the same tag as Azure and Google:"),
            example('I would like a <phoneme alphabet="ipa" ph="pəˈteɪtoʊ">tomato</phoneme>, please.'),
            heading2("What we found"),
            bullet("On the wrong model, the word is lost. ", "A sentence with a name missing is worse than a name said badly, because the user doesn't know it happened."),
            bullet("A mistake is garbled, with no warning. ", "A symbol that isn't IPA produced “pextato” on Flash v2 and “pesto” on v4."),
            bullet("ElevenLabs says v3 gets IPA right about 80 to 90 percent of the time. ", "Our ten tries were all right, which is too few to confirm or deny that."),
            heading2("A stored dictionary instead"),
            para("ElevenLabs can keep a pronunciation dictionary on the user's account, and a request can name up to three of them. Its IPA entries work only on v4, v4 Turbo, v3 and Flash v2. On other models ElevenLabs says it skips them and reads the word normally. We didn't test the dictionary."),
            heading2("What Conversant would need"),
            para("A change of model before anything else. Moving to v3 or v4 changes the voice's sound, speed and price, none of which we measured here. Flash v2 takes IPA but only in English. Until the model changes, Conversant must never send IPA to ElevenLabs."),

            // ===== 9 =====
            heading1("9. The Device's Own Voice"),
            para("This is the free voice that comes with the device, chosen as “This device” in Settings. The short answer: on five of the six devices we tried, it can't use IPA, and on three of them markup sent to it is read out loud."),
            heading2("What we heard on six devices"),
            para("On November 30, 2026 we played the listening page on six devices. Each one heard the same sentence four ways: plain, as a complete SSML document, wrapped in speak tags with no header line, and as a bare tag. The table shows the last three. “Potato” means the IPA was used."),
            simpleTable(
                ["Device", "Browser", "Voice", "Complete SSML document", "Speak tags, no header", "Bare tag"],
                [
                    [{ text: "Windows computer", bold: true }, "Chrome", "Microsoft David", "tomato", "read aloud", "read aloud"],
                    [{ text: "Mac", bold: true }, "Safari 17.6", "Alex", "read aloud", "read aloud", "read aloud"],
                    [{ text: "Chromebook", bold: true }, "Chrome", "Chrome OS US English 1", "read aloud", "read aloud", "read aloud"],
                    [{ text: "Android tablet", bold: true }, "Chrome", "English United Kingdom", "tomato", "tomato", "read aloud"],
                    [{ text: "iPad 9, iPadOS 18", bold: true }, "Safari", "Shelley", "tomato", "tomato", "read aloud"],
                    [{ text: "iPad mini 6, iPadOS 27", bold: true }, "Safari", "Samantha", { text: "potato", bold: true }, { text: "potato", bold: true }, "read aloud"],
                ], [1900, 1300, 1900, 1460, 1400, 1400]),
            emptyPara(),
            bullet("Only one device used the IPA: ", "the iPad mini 6 on iPadOS 27, with the Samantha voice. Its tests 2 and 3 said “potato”."),
            bullet("We don't know yet what made the difference. ", "The two iPads differ in two ways, the iPadOS version and the voice. Samantha on the iPad 9, or Shelley on the iPad mini, would tell which one matters."),
            bullet("The Android tablet and the older iPad understand the tags but ignore the IPA. ", "They take the tags out and say “tomato”."),
            bullet("The Mac and the Chromebook read every form aloud, ", "even the complete document that Chrome on Windows cleans up. The Mac was tested in Safari; Chrome on a Mac wasn't tried."),
            bullet("No form is safe everywhere. ", "A complete document is read aloud on a Mac and a Chromebook. Speak tags without the header are read aloud on those and on Windows. A bare tag is read aloud on all six."),
            heading2("Chrome and Edge"),
            para("Before the listening tests, we read the part of Chrome's own source code that passes text to the device's voice. Edge is built from the same code. Chrome treats markup in one of two ways. The Windows results match it. The Android tablet doesn't, because its voice takes the tags out itself, and the Chromebook doesn't, because speech there takes a different route."),
            bullet("A complete SSML document, starting with its header line: ", "Chrome removes every tag and keeps the words. The voice says “tomato”. The IPA is lost, but nothing goes wrong."),
            bullet("Anything else: ", "Chrome passes the text through. On Windows it turns the angle brackets into spaces first, so the voice reads the tag. We played this on the project computer's own voice and it said “phoneme alphabet equals IPA” before the word."),
            para("We also gave the Windows voice proper SSML directly, outside the browser. It still said “tomato”. Even if Chrome let the tag through, that voice wouldn't use it. Only Windows' older built-in voice was tried this way."),
            heading2("Not yet heard"),
            bullet("Which change made the iPad mini work: ", "the newer iPadOS or the Samantha voice. Other iPad voices on iPadOS 27 haven't been tried either."),
            bullet("Edge's “Online (Natural)” voices: ", "these are Microsoft voices on the internet, not on the device, so they may behave differently."),
            bullet("Chrome on a Mac, and an iPhone: ", "neither has been tried."),
            bullet("Apple's own pronunciation list: ", "Apple's Accessibility settings let a person teach the iPad how to say a word. Whether that list reaches a web app like Conversant isn't known."),
            para("A listening page, prototypes\\ipa-device-voice-test.html, plays the four forms on any device and lets you record what you heard."),
            heading2("Respelling stays"),
            para("Respelling stays. It's the only fix that works on every device's own voice, and it works there today. A web page can't ask the device's voice whether it takes IPA, so the app couldn't tell an iPad that uses it from a Mac that reads it aloud. IPA markup must never reach the device's voice. That matters more than it seems: when a paid voice fails, Conversant says the sentence in the device's voice instead. Any IPA would have to be taken out first."),

            // ===== 10 =====
            heading1("10. The Downloaded On-Device Voice"),
            para("The speech bench can also download a voice called Kokoro that runs on the computer itself. It isn't in Conversant, and the two tablets we measured couldn't run it. We tested it on the project computer."),
            bullet("Text with markup doesn't work. ", "Kokoro reads its input as plain text. A word written in the bracket form some tools use came out as gibberish."),
            bullet("Sounds handed straight to the model do work. ", "Kokoro turns text into IPA itself before it speaks. When we skipped that step and gave it the IPA for the whole sentence, it said “potato”. It worked with standard IPA and with Kokoro's own slightly different symbols."),
            para("Kokoro could use IPA, but only through a change in how the app calls it, not through anything typed into the text."),

            // ===== 11 =====
            heading1("11. Questions Before Building It"),
            para("Nothing here is decided. These are the questions a build would have to answer."),
            bullet("Who writes the IPA? ", "Few users or families read IPA. A speech and language therapist might. A dictionary or the AI could suggest it, and a person would still have to check it by ear."),
            bullet("Where does it live? ", "The obvious home is next to the “How to say it” box, as a second, optional box. Respelling would stay for the device's voice, which can't use IPA on most devices."),
            bullet("What about ElevenLabs? ", "Its current model can't take IPA. The choice is between changing the model and leaving IPA off for ElevenLabs users."),
            bullet("How are mistakes caught? ", "Azure refuses a whole sentence over one bad symbol, and ElevenLabs garbles it silently. The app should check the IPA when it's typed, and the box needs a play button so the person hears the result before relying on it."),
            bullet("What does the fallback say? ", "When a paid voice fails, the device's voice speaks the sentence. It would need the respelling, or the plain name, never the IPA."),

            // ===== 12 =====
            heading1("12. Sources"),
            para("Each service's own documentation, read November 30, 2026:"),
            bullet("Azure: ", "learn.microsoft.com/azure/ai-services/speech-service/speech-synthesis-markup-pronunciation"),
            bullet("Google Cloud: ", "docs.cloud.google.com/text-to-speech/docs/ssml, /chirp3-hd and /phonemes"),
            bullet("Deepgram: ", "developers.deepgram.com/docs/tts-voice-controls"),
            bullet("ElevenLabs: ", "elevenlabs.io/docs/best-practices/prompting/pronunciation and the pronunciation dictionaries guide"),
            bullet("Chrome: ", "content/browser/speech in the Chromium source (tts_win.cc, tts_android.cc, tts_mac.mm, tts_controller_impl.cc)"),
            bullet("Safari: ", "Source/WebCore/platform/cocoa/PlatformSpeechSynthesizerCocoa.mm in the WebKit source"),
            bullet("Kokoro: ", "the kokoro-js package, version 1.2.1"),
        ]
    }]
});

Packer.toBuffer(doc).then((buf) => {
    const out = docPath("Conversant AAC IPA Pronunciation Manual.docx");
    fs.writeFileSync(out, buf);
    console.log("Wrote " + out);
});
