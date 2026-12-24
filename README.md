# Fuh You Dev Tycoon

[Hop on the bus](https://kaushrajesh.com/fuhdev/)

Four friends, one 22 Illini, zero indoor voices. Get Dev to look up from his phone before the next stop.

## Play

- Tap the bus, hit **Space**, or press **Yell**. Hold to build **Lung Overcharge**. Release in the green zone for a mega echo.
- Watch the ring bounce off the rear window. Tap as it reaches the front seats and turns green to chain 2×, 3× and 5× echoes. Extra taps still earn Aura.
- Pull the glowing cord for 20 seconds of 7× Aura. Tap the Green Street crowd for a payout and 12 seconds of 5× clicks. When the driver looks back, stay quiet for 1.5 seconds to earn 15% of your bank or 30 yells, whichever pays more.
- Spend Aura in the shop. Five, fifteen and thirty copies of an item unlock doubling upgrades. Break Dev’s composure for a jackpot.
- Transfer through five routes for 4× permanent earnings per transfer. Each new line lets you stamp one of two permanent perks. Your ride’s Aura, equipment and upgrades reset. Your stamps, lifetime stats and achievements stay.
- Open **Shop → Stats** to track 18 achievements. Each one adds 4% to **Bus Hype** for up to 72% more Aura on yells and passive earnings. The bonuses add together and multiply your Transit Clout. The generator milestones count all passive items owned in a single ride.
- Switch cameras with **1–4**. Watch the campus landmarks in Side Cutaway or check the driver's expression in the aisle mirror. The LED and route badge follow the same eight stops. Use the mixer to set voice, effects and beat levels independently.

The dB scale represents in-game loudness. Playback has a separate volume limit. Speech uses the browser’s installed voices. Sound effects work independently of speech. Your ride saves in this browser and earns up to eight hours of offline Aura. Existing v1 and v2 saves carry over automatically, including achievements earned from recorded stats. Generator records start with the gear on your current bus.

To move a ride between browsers, choose **Shop → Stats → Export save** and copy the selected text. On the other device choose **Import save**, paste it, and review the route and Aura before confirming. Import replaces the current ride.

## Local play

Use Node 24 and run `npm ci` followed by `npm run dev`. WebGL 2 is required.

## Verification

Run `npm run typecheck`, `npm test` and `npm run build`. Install the matching browsers with `npx playwright install chromium webkit` before running `npm run qa` against the production build.

The browser run checks the aisle, Dev Cam, cutaway and rainy night at 1440 × 900 with a 2× display scale. Run it without other browser benchmarks competing for the display. Each view records 360 consecutive animation intervals. To reduce sensitivity to WebKit timestamp jitter, QA divides 240,000 by the median elapsed milliseconds of all 121 overlapping 240-interval spans. It fails below 60 FPS before rounding or if any single interval reaches 25 ms. Reports include the full span range, median, p95 and longest frame.

QA also checks desktop and 390 × 844 portrait control placement, stop sounds, echo pitch, hold gestures, transfers, events and save imports. Captures and timing reports stay in `/tmp/fuhdev-v3-qa/`.

The Pages workflow publishes the relative-path build from `main`. It can be served from a subdirectory or a domain root.
