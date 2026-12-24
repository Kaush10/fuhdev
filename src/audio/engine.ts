import { tier, type Ride } from '../game'

export function audioEngine(s: Ride) {
  const speech = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis : null
  let ctx: AudioContext
  let main: GainNode, effects: GainNode, music: GainNode, echo: GainNode
  let filter: BiquadFilterNode, noise: AudioBuffer
  let lastTalk = -1

  function mix(level: number) {
    if (speech && (!s.voice || s.mute)) speech.cancel()
    if (!ctx) return
    const now = ctx.currentTime
    main.gain.setTargetAtTime(s.mute ? 0 : 0.61, now, 0.01)
    effects.gain.setTargetAtTime(s.sfx ? 1 : 0, now, 0.01)
    music.gain.setTargetAtTime(s.beat ? 0.19 + level * 0.026 : 0, now, 0.05)
    filter.frequency.setTargetAtTime(950 + level * 1850 + s.owned[2] * 380, now, 0.15)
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
      effects = ctx.createGain()
      effects.connect(main)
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
      const { default: track } = await import('./transfer.mp3')
      const loop = ctx.createBufferSource()
      loop.buffer = await ctx.decodeAudioData(await (await fetch(track)).arrayBuffer())
      loop.loop = true
      loop.connect(filter)
      loop.start()
    } catch {
      s.beat = false
    }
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
  function shout(db: number, mega: boolean) {
    const level = tier(db)
    mix(level)
    const power = (0.055 + level * 0.055) * (mega ? 1.35 : 1)
    const span = mega ? 0.34 : 0.18
    sound(0, 0, 0.13, power, 0, 'noise', 3700)
    for (const [j, formant] of [830, 370, 670].entries()) {
      sound(212 + Math.random() * 34, 144, span * 1.53, power, j * span, 'sawtooth', formant)
    }
    if (level >= 2 || mega) sound(111, 34, 0.46, power * 1.48)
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
    if (speech && s.voice && !s.mute && (mega || now - lastTalk > 0.74)) {
      lastTalk = now
      speech.cancel()
      const line = new SpeechSynthesisUtterance(mega ? 'Fuuuh you Daaave!' : 'Fuh you Dave!')
      line.lang = 'en-US'
      line.volume = Math.min(0.8, 0.15 + level * 0.129 + (mega ? 0.18 : 0))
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
    speech: !!speech,
    ding: () => sound(1360, 1330, 0.64, 0.17),
    brakes: () => sound(0, 0, 0.94, 0.33, 0, 'noise', 1950),
  }
}
