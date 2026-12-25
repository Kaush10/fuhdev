import { stations } from './route'
import type { Yell } from './game'

// The two rows trade lines independently so quick taps can't bury a comeback.
export const lines = [
  [
    'NOT AGAIN.',
    'MY PHONE WAS OFF.',
    'I CAN WALK.',
    "CAN'T HEAR YOU!",
    "YEAH MOM, I'M ON GREEN ST...",
    'NOBODY HERE.',
    'I SEE YOU. STOP.',
    'JUST CHECKING EMAIL...',
    'LA LA LA LA LA',
    'I AM A SEAT.',
    'I PAY TUITION FOR THIS.',
    "I'M TRANSFERRING TO PURDUE!",
    'GUYS. COVER ME.',
    'WOW. NICE TREES.',
    "DON'T Y'ALL HAVE HOMEWORK?",
    "SHOULDN'T YOU BE AT SCHOOL?",
    "I'M TELLING THE DRIVER.",
    "THANK YOU, MA'AM.",
    'TOO EASY.',
  ],
  ["HE'S FAKE TEXTING!", 'BRO. LOOK UP.', "SCREEN'S OFF!!", 'DO IT AGAIN!!', "HE'S CRACKING!"],
  ['MY KNEES!!', "I CAN'T BREATHE!", 'ANC SHATTERED!', 'WE STILL SEE YOU!', "I'M ON THE FLOOR!!"],
  ['PULL THE CORD!!', 'WALKING IS FREE.', 'IS THE FLOOR MOVING?'],
  ["WE'RE ON THE 22 BRO...", 'WRONG BUS?', 'WE LIVE HERE NOW.'],
  ['THAT ECHO THO.', 'THE GLASS MOVED!'],
  ['HE BLINKED!', 'SEND THE CLIP!', 'MY EARS QUIT.'],
  ['FUH YOU DEV!', 'OHHH!!', 'WHAT MODE?!', 'HI MRS. DEV!', 'FOUND YOU!', 'EXCUSE US!', 'WAKEY WAKEY!', 'HOMEWORK IS DONE!', 'SIT DOWN, DEV.'],
  ['FUH YOU DEV!', 'RUN IT BACK!'],
  ['FUH YOU DEV!', 'AGAIN!!', "SHE'S LOOKING."],
  ['FUH YOU DEV!', 'GOT IT IN 0.5!', 'HIDE THE GEAR!!'],
]

// Keep the usual banter indices stable. These lines only play as the doors open.
const arrivals = stations.map(({ rider, line }) => lines[rider].push(line) - 1)

// Rider and line for each new volume tier, then small talk that gets rowdier past 95 dB.
const louder = [[0, 0], [4, 0], [1, 3], [3, 2], [5, 1], [6, 2], [2, 4], [4, 1], [3, 0], [1, 2], [6, 1], [2, 0]]
const calm = [[1, 0], [6, 0], [4, 1], [3, 1], [5, 0], [1, 1]]
const rowdy = [[1, 4], [2, 1], [3, 0], [4, 2], [6, 1], [2, 4]]
const comebacks = [0, 1, 2, 10, 11]
// What Dev says as each defense goes up, and who gloats when it comes down.
const excuses = [3, 4, 5, 12, 13]
const homework = 14
const grateful = 17,
  easy = 18
const gloats = [[2, 2], [1, 2], [2, 3], [1, 4], [4, 0], [1, 1]]

export function banter() {
  const front = { rider: 7, line: 0, time: 0, pinned: false }
  const back = { rider: 0, line: 0, time: 0, pinned: false }
  let turn = 0,
    reply = 0,
    comeback = 0
  function say(rider: number, line: number, time = 1.7, pinned = false) {
    Object.assign(back, { rider, line, time, pinned })
  }
  const busy = () => back.pinned && back.time > 0
  const shout = (rider: number, line: number, time: number) => Object.assign(front, { rider, line, time })
  return {
    front,
    back,
    arrive(stop: number) {
      say(stations[stop].rider, arrivals[stop], 2.3, true)
    },
    // Clapbacks cycle, so the bubble always matches the clip being played.
    defend(move: number, clapback = 0) {
      say(0, excuses[move] ?? homework + clapback, 3.5, true)
    },
    hush() {
      back.time = front.time = 0
    },
    // The kids up front see the mirror move first.
    lookout: (mic: boolean) => shout(mic ? 10 : 9, 2, 1.5),
    snitch: () => say(0, grateful, 2.2, true),
    result(won: boolean) {
      if (won) shout(7, 8, 2.6)
      else say(0, easy, 2.6, true)
    },
    breakMove(move: number) {
      say(gloats[move][0], gloats[move][1], 2.3, true)
      shout(7, 2 + move, 1.3)
    },
    tier(level: number) {
      const [rider, line] = louder[level]
      if (!busy() && (back.rider !== 0 || back.time <= 0)) say(rider, line)
    },
    // Each crack in Dev's composure gets its own denial.
    mood(stage: number) {
      if (!busy()) say(0, 5 + stage, 2.1, true)
    },
    call(result: Yell) {
      const lead = front.time < 0.62 ? turn++ % 4 : undefined
      if (lead !== undefined) {
        shout(7 + lead, result.jackpot || result.echo > 1 ? 1 : 0, 1.04)
      }
      if (result.jackpot) say(0, comebacks[comeback++ % comebacks.length], 2.4)
      else if (!busy() && (back.rider !== 0 || back.time <= 0)) {
        if (result.mega) say(2, reply++ % 2)
        else if (result.echo > 1) say(1 + (reply++ % 6), result.echo >= 5 ? 1 : 0)
        else if (back.time <= 0 && lead === 0) {
          const [rider, line] = (result.db < 95 ? calm : rowdy)[reply++ % 6]
          say(rider, line)
        }
      }
      return lead
    },
    step(dt: number) {
      back.time -= dt
      front.time -= dt
    },
  }
}
