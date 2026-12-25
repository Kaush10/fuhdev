// Jay, Cam, Mo and Z hold the front seats in roster order, starting at rider 7.
export const kids = [
  { name: 'Jay', bio: 'Started it. Will finish it. Has never once whispered.', suits: 0 },
  { name: 'Cam', bio: 'Foam finger, real opinions. Hears the echo before you do.', suits: 1 },
  { name: 'Mo', bio: 'Keeps time on the seat back. Undefeated at recess.', suits: 2 },
  { name: 'Z', bio: 'Films everything. Sees the driver look up before the driver does.', suits: 3 },
]
export const maxLevel = 10
export const levelCost = (level: number) => 3 + 3 * level

// Every seat holds one role and every role holds one kid.
export const roles = [
  { name: 'Lead Screamer', perk: 'yell power', step: 6 },
  { name: 'Echo Anchor', perk: 'timed echoes', step: 4 },
  { name: 'Beat Keeper', perk: 'on-beat bonus', step: 5 },
  { name: 'Lookout', perk: 'stealth payouts', step: 10 },
]

export const props = [
  { name: 'Traffic Cone', cost: 0, bus: '+20% mega echoes', fight: 'Assist knocks Dev down' },
  { name: 'Bullhorn', cost: 8, bus: '+8 dB', fight: 'Sonic Yells hit 25% harder' },
  { name: 'Auto-Tune Mic', cost: 14, bus: 'On-beat window +20 ms', fight: 'Sonic Yells fly faster' },
  { name: 'Sub-Woofer Backpack', cost: 20, bus: '+15% Aura/sec', fight: 'Assist hits twice' },
  { name: 'Fake Hall Pass', cost: 28, bus: 'Driver Heat builds 30% slower', fight: 'Wider Perfect Guard' },
  { name: 'Energy Drink', cost: 36, bus: 'Lungs fill 20% faster', fight: 'Aura Meter fills 25% faster' },
]
export const cone = 0,
  bullhorn = 1,
  tuner = 2,
  sub = 3,
  hallPass = 4,
  drink = 5
