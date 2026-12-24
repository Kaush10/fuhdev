# Fuh You Dev Tycoon

[Hop on the bus](https://kaushrajesh.com/fuhdev/)

Four friends, one 22 Illini, zero indoor voices. Get Dev to look up from his phone before the next stop.

## Play

- Tap the bus, hit **Space**, or press **Yell**. Hold until the lung gauge turns green and release for a mega echo.
- Listen for the response. Tap when the wave hits the rear window and the cue turns green to chain 2×, 3× and 5× echoes. Extra taps still earn Aura.
- Pull the glowing cord for 20 seconds of 7× Aura. Tap the Green Street crowd for a payout and 12 seconds of 5× clicks. When the driver looks back, stay quiet for 1.5 seconds to earn 15% of your bank or 30 yells, whichever pays more.
- Spend Aura in the shop. Five, fifteen and thirty copies of an item unlock doubling upgrades. Break Dev’s composure for a jackpot.
- Transfer through five routes for 4× permanent earnings per transfer. Each new line lets you stamp one of two permanent perks. Your ride’s Aura, equipment and upgrades reset. Your stamps, lifetime stats and achievements stay.
- Switch cameras with **1–4**. Use the mixer to set voice, effects and beat levels independently.

The dB scale represents in-game loudness. Playback has a separate volume limit. Speech uses the browser’s installed voices. Sound effects work independently of speech. Your ride saves in this browser and earns up to eight hours of offline Aura. Existing v1 saves carry over automatically.

## Local play

Use Node 24 and run `npm ci` followed by `npm run dev`. WebGL 2 is required.

## Verification

Run `npm run typecheck`, `npm test` and `npm run build`. Install the matching browsers with `npx playwright install chromium webkit` before running `npm run qa` against the production build.

The browser run measures 240 animation intervals per view at 1440 × 900 with a 2× display scale. It checks the aisle, Dev Cam, cutaway and rainy night against 60 FPS using the elapsed time before rounding. Captures and frame timing reports stay in `/tmp/fuhdev-v2-qa/`.

The Pages workflow publishes the relative-path build from `main`. It can be served from a subdirectory or a domain root.
