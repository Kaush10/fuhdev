# Fuh You Dev Tycoon

[Hop on the bus](https://kaushrajesh.com/fuhdev/)

Four friends, one 22 Illini, zero indoor voices. Get Dev to look up from his phone before the next stop.

## Play

- Tap the bus, hit **Space**, or press **Yell**. Hold to build **Lung Overcharge**. Release in the green zone for a mega echo.
- Watch the ring bounce off the rear window. Tap as it reaches the front seats and turns green to chain 2×, 3× and 5× echoes. Extra taps still earn Aura.
- In **Aisle POV**, aim at the yellow overhead cord, the pole speaker or the rearview mirror. White corners mark a hit. The cord rings the bell and pays five yells every three seconds. Buy the JBL Clip to double yell income for four seconds every eight seconds. Tap the mirror to start a quiet challenge once every 45 seconds.
- Pull the glowing cord for 20 seconds of 7× Aura. Tap the Green Street crowd for a payout and 12 seconds of 5× clicks. When the driver looks back, stay quiet for 1.5 seconds to earn 15% of your bank or 30 yells, whichever pays more.
- Spend Aura in the shop. Five, fifteen and thirty copies of an item unlock doubling upgrades. Break Dev’s composure for a jackpot.
- Transfer through five routes for 4× permanent earnings per transfer. Each new line lets you stamp one of two permanent perks. Your ride’s Aura, equipment and upgrades reset. Your stamps, lifetime stats and achievements stay.
- Open **Shop → Stats** to track 18 achievements. Each one adds 4% to **Bus Hype** for up to 72% more Aura on yells and passive earnings. The bonuses add together and multiply your Transit Clout. The generator milestones count all passive items owned in a single ride.
- Each stop fills one segment under the route badge. When the doors open at Campus Town, **Full-Bus Encore** doubles timed echoes to 4×, 6× and 10× for ten seconds. Crack Dev during the finale for a gold shockwave. The next lap starts automatically.
- Press **P** or tap the camera icon to download a HUD-free pixel Postcard as a PNG. Switch cameras with **1–4**. With reduced motion enabled, the camera cuts directly to the new view. Watch the campus landmarks in Side Cutaway or check the driver's expression in the aisle mirror. The LED and route badge follow the same eight stops. Use the mixer to set voice, effects and beat levels independently.

The dB scale represents in-game loudness. Playback has a separate volume limit. Four recorded calls rotate through the front seats. Each says “Fuh you Dave!” The doors soften the cabin echo while open. Voice, effects and beat have separate volume controls. Your ride saves in this browser and earns up to eight hours of offline Aura. Existing v1, v2 and v3 saves carry over automatically, including achievements earned from recorded stats. The ride remembers your position on the loop. Time away counts down temporary boosts without skipping stops.

To move a ride between browsers, choose **Shop → Stats → Export save** and copy the selected text. On the other device choose **Import save**, paste it, and review the route and Aura before confirming. Import replaces the current ride.

## Local play

Use Node 24 and run `npm ci` followed by `npm run dev`. WebGL 2 is required.

## Verification

Run `npm run typecheck`, `npm test` and `npm run build`. Install the matching browsers with `npx playwright install chromium webkit` before running `npm run qa` against the production build.

The browser run checks Aisle POV, Dev Cam, Side Cutaway, Hype Orbit and a separate rainy night ride at 1440 × 900 with a 2× display scale. Run it without other browser benchmarks competing for the display. Each view records 360 consecutive animation intervals. To reduce sensitivity to WebKit timestamp jitter, QA divides 240,000 by the median elapsed milliseconds of all 121 overlapping 240-interval spans. It fails below 60 FPS before rounding or if any single interval reaches 25 ms. Reports include the full span range, median, p95 and longest frame.

QA also checks desktop and 390 × 844 portrait control placement, stop sounds, voice rotation, echo pitch, hold gestures, transfers, event payouts, toy clicks, Encore, Postcard downloads and save imports. Captures and timing reports stay in `/tmp/fuhdev-v4-qa/`.

The Pages workflow publishes the relative-path build from `main`. It can be served from a subdirectory or a domain root.
