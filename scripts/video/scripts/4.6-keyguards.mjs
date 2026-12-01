// How-to video 4.6: keyguards.
//
// STAGED: the Keyguard Design tab, shown without saving a design. Rewritten November
// 27 2026 for Your tablet and Save keyguard design, and December 1 2026 for Ken's four
// steps: set up the screen, set the spacing to at least the minimums (larger gives more
// hand rest), save the design, send it with the case opening's measurements.
// Button spacing moved to this tab ("Gaps between buttons") the same day.
//
// The filmed screen is not a real tablet, so no tablet on the list matches it. The
// video therefore starts with a card measurement already saved, as a user with an
// unlisted device would have: it fits a 12-inch 1920 x 1080 screen (0.1385 mm a screen
// pixel) at the 1.5 pixel ratio the renderer films at (render-video.mjs VIEW). With
// it, the readings show millimeters and "Save keyguard design" is available. A small
// screen edge margin makes the first reading something other than 0.

import { settingsTab, section } from '../helpers.mjs';

export default {
  id: '4.6-keyguards',
  title: 'Keyguards',
  // The spacing already meets the minimums the narrator names (about 5 mm of edge
  // margin, 2.3 mm of keyboard separation, 2 mm of button spacing), so the screen
  // agrees with what is said. gapDefaultMm marks a current install; without it the
  // app treats the video as an older install and draws no gaps.
  settings: {
    screenScale: { kind: 'card', mmPerCssPx: 0.1385 * 1.5, dpr: 1.5 },
    appMarginPos: 60,
    dockSepPos: 20,
    buttonGapMm: 2,
    gapDefaultMm: 2,
  },
  trouble: [
    "The keyguard's holes don't line up? The layout has changed since the design was saved, or Conversant was not filling the screen. Save the design again, and have the keyguard remade.",
  ],
  steps: [
    { speaker: 'narrator', highlight: '#expressPanel',
      say: "A keyguard is a plastic cover with a hole over each button, so a finger lands on the button it meant. Conversant keeps every button in a fixed place so a keyguard can fit it." },
    { speaker: 'narrator',
      page: "First, set up the screen: where the keyboard sits and its layout, how the response options are arranged, and how big each area is. Changing any of it later moves the openings.",
      say: "First, set up the screen the way you want it: where the keyboard sits and its layout, how the response options are arranged, and how big each area is. Changing any of it later moves the openings, and the keyguard would have to be remade." },
    { speaker: 'narrator', highlight: '#settingsBtn', press: true,
      say: "Then open Settings," },
    { speaker: 'narrator', waitFor: '#settingsDialog[open]', highlight: settingsTab('keyguard'), press: true,
      say: "and Keyguard Design." },
    { speaker: 'narrator', highlight: section('Your tablet'), press: true,
      say: "Open Your tablet," },
    { speaker: 'narrator', waitFor: '#tabletSelect', highlight: '#tabletSelect',
      page: "In Settings, Keyguard Design, Your tablet, choose your tablet, so the spacing shows millimeters. If it isn't listed, measure the screen with a credit card.",
      say: "and choose your tablet from the list, so the spacing settings show millimeters. If it isn't there, choose the last item and measure the screen with a credit card." },
    { speaker: 'narrator', highlight: section('Spacing'), press: true,
      say: "Next, open Spacing." },
    { speaker: 'narrator', waitFor: '#appMarginSlider', highlight: '[data-help="keyguardSpacing"] .setting-hint',
      page: "Set each spacing to at least the smallest value a keyguard needs: a screen edge margin that, with the gap between the case opening and the screen, comes to 7 mm, and 2 mm of keyboard separation.",
      say: "A keyguard needs some room. Set the screen edge margin so that, added to the gap between your case's opening and the edge of the screen, it comes to at least 7 millimeters. Set keyboard separation to at least 2 millimeters." },
    { speaker: 'narrator', highlight: section('Gaps between buttons'), press: true,
      say: "Then open Gaps between buttons," },
    { speaker: 'narrator', highlight: section('Button spacing'), press: true,
      say: "and Button spacing." },
    { speaker: 'narrator', waitFor: '#buttonGapSlider', highlight: '#buttonGapSlider',
      page: "Button spacing should be at least 2 mm. It's the width of the bars between the keyguard's openings. Larger values everywhere give more surface to rest your hands on.",
      say: "Button spacing should be at least 2 millimeters. It's the width of the bars between the keyguard's openings. Larger values give the keyguard more surface to rest your hands on." },
    { speaker: 'narrator', highlight: '#saveKeyguardDesignBtn',
      page: "With Conversant filling the screen, Save keyguard design saves a file the Volksswitch keyguard designer opens directly.",
      say: "Make sure Conversant fills the screen, then tap Save keyguard design. It saves a file the Volksswitch keyguard designer opens directly." },
    { speaker: 'narrator',
      page: "Send the file to whoever will design and 3D-print your keyguard, with the height, width and corner radius of your case's opening. A screenshot of Conversant on your tablet and a link to the case help too.",
      say: "Send the file to whoever will design and 3D-print your keyguard, with the height, width and corner radius of the opening in your tablet's case. A screenshot of Conversant running on your tablet, and a link to where the case can be bought, help too. {next}" },
  ],
};
