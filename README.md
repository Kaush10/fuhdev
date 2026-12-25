# Fuh You Dev Tycoon

[Hop on the bus](https://kaushrajesh.com/fuhdev/)

Four friends, one 22 Illini, zero indoor voices. Get Dev to look up from his phone before the next stop.

## Play

- Tap anywhere on the title card to board. Then tap the bus, hit **Space**, or press the big yellow **Fuh You Dev!** button. Hold to build **Lung Overcharge**. Release in the green zone for a mega echo.
- The four lamps on the button count the beat. Yell when one lights red, or follow the ring on the floor. A yell within 90 ms of a beat pays **50% extra**. Hit eight consecutive beats for a trophy. Rapid taps still pay, including extra taps on the same beat.
- Watch the ring bounce off the rear window. Tap as it reaches the front seats and turns green to chain 2×, 3× and 5× echoes. Extra taps still earn Aura.
- In **Aisle POV**, aim at the yellow overhead cord, the pole speaker or the rearview mirror. White corners mark a hit. The cord rings the bell and pays five yells every three seconds. Buy the JBL Clip to double yell income for four seconds every eight seconds. Tap the mirror to start a quiet challenge once every 45 seconds.
- Pull the glowing cord for 20 seconds of 7× Aura. Tap the Green Street crowd for a payout and 12 seconds of 5× clicks. When the driver looks back, stay quiet for 1.5 seconds to earn 15% of your bank or 30 yells, whichever pays more.
- Pick **1×**, **10×** or **Max** in the shop. Each batch costs the same as buying the copies individually. Five, fifteen and thirty copies unlock doubling upgrades. Your first purchase of each gear type adds a prop to the cabin.
- The small timetable at the top of the shop shows the next dB threshold, missing gear, upcoming landmark and first unclaimed counter trophy. Break Dev’s composure for a jackpot.
- Transfer through five routes for 4× permanent earnings per transfer. Each new line lets you stamp one of two permanent perks. Your ride’s Aura, equipment and upgrades reset. Your stamps, lifetime stats and achievements stay. The doors close on the old line and open on the new one.
- Open **Shop → Stats** to see all 24 achievements on one punch card. Each one adds 4% to **Bus Hype** for up to 96% more Aura on yells and passive earnings. The bonuses add together and multiply your Transit Clout. The generator milestones count all passive items owned in a single ride.
- The strip under the destination sign tracks your eight stops. When the doors open at Campus Town, **Full-Bus Encore** doubles timed echoes to 4×, 6× and 10× for ten seconds. Crack Dev during the finale for a gold shockwave. The next lap starts automatically.
- Press **P** or tap the camera icon to download a HUD-free pixel Postcard as a PNG. Switch cameras with **1–4**. With reduced motion enabled, the camera cuts directly to the new view. Watch the campus landmarks in Side Cutaway or check the driver's expression in the aisle mirror. The sign over the aisle, the sign on the windshield and the lamp on the cabin map follow the same eight stops. Tap the pixel setting to cycle between **320p PS1**, **480p Crisp** and **720p Clean**. The speaker key opens the mixer for voice, effects and beat.

## Catch Dev at 60 dB

Dev takes eight seconds to try each defense. Let one pass and the ride continues as usual. Break one for bonus Aura and a hit to his composure.

| Defense | How to break it | Bonus yells | Composure hit |
| --- | --- | ---: | ---: |
| AirPods in | Release a mega or catch a 2× or higher echo | 12× | 25 |
| Fake call | Tap Dev himself or yell on beat | 15× | 40 |
| Behind Ginger | Pull the cord, fire the JBL or chain three hits | 18× | 30 |

Try **Dev Cam** for the flying earbuds. Switch to **Side Cutaway** for the neon food strip, Altgeld’s bells and Alma Mater, Foellinger on the Quad and the Illinois Terminal clock. Watch the left windows in **Aisle POV** on the way to County Market for the other 22.

## Louder

The bus reacts to every yell. The wave leaves the front seats, bulges the cabin and swings the straps as it passes, then hits Dev’s row one seat at a time.

| dB | Tier | What changes |
| ---: | --- | --- |
| 32 | Front-Seat Murmur | A side-eye at most |
| 60 | Caught His Attention | Dev starts using his defenses |
| 75 | Aisle Rattler | Straps swing and seats rattle |
| 95 | Window Wrecker | Ads tear loose, Ginger folds in half, Dev fumbles the phone |
| 120 | Suspension Damage | The whole bus bounces |
| 150 | Orbital Violation | Lightning down the aisle |
| 180 | Heard in Urbana | The destination sign files a complaint |

Dev has his own scale. He goes from deadpan through four denials to a full crash out, and his rider card follows along.

## Your ride

The dB scale represents in-game loudness. Playback has a separate volume limit. Four recorded calls rotate through the front seats. Each says “Fuh you Dave!” The doors soften the cabin echo while open. Voice, effects and beat have separate volume controls. Your ride saves in this browser and earns up to eight hours of offline Aura. Existing v1 through v5 saves carry over automatically, including achievements earned from recorded stats. The ride remembers your position on the loop. Time away counts down temporary boosts without skipping stops.

To move a ride between browsers, choose **Shop → Stats → Export save** and copy the selected text. On the other device choose **Import save**, paste it, and review the route and Aura before confirming. Import replaces the current ride.

## Local play

Use Node 24 and run `npm ci` followed by `npm run dev`. WebGL 2 is required.

## Verification

Run `npm run typecheck`, `npm test` and `npm run build`. Install the matching browsers with `npx playwright install chromium webkit` before running `npm run qa` against the production build.

The browser run checks Aisle POV, Dev Cam, Side Cutaway, Hype Orbit and a separate rainy night ride at 1440 × 900 with a 2× display scale. Run it without other browser benchmarks competing for the display. Name an engine to run it alone, as in `npm run qa -- webkit`. Each view records 360 consecutive animation intervals. To reduce sensitivity to WebKit timestamp jitter, QA divides 240,000 by the median elapsed milliseconds of all 121 overlapping 240-interval spans. It fails below 60 FPS before rounding or if any single interval reaches 25 ms. Reports include the full span range, median, p95 and longest frame.

QA also checks desktop and 390 × 844 portrait control placement, stop sounds, voice rotation, echo pitch, hold gestures, transfers, event payouts, toy clicks, Encore, Postcard downloads, save imports, bulk pricing, pixel presets, the beat bonus and all three counter breaks. It tracks the position of Altgeld’s brass bells in the rendered frames during the approach to Illini Union. Captures and timing reports go to `/tmp/fuhdev-v6-qa/`.

The Pages workflow publishes the relative-path build from `main`. It can be served from a subdirectory or a domain root.
