import { tier, type Ride } from '../game'
import bell from './bell.mp3'
import doors from './doors.mp3'
import engine from './engine.mp3'
import chime from './chime.mp3'
import cheers from './crowd.mp3'
import track from './transfer.mp3'
import type { Cue } from '../render/route'

export function audioEngine(s: Ride) {
  const speech =
    'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis : null
  let ctx: AudioContext
  let main: GainNode, voice: GainNode, effects: GainNode, music: GainNode, echo: GainNode
  let filter: BiquadFilterNode, noise: AudioBuffer
  let lastTalk = -1,
    lastCrowd = -1
  const clips: Partial<Record<Cue | 'chime' | 'crowd', AudioBuffer>> = {}
  let bass: BiquadFilterNode

  function mix(level: number) {
    if (speech && (!s.voice || s.mute || !s.levels[0])) speech.cancel()
    if (!ctx) return
    const now = ctx.currentTime
    main.gain.setTargetAtTime(s.mute ? 0 : 0.61, now, 0.01)
    voice.gain.setTargetAtTime(s.voice ? s.levels[0] / 100 : 0, now, 0.01)
    effects.gain.setTargetAtTime(s.sfx ? s.levels[1] / 80 : 0, now, 0.01)
    music.gain.setTargetAtTime(s.beat ? ((0.19 + level * 0.026) * s.levels[2]) / 65 : 0, now, 0.05)
    filter.frequency.setTargetAtTime(950 + level * 1850 + s.owned[2] * 380, now, 0.15)
    bass.gain.setTargetAtTime(level * 1.3 + (s.owned[4] ? 4 : 0), now, 0.05)
    echo.gain.setTargetAtTime(level ? 0.12 + level * 0.042 : 0, now, 0.01)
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
      delay.delayTime.value = 0.137
      echo = ctx.createGain()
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
      const files = { bell, doors, engine, chime, crowd: cheers }
      await Promise.allSettled(
        (Object.keys(files) as (keyof typeof files)[]).map(async (key) => {
          clips[key] = await decode(files[key])
        }),
      )
      const loop = ctx.createBufferSource()
      loop.buffer = await decode(track)
      loop.loop = true
      loop.connect(filter)
      loop.start()
    } catch {
      return
    }
  }
  function play(key: keyof typeof clips, gain: number, rate = 1, delay = 0) {
    const buffer = clips[key]
    if (!buffer || !s.sfx || s.mute || !s.levels[1]) return
    const source = ctx.createBufferSource()
    const send = ctx.createGain()
    source.buffer = buffer
    source.playbackRate.value = rate
    send.gain.value = gain
    source.connect(send).connect(effects)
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
    spoken = false,
  ) {
    if (!ctx || s.mute || !(spoken ? s.voice : s.sfx)) return
    const t = ctx.currentTime + delay
    const envelope = ctx.createGain()
    envelope.gain.setValueAtTime(0, t)
    envelope.gain.linearRampToValueAtTime(gain, t + 0.012)
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    envelope.connect(spoken ? voice : effects)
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
  function shout(db: number, mega: boolean, echo: number) {
    const level = tier(db)
    mix(level)
    const power = (0.087 + level * 0.048) * (mega ? 1.35 : 1) * (echo > 1 ? 1.18 : 1)
    if (echo > 1) play('chime', 0.48, echo === 2 ? 1 : echo === 3 ? 1.28 : 1.63)
    const useSpeech = s.voice && !s.mute && speech && speech.getVoices().length > 0
    if (!useSpeech && s.voice && !s.mute && s.levels[0]) {
      const span = mega ? 0.34 : 0.18
      // /fʌ/ /juː/ /deɪv/ — the last vowel glides into a voiced fricative.
      sound(0, 0, 0.11, power, 0, 'noise', 3700, true)
      for (const [offset, first, second] of [
        [0.23, 760, 1250],
        [1, 360, 870],
        [2, 560, 1920],
        [2.5, 340, 2260],
      ]) {
        for (const band of [first, second])
          sound(218, 151, span * 1.33, power, offset * span, 'sawtooth', band, true)
      }
      sound(0, 0, 0.062, power, 1.91 * span, 'noise', 2450, true)
      sound(0, 0, 0.16, power * 0.65, 3 * span, 'noise', 1320, true)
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
    const now = performance.now() / 1000
    if (
      clips.crowd &&
      s.sfx &&
      !s.mute &&
      (level >= 2 || mega || s.owned[1] || echo > 1) &&
      now - lastCrowd > 1.09
    ) {
      lastCrowd = now
      play('crowd', 0.42 + level * 0.167 + (echo > 1 ? 0.31 : 0), 1.09 - Math.random() * 0.19, 0.24)
    }
    if (useSpeech && s.levels[0] && (mega || now - lastTalk > 0.74)) {
      lastTalk = now
      speech.cancel()
      const line = new SpeechSynthesisUtterance('Fuh you Dave!')
      line.lang = 'en-US'
      line.volume = (Math.min(1, 0.36 + level * 0.112 + (mega ? 0.18 : 0)) * s.levels[0]) / 100
      line.pitch = 1.12 + Math.random() * 0.33
      line.rate = (mega ? 0.91 : 1.24) + Math.random() * 0.21
      speech.speak(line)
      if (level >= 3 || s.owned[6]) {
        const response = new SpeechSynthesisUtterance('Fuh you Dave!')
        response.lang = 'en-US'
        response.pitch = 0.97 + Math.random() * 0.14
        response.rate = 1.52
        response.volume = line.volume * 0.52
        speech.speak(response)
      }
    }
  }
  return {
    unlock,
    mix,
    shout,
    stop: (cue: Cue) => play(cue, cue === 'bell' ? 0.29 : cue === 'doors' ? 0.46 : 0.21),
    ding: () => sound(1360, 1330, 0.64, 0.17),
    brakes: () => sound(0, 0, 0.94, 0.33, 0, 'noise', 1950),
  }
}
