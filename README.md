# Fuh You Dev Tycoon

[Hop on the bus](https://kaushrajesh.com/fuhdev/)

Four friends on the 22 Illini have one goal. Get Dev to look up from his phone before the next stop.

- Tap the bus, hit **Space**, or press **Yell**. Hold until the meter turns green and release for a mega echo.
- Spend Aura in the shop. Five, fifteen and thirty copies of an item unlock its next doubling upgrade.
- Catch golden events. Break Dev’s composure for a jackpot. Transfer to the next line for 4× permanent earnings per hop.
- Switch cameras with **1–4**. Voice, effects, music and display resolution are independent controls.

The dB scale represents in-game loudness. Playback has a separate volume limit. Speech uses the browser’s installed voices. Your ride saves in the current browser and earns up to eight hours of offline Aura.

## Local play

Use Node 24 and run `npm ci` followed by `npm run dev`. WebGL 2 is required.

## Verification

Run `npm run typecheck`, `npm test` and `npm run build`. Install the matching browsers with `npx playwright install chromium webkit` before running `npm run qa` against the production build. Captures go to `/tmp/fuhdev-qa/`.

The Pages workflow publishes the relative-path build from `main`. It can be served from a subdirectory or a domain root.
