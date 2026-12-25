import { tier, type Ride } from '../game'
import bell from './bell.mp3'
import doors from './doors.mp3'
import engine from './engine.mp3'
import chime from './chime.mp3'
import cheers from './crowd.mp3'
import track from './transfer.mp3'
import type { Cue } from '../route'
import jay from './crew0.mp3'
import cam from './crew1.mp3'
import mo from './crew2.mp3'
import z from './crew3.mp3'

// All four calls use the spoken line “Fuh you Dave!”
const crew = ['jay', 'cam', 'mo', 'z'] as const
const files = { bell, doors, engine, chime, crowd: cheers, jay, cam, mo, z }
const rates = [1.08, 1.03, 1.15, 1.1]

export function audioEngine(s: Ride) {
  let loopStart = -1
  let ctx: AudioContext
  let main: GainNode, voice: GainNode, effects: GainNode, music: GainNode, echo: GainNode
  let filter: BiquadFilterNode, noise: AudioBuffer
  let lastCrowd = -1
  const clips: Partial<Record<keyof typeof files, AudioBuffer>> = {}
  let bass: BiquadFilterNode

  function mix(level: number) {
    if (!main) return
    const now = ctx.currentTime
    main.gain.setTargetAtTime(s.mute ? 0 : 0.61, now, 0.01)
    voice.gain.setTargetAtTime(s.voice ? s.levels[0] / 100 : 0, now, 0.01)
    effects.gain.setTargetAtTime(s.sfx ? s.levels[1] / 80 : 0, now, 0.01)
    music.gain.setTargetAtTime(s.beat ? ((0.19 + level * 0.026) * s.levels[2]) / 65 : 0, now, 0.05)
    filter.frequency.setTargetAtTime(950 + level * 1850 + s.owned[2] * 380, now, 0.15)
    bass.gain.setTargetAtTime(level * 1.3 + (s.owned[4] ? 4 : 0), now, 0.05)
    echo.gain.setTargetAtTime(s.lapTime % 12 >= 10 ? 0.038 : 0.14 + level * 0.019, now, 0.04)
  }
  async function unlock(level: number) {
    try {
      if (ctx) {
        if (ctx.state !== 'running') await ctx.resume()
        return
      }
      ctx = new AudioContext()
      main = ctx.createGain()
      main.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
      voice = ctx.createGain()
      voice.connect(main)
      effects = ctx.createGain()
      bass = ctx.createBiquadFilter()
      bass.type = 'lowshelf'
      bass.frequency.value = 155
      effects.connect(bass).connect(main)
      const delay = ctx.createDelay()
      delay.delayTime.value = 0.091
      echo = ctx.createGain()
      voice.connect(delay)
      effects.connect(delay).connect(echo).connect(main)
      music = ctx.createGain()
      filter = ctx.createBiquadFilter()
      filter.connect(music).connect(main)
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      mix(level)
      await ctx.resume()
      const decode = async (url: string) => ctx.decodeAudioData(await (await fetch(url)).arrayBuffer())
      await Promise.allSettled(
        (Object.keys(files) as (keyof typeof files)[]).map(async (key) => {
          clips[key] = await decode(files[key])
        }),
      )
      const loop = ctx.createBufferSource()
      loop.buffer = await decode(track)
      loop.loop = true
      loop.connect(filter)
      loop.loopEnd = 20
      loopStart = ctx.currentTime
      loop.start(loopStart)
    } catch {
      return
    }
  }
  function play(key: keyof typeof clips, gain: number, rate = 1, delay = 0, spoken = false) {
    const buffer = clips[key]
    if (!buffer || s.mute || !(spoken ? s.voice && s.levels[0] : s.sfx && s.levels[1])) return
    const source = ctx.createBufferSource()
    const send = ctx.createGain()
    source.buffer = buffer
    source.playbackRate.value = rate
    send.gain.value = gain
    source.connect(send).connect(spoken ? voice : effects)
    source.start(ctx.currentTime + delay)
  }
  function sound(
    from: number,
    to: number,
    duration: number,
    gain: number,
    delay = 0,
    type: OscillatorType | 'noise' = 'sine',
    formant = 0,
  ) {
    if (!ctx || s.mute || !s.sfx) return
    const t = ctx.currentTime + delay
    const envelope = ctx.createGain()
    envelope.gain.setValueAtTime(0, t)
    envelope.gain.linearRampToValueAtTime(gain, t + 0.012)
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    envelope.connect(effects)
    const source = type === 'noise' ? ctx.createBufferSource() : ctx.createOscillator()
    if (source instanceof OscillatorNode) {
      source.type = type as OscillatorType
      source.frequency.setValueAtTime(from, t)
      source.frequency.exponentialRampToValueAtTime(to, t + duration)
    } else source.buffer = noise
    if (formant) {
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = formant
      band.Q.value = 4
      if (s.owned[5]) {
        const crunch = ctx.createWaveShaper()
        crunch.curve = Float32Array.from({ length: 129 }, (_, i) => Math.tanh((i - 64) / 13))
        source.connect(band).connect(crunch).connect(envelope)
      } else source.connect(band).connect(envelope)
    } else source.connect(envelope)
    source.start(t)
    source.stop(t + duration)
  }
  function shout(db: number, mega: boolean, echo: number, lead: number | undefined, groove: number) {
    const level = tier(db)
    mix(level)
    const power = (0.087 + level * 0.048) * (mega ? 1.35 : 1) * (echo > 1 ? 1.18 : 1)
    if (echo > 1) play('chime', 0.48, echo === 2 ? 1 : echo === 3 ? 1.28 : 1.63)
    const now = performance.now() / 1000
    if (lead !== undefined) {
      play(crew[lead], 0.8 + level * 0.065 + (mega ? 0.15 : 0), rates[lead] * (mega ? 0.93 : 1), 0, true)
    }
    sound(128 + level * 4, level >= 2 ? 34 : 71, 0.236 + 0.036 * level, power * (mega ? 1.84 : 1.32))
    if (level >= 1 || echo > 1) {
      for (let i = 0; i < level + 1; i++)
        sound(0, 0, 0.089, power * 0.58, 0.089 + i * 0.037, 'noise', i % 2 ? 736 : 249)
    }
    if (level >= 2 || s.owned[1]) {
      for (let i = 0; i < level + 1; i++) {
        sound(
          173 + Math.random() * 85,
          123 + Math.random() * 30,
          0.67,
          power * 0.47,
          0.21 + i * 0.032,
          'sawtooth',
          490,
        )
      }
    }
    if (
      clips.crowd &&
      s.sfx &&
      !s.mute &&
      (groove || level >= 2 || mega || s.owned[1] || echo > 1) &&
      now - lastCrowd > (groove ? 0.42 : 1.09)
    ) {
      lastCrowd = now
      play(
        'crowd',
        0.42 + level * 0.167 + (groove ? 0.46 : echo > 1 ? 0.31 : 0),
        groove ? 1.23 : 1.09 - Math.random() * 0.19,
        groove ? 0 : 0.24,
      )
    }
  }
  return {
    unlock,
    mix,
    shout,
    beat() {
      return loopStart >= 0 && ctx.state === 'running'
        ? (ctx.currentTime - loopStart) * 2
        : performance.now() / 500
    },
    stop(cue: Cue, level: number) {
      if (cue !== 'bell') mix(level)
      play(cue, cue === 'bell' ? 0.29 : cue === 'doors' ? 0.32 : 0.21)
    },
    bass: () => play('crowd', 0.69, 0.82),
    ding: () => sound(1360, 1330, 0.64, 0.17),
    brakes: () => sound(0, 0, 0.94, 0.33, 0, 'noise', 1950),
    // Transfer: a ticket punch, then the farebox plays its tune.
    fare() {
      sound(0, 0, 0.05, 0.6, 0.16, 'noise', 2400)
      sound(190, 70, 0.09, 0.4, 0.17, 'square')
      ;[523, 659, 784, 1047, 784, 1047].forEach((note, i) =>
        sound(note, note, i > 4 ? 0.7 : 0.13, 0.085, 0.42 + i * 0.095, 'square'),
      )
      sound(65, 131, 0.8, 0.34, 0.9, 'triangle')
    },
    // Encore: three air-horn stabs in the bus's own key.
    encore() {
      for (const [i, delay] of [0, 0.17, 0.34].entries()) {
        for (const note of [349, 440, 523])
          sound(note * 1.03, note, i === 2 ? 0.72 : 0.13, 0.062, delay, 'sawtooth')
      }
      sound(110, 41, 0.6, 0.42, 0.34)
    },
  }
}
