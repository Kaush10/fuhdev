import * as T from 'three'
import { box, canvas, group, texture } from './blocks'
import type { Ride } from '../game'

export function effects(bus: T.Group) {
  const rings = Array.from({ length: 6 }, (_, n) => {
    const g = group(bus)
    for (let i = 0; i < 44; i++) {
      const a = (i * Math.PI) / 22
      box(g, n % 2 ? 0xffed4e : 0x6ffbff, Math.cos(a), Math.sin(a), 0, 0.049, 0.163, 0.062, true, a)
      if (i % 3 === 0) box(g, 0xfffbde, Math.cos(a) * 1.16, Math.sin(a) * 1.16, 0, 0.074, 0.094, 0.054, true)
    }
    return g
  })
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
  function caption(words: string, color: string) {
    const c = canvas(374, 60)
    c.font = 'italic 900 32px sans-serif'
    c.textAlign = 'center'
    c.lineWidth = 10
    c.lineJoin = 'round'
    c.strokeStyle = '#10162f'
    c.strokeText(words, 187, 42)
    c.fillStyle = color
    c.fillText(words, 187, 42)
    const tag = new T.Sprite(new T.SpriteMaterial({ map: texture(c), depthWrite: false }))
    bus.add(tag)
    return tag
  }
  const words = caption('FUH YOU DEV!', '#fff9cf')
  const dave = caption('DAVE!!', '#72faff')
  const roar = caption('FUUUH YOU DAAAVE!!', '#ffe128')
  const shouts = [words, dave, roar]
  for (const line of shouts) {
    line.material.depthTest = false
    line.renderOrder = 1
  }
  const hype = caption('OHHH!', '#ffe836')
  const chant = caption('AYYY!', '#72fff6')
  let shower = 0
  let age = 10,
    mega = false,
    calls = 0
  return {
    reward() {
      shower = 1.4
    },
    yell(charged: boolean) {
      calls++
      age = 0
      mega = charged
    },
    frame(t: number, dt: number, s: Ride, level: number, echo: number, cam: number) {
      age += dt
      const flashmob = !!s.owned[9],
        crash = s.crash > 0
      shower -= dt
      const burst = shower > 0 || crash || (mega && age < 1.1)
      const hit = Math.max(0, 1 - age * 1.42)
      bolts.visible = (flashmob || level >= 4) && (hit > 0.18 || Math.sin(t * 12) > 0.71)
      bolts.position.z = cam === 1 ? -5 : 0
      bolts.scale.x = 1.01 + Math.sin(t * 31) * 0.108
      rings.forEach((g, i) => {
        const back = i === 5
        const travel = back ? (echo - 1) * 2.44 : i === 0 ? echo : age * 1.56 - i * 0.11
        const count = burst ? 5 : Math.min(5, 1 + level)
        g.visible = back ? travel >= 0 && travel <= 1 : travel >= 0 && travel <= 1 && i < count
        if (!g.visible) return
        g.position.set(
          0,
          1.947 + 0.718 * (back ? 1 - travel : travel),
          back ? -6.14 + travel * 7.54 : 2.48 - 8.62 * travel,
        )
        g.rotation.z = t * 4
        g.scale.setScalar((0.37 + travel * 0.657 + level * 0.103) * (burst ? 1.269 : 1) * (back ? 1.36 : 1))
      })
      pixels.visible = burst || level > 2 || s.frenzy > 0
      if (pixels.visible) {
        seeds.forEach(({ x, y, z }, i) => {
          const f = (y + t * 0.63) % 1
          const size = (burst ? 0.077 : 0.052) * (1 - f)
          dummy.scale.set(size, size * 1.52, size)
          if (crash) dummy.position.set(x * f * 7, 1.92 + f * Math.sin(z * 125) * 2.41, -3.8 + z * f * 5)
          else dummy.position.set(x * 3, 0.6 + 2.88 * f, z * 7.11 - 4.05)
          dummy.rotation.z = t * 6 + i
          dummy.updateMatrix()
          pixels.setMatrixAt(i, dummy.matrix)
        })
        pixels.instanceMatrix.needsUpdate = true
      }
      const tag = mega ? roar : calls % 3 === 0 ? dave : words
      for (const line of shouts) line.visible = line === tag && age < 0.8 && !crash
      tag.position.set(
        0,
        cam === 1 ? 1.08 + age * 0.83 : cam === 2 ? 2.357 + age : 1.672 + age * 0.67,
        cam === 1 ? -2.56 : cam === 2 ? 1 - age * 4 : 1.45 - age * 5,
      )
      tag.material.rotation = calls % 2 ? 0.081 : -0.068
      tag.scale.set(3.19, 0.52, 1).multiplyScalar((mega ? 1.37 : 0.917) + level * 0.083)
      hype.visible = !!s.owned[1] && Math.sin(t * 11 + 8) > 0.34
      hype.position.set(-1.04, 2.78, 3)
      hype.scale.set(2.13, 0.36, 1)
      chant.visible = !!s.owned[6] && Math.sin(t * 9) > 0
      chant.position.set(1.49, 2.04, -0.39)
      chant.scale.set(2.56, 0.42, 1)
      return hit
    },
  }
}
