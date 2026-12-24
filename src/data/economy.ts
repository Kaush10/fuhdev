export const routes = [
  { line: '22 ILLINI', name: 'Sunset', cost: 0, color: '#ff8648', sky: 0xffb06e, light: 0xffad61, night: 0 },
  {
    line: '12 TEAL',
    name: 'Campus Dusk',
    cost: 200_000,
    color: '#54ead1',
    sky: 0x937ddd,
    light: 0xff82a8,
    night: 0.45,
  },
  { line: '10 GOLD', name: 'Twilight', cost: 12e6, color: '#ffdb45', sky: 0xffac8b, light: 0xffec99, night: 0.1 },
  {
    line: '50 GREEN',
    name: 'Midnight rain',
    cost: 1e9,
    color: '#74ef90',
    sky: 0x19295b,
    light: 0x48ffd9,
    night: 0.9,
  },
  {
    line: '1 YELLOW',
    name: 'Electric overdrive',
    cost: 1e12,
    color: '#ffed70',
    sky: 0xffce4d,
    light: 0xffb020,
    night: 0.22,
  },
]

export const gear = [
  { name: 'Cupped Hands', cost: 8, rate: 0, db: 4, perk: '+2 per yell' },
  { name: 'The Hype Man', cost: 24, rate: 2, db: 3, perk: 'OHHH! on beat' },
  { name: 'Seat-Back Beatboxer', cost: 125, rate: 12, db: 4, perk: 'Free percussion' },
  { name: '0.5x Lens Cameraman', cost: 780, rate: 68, db: 4, perk: '+2% crit each, up to 30%' },
  { name: 'JBL Clip on the Pole', cost: 5_600, rate: 510, db: 6, perk: 'Bluetooth acquired' },
  { name: 'Handheld Megaphone', cost: 42_000, rate: 4_200, db: 12, perk: 'Deep fried vocals' },
  { name: 'Mid-Bus Chorus', cost: 530_000, rate: 52_000, db: 6, perk: 'Everybody in' },
  { name: 'Back-Window Acoustics', cost: 9e6, rate: 850_000, db: 7, perk: 'Echo window +80 ms' },
  { name: 'MTD PA System Hack', cost: 320e6, rate: 35e6, db: 9, perk: 'Next stop, tinnitus' },
  { name: 'Route 22 Aura Flashmob', cost: 18e9, rate: 2e9, db: 10, perk: 'The floor is bass' },
]

export const shelf = [
  { name: 'Vocal Warmups', cost: 65, perk: 'Double every yell' },
  { name: 'Pronounced DAVE', cost: 450, perk: 'Double every yell • +6 dB' },
  { name: 'Group Project', cost: 1800, perk: 'Add 12% of Aura/sec per yell' },
  { name: 'Lung Capacity', cost: 8000, perk: 'Wider sweet spot • +2× mega' },
  { name: 'Feedback Loop', cost: 120_000, perk: 'Add 38% of Aura/sec per yell' },
  ...[5, 15, 30].flatMap((need, tier) =>
    gear.map(({ name, cost }, index) => ({
      name: name + [' II', ' III', ' IV'][tier],
      cost: cost * [10, 65, 450][tier],
      perk: 'Double output • own ' + need,
      index,
      need,
    })),
  ),
  { name: 'Echo Chain Mastery', cost: 2600, perk: 'Catch the return for 120 ms longer' },
  { name: 'Window Seat', cost: 32_000, perk: 'Double every timed echo' },
  { name: 'Group Chat', cost: 740_000, perk: 'Each yell adds 50% of Aura/sec' },
  { name: 'Standing Room Only', cost: 6e6, perk: 'Double all passive Aura' },
]

// Each transfer stamps one permanent perk on the new line.
export const branches = [
  ['Lead the chant', '2× yell power', 'More seats', '2× passive income'],
  ['Deep breath', '2× mega echoes', 'Night shift', '2× passive income'],
  ['Glass cannon', '2× timed echoes', 'Golden ticket', 'Frenzy lasts 40s'],
  ['Final word', '3× yell power', 'Full house', '3× passive income'],
] as const

export function fmt(n: number) {
  const unit = Math.floor(Math.log10(Math.max(1, n)) / 3)
  if (!unit) return String(Math.floor(n))
  if (unit > 6) return n.toExponential(2)
  return +(n / 1000 ** unit).toFixed(2) + ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'][unit]
}
