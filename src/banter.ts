import type { yell } from './game'

// The two rows trade lines independently so quick taps can't bury a comeback.
export const lines = [
  [
    'NOT AGAIN.',
    'MY PHONE WAS OFF.',
    'I CAN WALK.',
    "CAN'T HEAR YOU!",
    "YEAH MOM, I'M ON GREEN ST...",
    'NOBODY HERE.',
  ],
  ["HE'S FAKE TEXTING!", 'BRO. LOOK UP.', "SCREEN'S OFF!!"],
  ['MY KNEES!!', "I CAN'T BREATHE!", 'ANC SHATTERED!', 'WE STILL SEE YOU!'],
  ['PULL THE CORD!!', 'WALKING IS FREE.'],
  ["WE'RE ON THE 22 BRO...", 'WRONG BUS?'],
  ['THAT ECHO THO.', 'THE GLASS MOVED!'],
  ['HE BLINKED!', 'SEND THE CLIP!'],
  ['FUH YOU DEV!', 'OHHH!!', 'WHAT MODE?!', 'HI MRS. DEV!', 'FOUND YOU!'],
  ['FUH YOU DEV!', 'RUN IT BACK!'],
  ['FUH YOU DEV!', 'AGAIN!!'],
  ['FUH YOU DEV!', 'GOT IT IN 0.5!'],
]

export function banter() {
  const front = { rider: 7, line: 0, time: 0 }
  const back = { rider: 0, line: 0, time: 0 }
  let turn = 0,
    reply = 0,
    comeback = 0
  function say(rider: number, line: number, time = 1.7) {
    back.rider = rider
    back.line = line
    back.time = time
  }
  return {
    front,
    back,
    defend(move: number) {
      say(0, 3 + move, 3.5)
    },
    breakMove(move: number) {
      say(move === 1 ? 1 : 2, move === 2 ? 3 : 2, 2.3)
      front.rider = 7
      front.line = 2 + move
      front.time = 1.3
    },
    tier(level: number) {
      if (back.line >= 2 && back.time > 0) return
      if (back.rider !== 0 || back.time <= 0) say([0, 4, 1, 3, 5, 6, 2][level], 0)
    },
    call(result: ReturnType<typeof yell>) {
      const lead = front.time < 0.62 ? turn++ % 4 : undefined
      if (lead !== undefined) {
        front.rider = 7 + lead
        front.line = result.jackpot || result.echo > 1 ? 1 : 0
        front.time = 1.04
      }
      if (back.time > 0 && back.line >= 2) return lead
      if (result.jackpot) say(0, comeback++ % 3, 2.4)
      else if (back.rider !== 0 || back.time <= 0) {
        if (result.mega) say(2, reply++ % 2)
        else if (result.echo > 1) say(1 + (reply++ % 6), result.echo >= 5 ? 1 : 0)
        else if (back.time <= 0 && lead === 0) say(1 + (reply++ % 6), 0)
      }
      return lead
    },
    step(dt: number) {
      back.time -= dt
      front.time -= dt
    },
  }
}
