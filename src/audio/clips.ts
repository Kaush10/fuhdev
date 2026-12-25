import type { Track } from '../data/economy'
import type { Ride } from '../game'

export const channels = ['Crew Voices', 'Dev & Driver', 'SFX', 'Music', 'Ambience']
const crew = 0,
  dev = 1,
  sfx = 2,
  music = 3,
  ambience = 4

// Boot decodes on the first tap, ride follows in the background, fight waits for the arena.
type Bucket = 'boot' | 'ride' | 'fight'
type Gate = (s: Ride) => boolean
export type Sound = { label: string; channel: number; bucket: Bucket; gate: Gate; hint: string }

const open: Gate = () => true
const broke = (move: number): Gate => (s) => !!(s.counters & (1 << move))
const fought: Gate = (s) => s.fights > 0
const row = (label: string, channel: number, bucket: Bucket, gate = open, hint = ''): Sound => ({ label, channel, bucket, gate, hint })

export const clips = {
  'dev-intro-middleschool': row('Go back to middle school!', dev, 'boot'),
  'dev-intro-middleschool-2': row('Bro, seriously', dev, 'ride'),
  'dev-annoyed-1': row('Stop yelling my name', dev, 'ride', (s) => s.peak >= 75, 'Reach 75 dB'),
  'dev-annoyed-2': row('Trying to get to class', dev, 'ride', (s) => s.peak >= 95, 'Reach 95 dB'),
  'dev-clapback-1': row('Don’t y’all have homework?', dev, 'ride', broke(5), 'Parry a clapback'),
  'dev-clapback-2': row('Shouldn’t you be on the school bus?', dev, 'ride', (s) => s.parries >= 5, 'Parry 5 clapbacks'),
  'dev-clapback-3': row('Before I tell the driver', dev, 'ride', (s) => s.parries >= 15, 'Parry 15 clapbacks'),
  'dev-crashout-1': row('Getting off at the next stop', dev, 'ride', (s) => s.crashes > 0, 'Crash Dev out'),
  'dev-boss-intro': row('Try me now', dev, 'ride', (s) => s.stars[0] > 0, 'Beat a route boss'),
  'dev-mcd-intro': row('Off the bus!', dev, 'fight', fought, 'Finish a fight'),
  'dev-fight-taunt': row('Swinging on a college student?', dev, 'fight', fought, 'Finish a fight'),
  'dev-fight-hit': row('Watch the beard!', dev, 'fight', fought, 'Finish a fight'),
  'dev-fight-ko': row('No way.', dev, 'fight', (s) => s.wins > 0, 'Win a fight'),
  crew0: row('Jay calls it', crew, 'boot'),
  crew1: row('Cam calls it', crew, 'boot'),
  crew2: row('Mo calls it', crew, 'boot'),
  crew3: row('Z calls it', crew, 'boot'),
  'crew-soft-0': row('Indoor voice', crew, 'boot'),
  'crew-mega-0': row('Jay, full send', crew, 'ride', (s) => s.megas > 0, 'Land a mega'),
  'crew-mega-1': row('Cam, full send', crew, 'ride', (s) => s.megas > 0, 'Land a mega'),
  'crew-mega-2': row('Mo, full send', crew, 'ride', (s) => s.megas >= 5, 'Land 5 megas'),
  'crew-mega-3': row('Z, full send', crew, 'ride', (s) => s.megas >= 5, 'Land 5 megas'),
  'adlib-ohhh': row('OHHH!', crew, 'ride'),
  'adlib-cooked': row('Bro is cooked', crew, 'ride', (s) => s.counters > 0, 'Break a defense'),
  'adlib-heshaking': row('Look at him shaking', crew, 'ride', (s) => s.crashes > 0, 'Crash Dev out'),
  'adlib-actcasual': row('Act casual', crew, 'ride', (s) => s.sneaks > 0, 'Act casual once'),
  'adlib-mcd': row('Square up', crew, 'fight', fought, 'Finish a fight'),
  'friend-laugh-1': row('They cooked you', dev, 'boot'),
  'friend-laugh-2': row('Don’t look back', dev, 'ride'),
  'friend-ginger-1': row('Too tall to hide you', dev, 'ride', broke(2), 'Find Dev behind Ginger'),
  'friend-mcd-1': row('Hold his backpack', dev, 'fight', fought, 'Finish a fight'),
  'driver-warn-1': row('Keep it down up front', dev, 'ride', (s) => s.kicks + s.sneaks > 0, 'Get the driver’s attention'),
  'driver-warn-2': row('Pull this 22 over', dev, 'ride', (s) => s.kicks > 0, 'Get a Silent Ride'),
  'driver-kick': row('That’s enough', dev, 'ride', (s) => s.kicks > 0, 'Get a Silent Ride'),
  'driver-calm': row('Thank you, riders', dev, 'ride', (s) => s.sneaks > 0, 'Act casual once'),
  'driver-mcd': row('Final stop', dev, 'fight', fought, 'Finish a fight'),
  'announcer-round1': row('Round one', dev, 'fight', fought, 'Finish a fight'),
  'announcer-final': row('Final round', dev, 'fight', fought, 'Finish a fight'),
  'announcer-super': row('Max Aura', dev, 'fight', (s) => s.supers > 0, 'Land a super'),
  'announcer-ko': row('K.O.', dev, 'fight', (s) => s.wins > 0, 'Win a fight'),
  'sfx-airbrakes': row('Air brakes', sfx, 'boot'),
  'sfx-doors': row('Doors', sfx, 'boot'),
  'sfx-pullcord': row('Pull cord', sfx, 'boot'),
  'sfx-bus-horn': row('Bus horn', sfx, 'ride'),
  'sfx-farebox': row('Farebox', sfx, 'ride', (s) => s.route > 0 || s.mastery > 0, 'Transfer once'),
  'sfx-pa-click': row('PA mic', sfx, 'ride'),
  'sfx-bus-rattle': row('Loose panel', sfx, 'ride', (s) => s.peak >= 135, 'Reach 135 dB'),
  'sfx-inhale': row('Deep breath', sfx, 'boot'),
  'sfx-shockwave': row('Shockwave', sfx, 'boot'),
  'sfx-megaphone': row('Megaphone', sfx, 'ride'),
  'sfx-echo-ping': row('Echo return', sfx, 'boot'),
  'sfx-crowd-roar': row('Crowd roar', sfx, 'ride'),
  'sfx-crowd-laugh': row('Crowd laugh', sfx, 'boot'),
  'sfx-airpods-break': row('AirPods, deceased', sfx, 'ride', broke(0), 'Break ANC mode'),
  'sfx-phone-buzz': row('Fake call', sfx, 'ride', broke(1), 'Expose the fake call'),
  'sfx-crashout-boom': row('Crash out boom', sfx, 'ride', (s) => s.crashes > 0, 'Crash Dev out'),
  'sfx-boss-klaxon': row('Boss klaxon', sfx, 'ride', (s) => s.stars[0] > 0, 'Beat a route boss'),
  'sfx-thunder': row('Thunder', sfx, 'ride'),
  'sfx-victory': row('Victory', sfx, 'ride', (s) => s.stars[0] > 0, 'Beat a route boss'),
  'sfx-fight-jab': row('Jab', sfx, 'fight'),
  'sfx-fight-heavy': row('Haymaker', sfx, 'fight'),
  'sfx-fight-block': row('Block', sfx, 'fight'),
  'sfx-fight-whoosh': row('Whoosh', sfx, 'fight'),
  'sfx-fight-super': row('Aura super', sfx, 'fight', (s) => s.supers > 0, 'Land a super'),
  'sfx-fight-ko': row('Knockout', sfx, 'fight', (s) => s.wins > 0, 'Win a fight'),
  'sfx-ui-click': row('Click', sfx, 'boot'),
  'sfx-ui-buy': row('Buy', sfx, 'boot'),
  'sfx-ui-upgrade': row('Upgrade', sfx, 'boot'),
  'sfx-ui-unlock': row('Unlock', sfx, 'boot'),
  'amb-rain': row('Rain on the roof', ambience, 'ride'),
  'music-sunset': row('Sunset Loop', music, 'boot'),
  'music-neon': row('Neon Dusk', music, 'ride'),
  'music-rainy': row('Rainy Window', music, 'ride'),
  'music-mcd-fight': row('Green St Showdown', music, 'fight', (s) => s.stars[0] > 0 || s.fights > 0, 'Beat a route boss'),
} satisfies Record<string, Sound>
export type Clip = keyof typeof clips
export const names = Object.keys(clips) as Clip[]

// Loop points sit on whole bars, so the beat clock never drifts from what you hear.
export const tracks: Record<Track, { clip: Clip; bpm: number; from: number; to: number; phase: number }> = {
  sunset: { clip: 'music-sunset', bpm: 120, from: 0, to: 14, phase: 0.01 },
  neon: { clip: 'music-neon', bpm: 120, from: 0, to: 14, phase: 0.01 },
  rainy: { clip: 'music-rainy', bpm: 120, from: 0, to: 14, phase: 0.01 },
  fight: { clip: 'music-mcd-fight', bpm: 130, from: 0.16, to: 13.083, phase: 0 },
}
export const jukebox: Track[] = ['sunset', 'neon', 'rainy', 'fight']

// What the voices say, word for word.
export const captions: Partial<Record<Clip, [string, string]>> = {
  'dev-intro-middleschool': ['Dev', 'Yo! Go back to middle school!'],
  'dev-intro-middleschool-2': ['Dev', 'Bro, seriously, go back to middle school.'],
  'dev-annoyed-1': ['Dev', 'Bro, stop yelling my name.'],
  'dev-annoyed-2': ['Dev', 'I’m literally just trying to get to class.'],
  'dev-clapback-1': ['Dev', 'Don’t y’all have homework or something?'],
  'dev-clapback-2': ['Dev', 'Shouldn’t you be on the school bus right now?'],
  'dev-clapback-3': ['Dev', 'Sit down before I tell the bus driver.'],
  'dev-crashout-1': ['Dev', 'Alright, that’s it. I’m getting off at the next stop.'],
  'dev-boss-intro': ['Dev', 'Noise cancelling on. Try me now!'],
  'dev-mcd-intro': ['Dev', 'Alright! Off the bus! Right here outside McDonald’s, let’s settle this!'],
  'dev-fight-taunt': ['Dev', 'You’re really swinging on a college student?'],
  'dev-fight-hit': ['Dev', 'Oof! Yo, watch the beard!'],
  'dev-fight-ko': ['Dev', 'No way. Outside the Green Street McDonald’s?'],
  'adlib-ohhh': ['Cam', 'Ohhh! He heard that!'],
  'adlib-cooked': ['Mo', 'Bro is COOKED!'],
  'adlib-heshaking': ['Z', 'Look at him shaking!'],
  'adlib-actcasual': ['Z', 'Shh! Act casual. Driver’s looking.'],
  'adlib-mcd': ['Jay', 'Square up outside the McDonald’s, Dave!'],
  'friend-laugh-1': ['Jersey', 'Yo Dave, they cooked you!'],
  'friend-laugh-2': ['Curtains', 'Nah bro, don’t look back. They’re too loud.'],
  'friend-ginger-1': ['Ginger', 'Man, I’m too tall to hide you, Dave.'],
  'friend-mcd-1': ['Wavy', 'Hold his backpack! Outside McDonald’s is crazy.'],
  'driver-warn-1': ['Driver', 'Hey! Keep it down up front!'],
  'driver-warn-2': ['Driver', 'I will pull this 22 right over.'],
  'driver-kick': ['Driver', 'That’s enough. Quiet ride till the next block.'],
  'driver-calm': ['Driver', 'Alright, thank you. Next stop, Illini Union.'],
  'driver-mcd': ['Driver', 'Next stop, Green Street McDonald’s. Take that outside.'],
}
