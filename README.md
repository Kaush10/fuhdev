# Fuh You Dev Tycoon

[Play Fuh You Dev Tycoon](https://kaushrajesh.com/fuhdev/), a browser game about yelling back across ten Champaign-Urbana bus lines. Dev just told four kids on the 22 Illini to go back to middle school.

<p align="center">
  <img src="https://raw.githubusercontent.com/Kaush10/kaush10.github.io/08e192278a3284b0932971fbfeda0d18bb0bfbf8/src/content/projects/fuhdev/shout.webp" width="49%" alt='Dev shouts "Yo! Go back to middle school!" as the other passengers laugh.'>
  <img src="https://raw.githubusercontent.com/Kaush10/kaush10.github.io/08e192278a3284b0932971fbfeda0d18bb0bfbf8/src/content/projects/fuhdev/seat.webp" width="49%" alt='Side view of the Aura Express at night, with speech bubbles reading "Fuh you Dev!" and "I am a seat."'>
</p>

## Yell back

Press `Space` or tap the yellow button to yell back. Tap again when the ring turns green to chain an echo. Watch the front row check the mirror before the driver grabs the mic. Ignore three warnings and Silent Ride stops passive Aura for 12 seconds.

## Controls

| Action | Input |
| --- | --- |
| Yell | `Space`, or tap the bus or yellow button |
| Lung Overcharge | Hold, then release when the bar says `RELEASE!` |
| Echo chain | Tap again when the ring turns green |
| Cameras | `1` to `5` |
| Transit Hub | `M`, `Tab`, or the Menu button |
| Postcard | `P` |

## Try a spare ride

Your ride saves in this browser, and signing in syncs all three rides across devices. Add `?playtest=1` to the address or turn on **Playtest Mode** in **Setup** for a spare ride with every line open. It stays in memory and never touches your local or cloud saves.

## Run locally

Requires Node 24 and a browser with WebGL 2.

```sh
npm ci
npm run dev
npm run typecheck
npm test
npm run build
```

For the browser pass, run `npx playwright install chromium webkit` once, then `npm run qa`.
