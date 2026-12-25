import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, cabin, canvas, group, texture } from './blocks'
import { measure, write } from './glyphs'
import type { Ride } from '../game'

// The meter climbs cyan, green, yellow, red. The wave down the aisle matches it.
export const tierColors = [
  0x6ffbff, 0x6ffbff, 0x6dffb0, 0xffe02f, 0xffb52a, 0xff8a2a, 0xff5a3c, 0xff4a78, 0xff48a8, 0xe05cff, 0xa87bff, 0xfff3b0,
]
const front = 2.9,
  glass = -6.14,
  speed = 24.5

type Shock = {
  z: number
  power: number
  fired: boolean
  passes: (z: number) => boolean
}
export type Moment = {
  t: number
  dt: number
  // Visual force, 0 to 6, and the loudness tier behind it, 0 to 11.
  level: number
  tier: number
  hit: number
  pulse: number
  inhale: number
  mega: number
  shock: Shock
}

// A pair of brackets reads as sound and keeps the rider between them clear.
function brackets() {
  const pieces = []
  for (const side of [0, Math.PI])
    for (let i = -5; i <= 5; i++) {
      const a = side + i * 0.155
      const size = 1 - Math.abs(i) * 0.09
      pieces.push(
        new T.BoxGeometry(0.105 * size, 0.165, 0.07)
          .rotateZ(a)
          .translate(Math.cos(a), Math.sin(a), 0),
      )
    }
  return mergeGeometries(pieces)
}

export function effects(bus: T.Group, calm: () => boolean) {
  const arc = brackets()
  const rings = Array.from({ length: 5 }, () => {
    const ring = new T.Mesh(arc, new T.MeshBasicMaterial())
    const g = group(bus)
    g.add(ring)
    return { g, color: ring.material.color }
  })
  const rebound = group(bus)
  const halo = canvas(48, 48)
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 48; x++) {
      const edge = 1 - Math.abs(Math.hypot(x - 23.5, y - 23.5) - 17.5) / 6
      if (edge > ((x % 2) * 2 + (y % 2) * (3 - (x % 2) * 2)) / 4) {
        halo.fillStyle = '#ffffffb8'
        halo.fillRect(x, y, 1, 1)
      }
    }
  const pulse = new T.MeshBasicMaterial({
    map: texture(halo),
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  rebound.add(new T.Mesh(new T.PlaneGeometry(2.58, 2.58), pulse))
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    box(rebound, 0xfffbce, Math.cos(a), Math.sin(a), 0, 0.058, 0.146, 0.097, true, a)
  }
  const bolts = group(bus)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      let x = side * (0.91 + 0.526 * j)
      const z = 1.52 + j * 0.475
      for (let k = 0; k < 8; k++) {
        const dx = side * (k % 2 ? -0.156 : 0.122)
        const dy = 0.196 + (k % 3) * 0.036
        const y = 0.99 + k * 0.236
        box(
          bolts,
          k % 3 ? 0xffd315 : 0xffffaa,
          x + dx * 0.5,
          y,
          z,
          0.029,
          Math.hypot(0.245, dx) + 0.021,
          0.034,
          true,
          -Math.atan2(dx, dy),
        )
        x += dx
      }
    }
  }
  const pixels = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 156)
  pixels.frustumCulled = false
  bus.add(pixels)
  const dummy = new T.Object3D()
  const seeds = Array.from({ length: pixels.count }, (_, i) => {
    pixels.setColorAt(i, new T.Color([0xffb01d, 0xffef67, 0x42ecff, 0xffffff][i % 4]))
    return new T.Vector3(Math.random() - 0.5, Math.random(), Math.random())
  })
  function caption(words: string) {
    const c = canvas(measure(words) * 3 + 8, 29)
    for (const [x, y] of [
      [1, 4],
      [7, 4],
      [4, 1],
      [4, 7],
      [2, 2],
      [6, 2],
      [2, 6],
      [6, 6],
    ])
      write(c, words, x, y, '#10162f', 3)
    write(c, words, 4, 4, '#82ffbc', 3)
    const tag = new T.Sprite(new T.SpriteMaterial({ map: texture(c), depthWrite: false, depthTest: false }))
    tag.scale.set((0.56 * c.canvas.width) / 29, 0.56, 1)
    tag.renderOrder = 2
    bus.add(tag)
    return tag
  }
  const blast = group(bus)
  for (let i = 0; i < 64; i++) {
    const a = (i * Math.PI) / 32
    box(blast, i % 4 ? 0xffd21f : 0xffffeb, Math.cos(a), Math.sin(a), 0, 0.064, 0.085, 0.075, true, a)
  }
  const steps = [2, 3, 5, 7]
  const returns = [...steps, ...steps.map((n) => n * 2)].map((n) => caption(n + '×'))
  let shower = 0,
    previous = front,
    called = false
  const shock: Shock = {
    z: glass - 9,
    power: 0,
    fired: false,
    passes: (z) => previous > z && shock.z <= z,
  }
  let age = 10,
    mega = false,
    finale = 0
  return {
    returns,
    shock,
    get overcharge() {
      return mega ? Math.max(0, 1 - age * 1.23) : 0
    },
    reward() {
      shower = 1.4
    },
    yell(charged: boolean, finish: boolean) {
      if (finish) finale = 1.18
      age = 0
      mega = charged
      called = true
    },
    frame(
      t: number,
      dt: number,
      s: Ride,
      level: number,
      color: number,
      echo: number,
      cam: number,
      next: number,
      eye: number,
    ) {
      age += dt
      const crash = s.crash > 0
      shower -= dt
      finale -= dt
      const pop = finale > 0
      const travel = pop ? 1 - finale / 1.18 : 8 - s.bass
      blast.visible = pop || travel < 1
      if (blast.visible) {
        const across = Math.min(1, travel * 2.6)
        blast.position.set(pop ? 0 : -1.96 * (1 - across), 2.43, pop ? -3 + travel * 9 : 0.56 - travel * 6)
        blast.scale.setScalar(pop ? 0.45 + travel * 4.2 : 0.16 + across * 1.43)
        blast.rotation.set(0, cam === 2 ? 0.42 : 0, t * 4)
      }
      const burst = shower > 0 || crash || (mega && age < 1.1)
      const hit = Math.max(0, 1 - age * 1.42)
      // Rapid taps wait for the last wave to clear Dev, so mashing never cancels a hit.
      shock.fired = called
      if (called && shock.z < -4.4) {
        previous = shock.z = front
        shock.power = mega ? 1.7 : 1
      } else {
        previous = shock.z
        shock.z -= speed * dt
      }
      called = false
      const bounce = 0.55
      const returning = echo >= bounce
      const back = Math.min(1, (echo - bounce) / (1 - bounce))
      const { wave, waveTint } = cabin
      if (shock.z > glass - 1.5) {
        wave.value.set(shock.z, calm() ? 0 : (0.014 + level * 0.017) * shock.power, 0.34 + level * 0.1)
        waveTint.value.setHex(color)
      } else if (returning) {
        wave.value.set(glass + back * 8.62, 0, 0.3)
        waveTint.value.setHex(0x82ffbc)
      } else wave.value.z = wave.value.y = 0
      bolts.visible = (!!s.owned[9] || level >= 5) && hit > 0.46 && Math.sin(t * 40) > -0.3
      bolts.position.z = cam === 1 ? -5 : 0
      bolts.scale.x = 1.01 + Math.sin(t * 31) * 0.108
      // The wave reaches the glass just past halfway and arrives up front on the tap beat.
      const count = burst ? 5 : 1 + Math.ceil(level * 0.7)
      for (let i = 0; i < rings.length; i++) {
        const { g, color: ink } = rings[i]
        const travel = i ? age * 2.84 - i * 0.115 : echo / bounce
        const z = 2.48 - 8.62 * travel
        g.visible = travel >= 0 && travel <= 1 && i < count && (cam === 2 || z < eye - 2.7)
        if (!g.visible) continue
        ink.setHex(i % 2 ? 0xfffbe0 : color)
        g.position.set(0, 1.947 + 0.5 * travel, z)
        g.rotation.y = cam === 2 ? 0.5 : 0
        g.scale.setScalar((0.62 + travel * 0.7 + level * 0.115 + i * 0.05) * (burst ? 1.2 : 1))
      }
      rebound.visible = returning
      const activeTag = returns[(s.encore ? steps.length : 0) + steps.indexOf(next)]
      for (const tag of returns) tag.visible = returning && tag === activeTag
      if (returning) {
        const z = glass + back * 8.62
        rebound.position.set(0, 2.665 - 0.718 * back, z)
        rebound.rotation.set(0, cam === 2 ? 0.56 : 0, -t * 3.7)
        rebound.scale.setScalar(1.07 + 0.22 * back + 0.14 * Math.sin(Math.PI * back))
        pulse.color.setHex(echo >= 1 ? 0x31ff85 : next >= 5 ? 0xffaa23 : 0x2bedff)
        activeTag.position.set(0, rebound.position.y - 0.91, z)
      }
      // From Window Wrecker up, every yell also blows loose homework down the aisle.
      const gust = level >= 3 && age < 1.1
      pixels.visible = burst || gust || s.encore > 0 || s.frenzy > 0
      if (pixels.visible) {
        const spread = pop ? Math.sqrt(1 - finale / 1.18) : 0
        for (let i = 0; i < seeds.length; i++) {
          const { x, y, z } = seeds[i]
          if (gust && !burst) {
            const page = i % 4 === 3
            const far = 2.3 - age * (6.5 + z * 7)
            const fade = far > eye - 1.5 || far < -5.9 || i > 40 + level * 18 ? 0 : 1 - age / 1.1
            dummy.scale.set((page ? 0.17 : 0.045) * fade, (page ? 0.22 : 0.045) * fade, 0.014)
            dummy.position.set(x * 3.7, 0.7 + y * 2.3 + Math.sin(age * 7 + i) * 0.26, far)
            dummy.rotation.set(age * (4 + z * 9), age * 7 + i, i)
          } else {
            const f = (y + t * 0.63) % 1
            const size = (pop ? 0.094 : burst ? 0.077 : 0.052) * (1 - f)
            dummy.scale.set(size, size * 1.52, size)
            if (pop) {
              dummy.position.set(x * spread * 8, 2 + spread * (y * 8 - 1 - spread * 6), -3.5 + z * spread * 9)
            } else if (crash)
              dummy.position.set(x * f * 7, 1.92 + f * Math.sin(z * 125) * 2.41, -3.8 + z * f * 5)
            else dummy.position.set(x * 3, 0.6 + 2.88 * f, z * 7.11 - 4.05)
            dummy.rotation.set(0, 0, t * 6 + i)
          }
          dummy.updateMatrix()
          pixels.setMatrixAt(i, dummy.matrix)
        }
        pixels.instanceMatrix.needsUpdate = true
      }
      return hit
    },
  }
}
