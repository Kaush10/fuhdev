import * as T from 'three'
import { box, canvas, group, texture } from './blocks'
import type { Ride } from '../game'

export function effects(bus: T.Group) {
  const rings = Array.from({ length: 5 }, (_, n) => {
    const g = group(bus)
    for (let i = 0; i < 44; i++) {
      const a = (i * Math.PI) / 22
      box(g, n % 2 ? 0xffed4e : 0x6ffbff, Math.cos(a), Math.sin(a), 0, 0.049, 0.163, 0.062, true, a)
      if (i % 3 === 0) box(g, 0xfffbde, Math.cos(a) * 1.16, Math.sin(a) * 1.16, 0, 0.074, 0.094, 0.054, true)
    }
    return g
  })
  const rebound = group(bus)
  const halo = canvas(96, 96)
  const glow = halo.createRadialGradient(48, 48, 20, 48, 48, 48)
  glow.addColorStop(0, '#fff0')
  glow.addColorStop(0.54, '#fff7')
  glow.addColorStop(0.61, '#ffff')
  glow.addColorStop(0.72, '#fff7')
  glow.addColorStop(1, '#fff0')
  halo.fillStyle = glow
  halo.fillRect(0, 0, 96, 96)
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
  const blast = group(bus)
  for (let i = 0; i < 64; i++) {
    const a = (i * Math.PI) / 32
    box(blast, i % 4 ? 0xffd21f : 0xffffeb, Math.cos(a), Math.sin(a), 0, 0.064, 0.085, 0.075, true, a)
  }
  const returns = [2, 3, 5, 4, 6, 10].map((n) => {
    const tag = caption(n + '×', '#82ffbc')
    tag.material.depthTest = false
    tag.renderOrder = 2
    return tag
  })
  let shower = 0
  let age = 10,
    mega = false,
    finale = 0
  return {
    returns,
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
    },
    frame(t: number, dt: number, s: Ride, level: number, echo: number, cam: number, next: number) {
      age += dt
      const flashmob = !!s.owned[9],
        crash = s.crash > 0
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
      bolts.visible = (flashmob || level >= 4) && (hit > 0.18 || Math.sin(t * 12) > 0.71)
      bolts.position.z = cam === 1 ? -5 : 0
      bolts.scale.x = 1.01 + Math.sin(t * 31) * 0.108
      // The wave reaches the glass just past halfway and arrives up front on the tap beat.
      const bounce = 0.55
      const count = burst ? 5 : Math.min(5, 1 + level)
      for (let i = 0; i < rings.length; i++) {
        const g = rings[i]
        const travel = i ? age * 2.84 - i * 0.14 : echo / bounce
        g.visible = travel >= 0 && travel <= 1 && i < count
        if (!g.visible) continue
        g.position.set(0, 1.947 + 0.718 * travel, 2.48 - 8.62 * travel)
        g.rotation.z = t * 4
        g.scale.setScalar((0.37 + travel * 0.657 + level * 0.103) * (burst ? 1.269 : 1))
      }
      rebound.visible = echo >= bounce
      const activeTag = returns[(s.encore ? 3 : 0) + (next === 2 ? 0 : next === 3 ? 1 : 2)]
      for (const tag of returns) tag.visible = rebound.visible && tag === activeTag
      if (rebound.visible) {
        const travel = Math.min(1, (echo - bounce) / (1 - bounce))
        const z = -6.14 + travel * 8.62
        rebound.position.set(0, 2.665 - 0.718 * travel, z)
        rebound.rotation.set(0, cam === 2 ? 0.56 : 0, -t * 3.7)
        rebound.scale.setScalar(1.07 + 0.22 * travel + 0.14 * Math.sin(Math.PI * travel))
        pulse.color.setHex(echo >= 1 ? 0x31ff85 : next === 5 ? 0xffaa23 : 0x2bedff)
        activeTag.position.set(0, rebound.position.y - 0.91, z)
        activeTag.scale.set(3.6, 0.6, 1)
      }
      pixels.visible = burst || s.encore > 0 || level > 2 || s.frenzy > 0
      if (pixels.visible) {
        const spread = pop ? Math.sqrt(1 - finale / 1.18) : 0
        for (let i = 0; i < seeds.length; i++) {
          const { x, y, z } = seeds[i]
          const f = (y + t * 0.63) % 1
          const size = (pop ? 0.094 : burst ? 0.077 : 0.052) * (1 - f)
          dummy.scale.set(size, size * 1.52, size)
          if (pop) {
            dummy.position.set(x * spread * 8, 2 + spread * (y * 8 - 1 - spread * 6), -3.5 + z * spread * 9)
          } else if (crash)
            dummy.position.set(x * f * 7, 1.92 + f * Math.sin(z * 125) * 2.41, -3.8 + z * f * 5)
          else dummy.position.set(x * 3, 0.6 + 2.88 * f, z * 7.11 - 4.05)
          dummy.rotation.z = t * 6 + i
          dummy.updateMatrix()
          pixels.setMatrixAt(i, dummy.matrix)
        }
        pixels.instanceMatrix.needsUpdate = true
      }
      return hit
    },
  }
}
