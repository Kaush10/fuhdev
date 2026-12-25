import type { Track, Weather } from '../data/economy'
import type { Ride, Yell } from '../game'
import { force, tier } from '../game'
import { captions, clips, names, tracks, type Clip } from './clips'
import jay from './crew0.mp3'
import cam from './crew1.mp3'
import mo from './crew2.mp3'
import z from './crew3.mp3'

const local: Partial<Record<Clip, string>> = { crew0: jay, crew1: cam, crew2: mo, crew3: z }
const url = (name: Clip) => local[name] ?? './audio/v2/' + name + '.mp3'
const calls: Clip[] = ['crew0', 'crew1', 'crew2', 'crew3']
const megas: Clip[] = ['crew-mega-0', 'crew-mega-1', 'crew-mega-2', 'crew-mega-3']
const pitch = [1.08, 1.03, 1.15, 1.1]
// Channel trims, so every slider at 80 is a balanced mix.
const trim = [1, 1.05, 0.8, 0.42, 0.5]

type Options = { gain?: number; rate?: number; delay?: number; pan?: number }

export function audioEngine(s: Ride, subtitle: (who: string, words: string, seconds: number) => void) {
  let ctx: AudioContext | undefined
  let main: GainNode, filter: BiquadFilterNode, shelf: BiquadFilterNode, echo: GainNode
  let rain: GainNode, motor: GainNode, pistons: OscillatorNode[]
  const bus: GainNode[] = []
  const buffers = new Map<Clip, Promise<AudioBuffer | undefined>>()
  const ready = new Map<Clip, AudioBuffer>()
  let wanted: Track = 'sunset',
    playing: { track: Track; started: number; fader: GainNode; source: AudioBufferSourceNode } | undefined
  const voices: (AudioBufferSourceNode | undefined)[] = []
  let line: { source: AudioBufferSourceNode; priority: number } | undefined
  let previewId = 0
  let lastWeather: Weather | 'arena' | undefined, lastSpeed = -1
  let lastRoar = 0

  // Share in-flight requests, but let a later tap retry a failed download.
  function decode(name: Clip) {
    const cached = ready.get(name)
    if (cached) return Promise.resolve(cached)
    if (!buffers.has(name)) {
      const request = fetch(url(name))
        .then((r) => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
        .then((data) => ctx!.decodeAudioData(data))
        .then((buffer) => {
          ready.set(name, buffer)
          return buffer
        })
        .catch(() => undefined)
        .finally(() => buffers.delete(name))
      buffers.set(name, request)
    }
    return buffers.get(name)!
  }
  const inBucket = (bucket: string) => names.filter((name) => clips[name].bucket === bucket)
  // Three at a time keeps decoding off the frame budget.
  async function load(bucket: 'boot' | 'ride' | 'fight') {
    if (!ctx) return
    const queue = inBucket(bucket)
    await Promise.all(
      [0, 1, 2].map(async () => {
        for (let name = queue.shift(); name; name = queue.shift()) await decode(name)
      }),
    )
  }

  function mix(level = tier(s.peak)) {
    if (!ctx) return
    const now = ctx.currentTime
    const shown = force(level)
    main.gain.setTargetAtTime(s.mute ? 0 : 0.7, now, 0.01)
    bus.forEach((node, i) => node.gain.setTargetAtTime(s.on[i] ? (trim[i] * s.levels[i]) / 80 : 0, now, 0.03))
    filter.frequency.setTargetAtTime(Math.min(ctx.sampleRate / 2, 18000, 1500 + shown * 2400 + s.owned[2] * 300), now, 0.15)
    shelf.gain.setTargetAtTime(shown * 1.1 + (s.owned[4] ? 3 : 0), now, 0.05)
    echo.gain.setTargetAtTime(0.13 + shown * 0.02, now, 0.04)
  }
  function wire() {
    ctx = new AudioContext()
    main = ctx.createGain()
    main.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
    for (let i = 0; i < trim.length; i++) bus.push(ctx.createGain())
    const [crew, dev, sfx, music, ambience] = bus
    shelf = ctx.createBiquadFilter()
    shelf.type = 'lowshelf'
    shelf.frequency.value = 155
    filter = ctx.createBiquadFilter()
    const delay = ctx.createDelay()
    delay.delayTime.value = 0.091
    echo = ctx.createGain()
    delay.connect(echo).connect(main)
    crew.connect(delay)
    crew.connect(main)
    dev.connect(main)
    sfx.connect(shelf).connect(main)
    filter.connect(music).connect(main)
    ambience.connect(main)
    // The engine idles as two low oscillators and climbs with the bus.
    rain = ctx.createGain()
    rain.gain.value = 0
    rain.connect(ambience)
    motor = ctx.createGain()
    motor.gain.value = 0
    const muffle = ctx.createBiquadFilter()
    muffle.frequency.value = 190
    muffle.connect(motor).connect(ambience)
    pistons = [41, 61.7].map((frequency) => {
      const piston = ctx!.createOscillator()
      piston.type = 'sawtooth'
      piston.frequency.value = frequency
      piston.connect(muffle)
      piston.start()
      return piston
    })
    void decode('amb-rain').then((buffer) => {
      if (!buffer) return
      const loop = ctx!.createBufferSource()
      loop.buffer = buffer
      loop.loop = true
      loop.connect(rain)
      loop.start()
    })
  }
  // Browsers only start audio inside a tap, so every entry point calls this.
  async function unlock() {
    try {
      if (!ctx) {
        wire()
        mix()
        void music(wanted)
        void load('boot').then(() => load('ride'))
      }
      if (ctx!.state !== 'running') await ctx!.resume()
    } catch {
      // No sound card, or the tap did not count. The next one tries again.
    }
  }
  // Settles once these clips can play on cue, or right away when there is no sound to wait for.
  async function warm(...cues: Clip[]) {
    if (ctx) await Promise.all(cues.map(decode))
  }
  function play(name: Clip, options: Options = {}) {
    if (!ctx) return
    const buffer = ready.get(name)
    if (!buffer) {
      // Not decoded yet: jump the queue, and still play it if that takes no longer than a blink.
      const asked = ctx.currentTime
      void decode(name).then((late) => late && ctx!.currentTime - asked < 0.4 && play(name, options))
      return
    }
    const { gain = 1, rate = 1, delay = 0, pan = 0 } = options
    const channel = clips[name].channel
    if (channel < 2 && delay) {
      window.setTimeout(() => play(name, { ...options, delay: 0 }), delay * 1000)
      return
    }
    const source = ctx.createBufferSource()
    if (channel < 2) {
      voices[channel]?.stop()
      voices[channel] = source
      source.onended = () => {
        if (voices[channel] === source) voices[channel] = undefined
        if (line?.source === source) line = undefined
      }
    }
    const send = ctx.createGain()
    source.buffer = buffer
    source.playbackRate.value = rate
    send.gain.value = gain
    if (pan) {
      const side = ctx.createStereoPanner()
      side.pan.value = pan
      source.connect(send).connect(side).connect(bus[channel])
    } else source.connect(send).connect(bus[channel])
    source.start(ctx.currentTime + delay)
    return source
  }
  // Check priority when a line is due. Booking a later line must not cut off the current one.
  async function say(name: Clip, priority = 1, delay = 0) {
    if (!ctx) return
    const buffer = await decode(name)
    if (!buffer) return
    const speak = () => {
      if (line && priority < line.priority) return
      line?.source.stop()
      const source = play(name)
      if (!source) return
      line = { source, priority }
      const spoken = captions[name]
      if (spoken) subtitle(...spoken, buffer.duration + 0.4)
    }
    if (delay) window.setTimeout(speak, delay * 1000)
    else speak()
  }
  // Soundboard taps decode on demand and always cut the previous pad off.
  let pad: AudioBufferSourceNode | undefined
  async function preview(name: Clip) {
    const id = ++previewId
    await unlock()
    if (!ctx || !(await decode(name)) || id !== previewId) return
    pad?.stop()
    voices.forEach((voice) => voice?.stop())
    line = undefined
    pad = play(name)
    const spoken = captions[name]
    if (spoken) subtitle(...spoken, 2.6)
  }
  async function music(track: Track) {
    wanted = track
    if (!ctx || playing?.track === track) return
    const { clip, from, to } = tracks[track]
    const buffer = await decode(clip)
    if (!buffer || wanted !== track || playing?.track === track) return
    const source = ctx.createBufferSource()
    const fader = ctx.createGain()
    source.buffer = buffer
    source.loop = true
    source.loopStart = from
    source.loopEnd = to
    source.connect(fader).connect(filter)
    const started = ctx.currentTime + 0.03
    fader.gain.setValueAtTime(0, started)
    fader.gain.linearRampToValueAtTime(1, started + 0.4)
    source.start(started, from)
    if (playing) {
      playing.fader.gain.setTargetAtTime(0, started, 0.12)
      playing.source.stop(started + 0.8)
    }
    playing = { track, started, fader, source }
  }
  return {
    unlock,
    load,
    warm,
    mix,
    play,
    say,
    preview,
    music,
    get bpm() {
      return tracks[playing?.track ?? wanted].bpm
    },
    beat() {
      if (!playing || ctx!.state !== 'running') return performance.now() / 500
      const { bpm, phase } = tracks[playing.track]
      return ((ctx!.currentTime - playing.started - phase) * bpm) / 60
    },
    ambience(weather: Weather | 'arena', speed: number) {
      if (!ctx) return
      const now = ctx.currentTime
      if (weather !== lastWeather) {
        const wet = weather === 'rain' ? 0.9 : weather === 'storm' ? 1.15 : weather === 'arena' ? 0.4 : 0
        rain.gain.setTargetAtTime(wet, now, 0.6)
        lastWeather = weather
      } else if (speed === lastSpeed) return
      lastSpeed = speed
      motor.gain.setTargetAtTime(weather === 'arena' ? 0.05 : 0.09 + speed * 0.11, now, 0.3)
      pistons.forEach((piston, i) => piston.frequency.setTargetAtTime((i ? 61.7 : 41) * (1 + speed * 0.55), now, 0.4))
    },
    shout({ db, mega, echo: chain, groove, jackpot }: Yell, lead: number | undefined, charge: number) {
      const level = force(tier(db))
      if (chain > 1) play('sfx-echo-ping', { gain: 0.5, rate: [1, 1, 1, 1.18, 1.18, 1.4, 1.4, 1.62][Math.min(7, chain)] })
      if (lead !== undefined) {
        const soft = !mega && charge < 0.12 && level < 1
        play(mega ? megas[lead] : soft && lead === 0 ? 'crew-soft-0' : calls[lead], {
          gain: 0.8 + level * 0.06,
          rate: mega || soft ? 1 : pitch[lead],
          pan: [0.25, -0.25, -0.4, 0.4][lead],
        })
      }
      play('sfx-shockwave', { gain: (mega ? 0.75 : 0.16) + level * 0.05, rate: mega ? 1 : 1.5 })
      if (s.owned[5]) play('sfx-megaphone', { gain: mega ? 0.5 : 0.2 })
      if (mega && level >= 3) play('sfx-bus-rattle', { gain: 0.3 + level * 0.08, delay: 0.12 })
      const now = performance.now()
      if ((groove || mega || chain > 2 || jackpot) && now - lastRoar > (groove ? 460 : 1100)) {
        lastRoar = now
        play('sfx-crowd-roar', { gain: 0.2 + level * 0.07, rate: groove ? 1.2 : 1, delay: groove ? 0 : 0.2 })
        if (s.owned[1] && chain > 2) void say('adlib-ohhh', 1, 0.24)
      }
    },
  }
}
export type Audio = ReturnType<typeof audioEngine>
