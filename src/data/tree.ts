// `from` is the node that has to be lit first. Branches fork at the third node and meet again at the top.
type Node = { name: string; perk: string; cost: number; x: number; y: number; from: number[] }
const spot = [
  [1, 0, []],
  [1, 1, [0]],
  [0, 2, [1]],
  [2, 2, [1]],
  [0, 3, [2]],
  [2, 3, [3]],
  [1, 4, [4, 5]],
  [1, 5, [6]],
] as const
const cost = [2, 4, 7, 7, 12, 12, 20, 32]
const grow = (rows: [string, string][], branch: number): Node[] =>
  rows.map(([name, perk], i) => ({
    name,
    perk,
    cost: cost[i],
    x: spot[i][0],
    y: spot[i][1],
    from: spot[i][2].map((n) => n + branch * 8),
  }))

export const branches = ['Vocal Power', 'Rhythm & Echo', 'Bus Chaos & Stealth']
export const tree: Node[] = [
  ...grow(
    [
      ['Diaphragm Day', '+25% yell power'],
      ['Chest Voice', '+6 dB'],
      ['Sweet Spot', 'Overcharge zone starts 15% sooner'],
      ['Backpack Bass', '+8 dB'],
      ['Second Wind', '+40% mega echoes'],
      ['Crit Happens', 'Crits hit 3× instead of 2×'],
      ['Tornado Siren', '+12 dB'],
      ['One Voice', '+75% yell power'],
    ],
    0,
  ),
  ...grow(
    [
      ['Toe Tap', 'On-beat yells pay 60% extra, up from 50%'],
      ['Double Pane', 'Echo window +60 ms'],
      ['Pocket', 'On-beat window +15 ms'],
      ['Slapback', '+20% timed echoes'],
      ['Call Waiting', 'Clapback parry window +200 ms'],
      ['Long Glass', 'Echo window +60 ms'],
      ['House Band', '+30% Aura/sec'],
      ['Seventh Echo', 'Echo chains climb to 7×'],
    ],
    1,
  ),
  ...grow(
    [
      ['Act Natural', 'Hush 0.5s less to act casual'],
      ['Window Shopping', '+20% Aura/sec'],
      ['Straight Face', 'Driver Heat builds 20% slower'],
      ['Group Chat Leak', '+30% counter payouts'],
      ['Honor Roll', '+60% stealth payouts'],
      ['Screenshots', '+30% crash out jackpots'],
      ['Substitute Whisperer', 'Silent Rides end in 7s, not 12s'],
      ['Hijack the Loop', '+50% Aura/sec'],
    ],
    2,
  ),
]
