export type Weather = 'clear' | 'neon' | 'rain' | 'snow' | 'gold' | 'storm' | 'petals' | 'stars'
export type Track = 'sunset' | 'neon' | 'rainy' | 'fight'

export const acts = ['Act I • Campustown', 'Act II • Crosstown', 'Act III • Last call']

// `fare` is the Aura one ride has to earn before the driver will print a transfer off this line.
export const routes: {
  line: string
  name: string
  act: number
  fare: number
  color: string
  sky: number
  light: number
  night: number
  weather: Weather
  track: Track
}[] = [
  { line: '22 ILLINI', name: 'Sunset', act: 0, fare: 8e8, color: '#ff8648', sky: 0xffb06e, light: 0xffad61, night: 0, weather: 'clear', track: 'sunset' },
  { line: '12 TEAL', name: 'Neon Dusk', act: 0, fare: 3e10, color: '#54ead1', sky: 0x937ddd, light: 0xff82a8, night: 0.45, weather: 'neon', track: 'neon' },
  { line: '10 GOLD', name: 'Twilight', act: 0, fare: 5e11, color: '#ffdb45', sky: 0xffac8b, light: 0xffec99, night: 0.1, weather: 'clear', track: 'sunset' },
  { line: '13 SILVER', name: 'Quad Blizzard', act: 0, fare: 2e13, color: '#d5e4f5', sky: 0xa9bcd8, light: 0xdcebff, night: 0.35, weather: 'snow', track: 'rainy' },
  { line: '50 GREEN', name: 'Rainy Night', act: 1, fare: 1e15, color: '#74ef90', sky: 0x19295b, light: 0x9fc4ff, night: 0.9, weather: 'rain', track: 'rainy' },
  { line: '2 RED', name: 'Brake Light Alley', act: 1, fare: 1e17, color: '#ff6a5c', sky: 0x7a2340, light: 0xff7a5c, night: 0.6, weather: 'neon', track: 'neon' },
  { line: '5 GREENHOPPER', name: 'First Warm Day', act: 1, fare: 8e18, color: '#a8e84f', sky: 0x9fdcf2, light: 0xfff6cf, night: 0, weather: 'petals', track: 'sunset' },
  { line: '220 ILLINI LIMITED', name: 'Thunder Express', act: 1, fare: 8e20, color: '#8fa4ff', sky: 0x1b1840, light: 0xb0b8ff, night: 0.95, weather: 'storm', track: 'rainy' },
  { line: '1 YELLOW', name: 'Golden Overdrive', act: 2, fare: 9e22, color: '#ffed70', sky: 0xffce4d, light: 0xffb020, night: 0.22, weather: 'gold', track: 'sunset' },
  { line: '999 AURA EXPRESS', name: 'Off The Map', act: 2, fare: 6e25, color: '#d79bff', sky: 0x2b1260, light: 0xe0a6ff, night: 0.8, weather: 'stars', track: 'neon' },
]
export const finale = { line: 'FINAL STOP', name: "GREEN ST McDONALD'S", color: '#ffc72c' }

// Each copy costs `growth` times the last. Payback stretches from seconds to minutes up the ladder.
export const gear = [
  { name: 'Cupped Hands', cost: 10, growth: 1.2, rate: 0, db: 1.4, perk: '+2 per yell' },
  { name: 'The Hype Man', cost: 60, growth: 1.2, rate: 1.2, db: 1.2, perk: 'OHHH! on beat' },
  { name: 'Seat-Back Beatboxer', cost: 900, growth: 1.2, rate: 4.5, db: 1.4, perk: 'Free percussion' },
  { name: '0.5x Lens Cameraman', cost: 14_000, growth: 1.2, rate: 18, db: 1.2, perk: '+1% crit each, up to 25%' },
  { name: 'JBL Clip on the Pole', cost: 240_000, growth: 1.195, rate: 75, db: 1.4, perk: 'Tap for 2× yells' },
  { name: 'Handheld Megaphone', cost: 4.5e6, growth: 1.195, rate: 350, db: 1.8, perk: 'Deep fried vocals' },
  { name: 'Mid-Bus Chorus', cost: 9e7, growth: 1.19, rate: 1_750, db: 1, perk: 'Everybody in' },
  { name: 'Back-Window Acoustics', cost: 2e9, growth: 1.19, rate: 9_800, db: 1, perk: 'Echo window +80 ms' },
  { name: 'MTD PA System Hack', cost: 5e10, growth: 1.19, rate: 61_000, db: 1.3, perk: 'Next stop, tinnitus' },
  { name: 'Route 22 Aura Flashmob', cost: 1.4e12, growth: 1.185, rate: 430_000, db: 1, perk: 'The floor is bass' },
  { name: 'Rooftop Siren Array', cost: 4.5e13, growth: 1.185, rate: 3.4e6, db: 0.9, perk: 'Legally a tornado' },
  { name: 'Marching Illini Drumline', cost: 1.6e15, growth: 1.185, rate: 3.1e7, db: 0.9, perk: 'Halftime, every stop' },
  { name: 'Altgeld Bell Tap', cost: 7e16, growth: 1.18, rate: 3.3e8, db: 0.9, perk: 'Rings in your fillings' },
  { name: 'Grainger Tesla Coil', cost: 8e18, growth: 1.18, rate: 9.5e9, db: 0.9, perk: 'Extra credit lab' },
  { name: 'Memorial Stadium Wave', cost: 2.5e21, growth: 1.18, rate: 7.5e11, db: 0.9, perk: '60,000 backup vocals' },
  { name: 'Orbital Aura Dish', cost: 1e24, growth: 1.18, rate: 7.5e13, db: 1.2, perk: 'Dev has no signal. We do.' },
]

// Owning enough copies unlocks the next tuning step. Every step doubles that item.
export const tuning = [
  { need: 5, price: 10, mark: 'II' },
  { need: 15, price: 65, mark: 'III' },
  { need: 30, price: 900, mark: 'IV' },
  { need: 55, price: 80_000, mark: 'V' },
]

// The first five and last four keep their v1 to v7 order so old shelves move across by index.
export const boosts = [
  { name: 'Vocal Warmups', cost: 250, perk: 'Double every yell' },
  { name: 'Pronounced DAVE', cost: 4_000, perk: 'Double every yell • +6 dB' },
  { name: 'Group Project', cost: 60_000, perk: 'Each yell adds 5% of Aura/sec' },
  { name: 'Lung Capacity', cost: 25_000, perk: 'Wider sweet spot • +2× mega' },
  { name: 'Feedback Loop', cost: 9e6, perk: 'Each yell adds 12% of Aura/sec' },
  { name: 'Echo Chain Mastery', cost: 90_000, perk: 'Catch the return for 120 ms longer' },
  { name: 'Window Seat', cost: 1.5e6, perk: 'Timed echoes pay 50% more' },
  { name: 'Group Chat', cost: 4e10, perk: 'Each yell adds 22% of Aura/sec' },
  { name: 'Standing Room Only', cost: 6e8, perk: 'Double all passive Aura' },
]

// Transit Clout buys levels on the MTD Pass. Each level multiplies, each price quadruples.
export const pass = [
  { name: 'Lead the Chant', perk: '+50% yell power', cost: 2, step: 1.5, max: 12 },
  { name: 'More Seats', perk: '+50% Aura/sec', cost: 2, step: 1.5, max: 12 },
  { name: 'Deep Breath', perk: '+30% mega echoes', cost: 4, step: 1.3, max: 6 },
  { name: 'Night Shift', perk: '+25% Aura/sec', cost: 6, step: 1.25, max: 12 },
  { name: 'Glass Cannon', perk: '+20% timed echoes', cost: 10, step: 1.2, max: 6 },
  { name: 'Golden Ticket', perk: 'Frenzy lasts 5s longer', cost: 15, step: 1, max: 4 },
  { name: 'Final Word', perk: '+15% crash out jackpots', cost: 25, step: 1.15, max: 6 },
  { name: 'Express Boarding', perk: 'Start each line with 3 more of the first four items', cost: 40, step: 1, max: 5 },
]

export function fmt(n: number) {
  const unit = Math.floor(Math.log10(Math.max(1, n)) / 3)
  if (!unit) return String(Math.floor(n))
  if (unit > 9) return n.toExponential(2).replace('e+', 'e')
  return +(n / 1000 ** unit).toFixed(2) + ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'][unit]
}
