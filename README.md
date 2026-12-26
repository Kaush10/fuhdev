# Fuh You Dev Tycoon 2.3

[Hop on the bus](https://kaushrajesh.com/fuhdev/)

Dev is in college. Four kids are in the front seats of the 22 Illini. He just told them to go back to middle school. Answer him, get loud, ride ten lines across Champaign-Urbana, and settle it outside the Green St McDonald's.

## Ride

| Do this | How |
| --- | --- |
| Yell | **Space**, or tap the bus or the big yellow button |
| Lung Overcharge | Hold, then let go when the bar says **RELEASE!** |
| Echo chain | Tap again when the ring comes back green: 2×, 3×, 5×. The Lab adds 7× |
| On beat | Yell as a lamp on the button lights red |
| Toys | In Aisle POV, tap the yellow cord, the JBL on the pole or the mirror |
| Cameras | **1** to **5**: Aisle, Dev Cam, Side Cutaway, Hype Orbit, Dev's POV |
| Transit Hub | **M**, **Tab** or the Menu button |
| Postcard | **P** saves a clean PNG |

Dev defends himself. Beat the defense before it wears off.

| Defense | Answer |
| --- | --- |
| AirPods in | Mega yell or a 2× echo |
| Fake call | Tap Dev, or yell on beat |
| Behind Ginger | Cord, JBL or a 3× echo |
| Friends huddle | Three on-beat yells in a row |
| Window glare | Cord or JBL |
| Dev claps back | Wait for green, then yell. Miss and your streaks are gone |

The driver has a limit too. Watch the front row: they start checking the mirror before she reaches for the mic. Ignore three warnings and it is a **Silent Ride**: passive Aura stops for 12 seconds, and nothing you banked is touched. When **ACT CASUAL!** shows up, hush for a stealth payout and Street Cred.

## The Hub

1. **Shop**: 16 items from 10 Aura to 1e24. Each one puts a prop on the bus.
2. **Crew**: train Jay, Cam, Mo and Z, give them roles and hand out six props. Every prop changes the bus and the fight. Dossiers on Dev and his six friends live here.
3. **Lab**: a 24-node skill tree in three branches, plus 73 upgrades.
4. **Map**: ten lines in three acts, with weather, stars, the MTD Pass and the Mastery card.
5. **Runs**: six challenge runs with their own rules and a relic each, ten boss showdowns, the arena and its badges. A clean run or a fast one turns the bronze cup silver. Both make it gold.
6. **Sound**: a soundboard with every clip, a jukebox, challenge cups, boss trophies, stop stamps and where your Aura came from.
7. **Setup**: a five-channel mixer, 320p/480p/720p, dither, screen shake, reduced motion, three save slots, export and import, Playtest Mode, and Replay Intro.

**Aura** lasts one line. **Street Cred** comes from honors, bosses and challenges, and buys crew levels and skills. **Transit Clout** prints on every transfer and buys pass perks. To transfer you need the fare and a win over that line's boss.

## Outside McDonald's

Clear the 999 Aura Express and the doors open on Green Street. Best of three, 99 seconds a round. Round one is Dev. Round two brings the squad. Then he crashes out. Sparring is open from the title screen at any time.

| | Keys | Gamepad |
| --- | --- | --- |
| Move, jump, guard | **A D**, **W**, **S** or arrows and Shift | Stick or D-pad, A, LB |
| Jab, heavy | **J**, **K** | X, Y |
| Sonic Yell, Crew Tag | **L**, **U** | B, RB |
| MAX AURA SUPER | **Space** with three bars | RT |

Guard at the last moment for a Perfect Guard. Guard and move to roll. Watch for the red warning before a clapback, slam or rush. On the pad, up jumps and down guards. Phones get a thumb pad and arcade buttons. Winning earns the Golden Fry Crown and opens the rest of the arena.

| Mode | What it is |
| --- | --- |
| Sparring | Open from the start. Nothing on the line |
| Practice Lab | No clock and no knockouts. Reads out every hit, string, total and style. **T** makes Dev stand, guard or fight back, **R** resets |
| Rematch | Best of three on **Normal**, **Hard** or **Crashed-Out Boss**. Beat Hard once to open Boss |
| Endless Survival | One health bar against all seven, each with their own style. Your best streak is saved |

Mix your moves to climb the style ranks. Twelve badges come out of the lot, and the one you wear goes over your health bar.

Finish the map and you can start **New Game+**: double Aura, tougher bosses and a punch on the Mastery card. Six punches each unlock something for good.

## Saves

The ride saves in this browser and earns up to eight hours while you are away. Saves from v1 through v7, 2.0 and 2.1 carry over.

Sign in on the title screen and all three rides follow you to your other devices. If two devices have both moved on, the game asks which rides to keep, and the bus keeps going until you answer. Guests, and players with no connection, save in the browser alone. The badge stays off the title until the account service answers. You can also export in **Setup** and paste the text into Import on another device.

`src/kslop/` is a built copy of the kslop SDK. Do not edit it here. `src/cloud.ts` is the only file that uses it.

## Playtest

Add `?playtest=1` to the address, or turn on **Playtest Mode** in **Setup**. You get a spare ride with every line, fight, upgrade and Mastery punch open. The title screen puts Final Stop, all three rematches, Endless, the Practice Lab and each of the ten lines one press away. A yellow **PLAYTEST** tab stays on the left edge while you play.

The spare ride lives in memory and nothing writes to your saves, on this device or in the cloud. A playtest never contacts the account service. Reload for a fresh one. Exit from the title or Setup and your own ride is where you left it.

## Develop

Use Node 24. Run `npm ci`, then `npm run dev`. The browser needs WebGL 2.

| Path | What lives there |
| --- | --- |
| `src/game.ts`, `src/data/` | Economy, crew, tree, challenges and achievements. No DOM |
| `src/fight/` | The fight, at 60 fixed ticks a second. No DOM, no renderer |
| `src/audio/` | Clip manifest and the five-channel engine |
| `src/render/` | Bus, cast, weather and the McDonald's lot |
| `src/ride.ts`, `src/arena.ts`, `src/hub/` | The screens |

## Verify

Run `npm run typecheck`, `npm test` and `npm run build`. For the browser pass, run `npx playwright install chromium webkit` once, then `npm run qa`. It plays the production build in both engines at 1440 × 900, 390 × 844 and 320 × 568 on a 2× display: cold open, hub, bosses, challenges, transfer, fights, the Lab, finale, saves and cloud saves against an account service in memory. Any console error or warning, failed request, WebGL error or overlapping control fails it. `npm run qa -- webkit finale` runs one part.

Frame pacing runs last with nothing else on the display. Each of ten views records 360 frames at all three sizes. The median of all 121 overlapping 240-frame spans must be at least 60 FPS, and no frame may take longer than 22 ms. The 95th percentile must stay within 16.8 ms in Chromium and 20 ms in WebKit. Close other heavy apps first. The run saves 2× captures and a timing report.

Pushing to `main` publishes to GitHub Pages.
