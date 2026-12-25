import { canvas } from './blocks'

// Zenith to horizon, then the near skyline, the light in the sky, and the cabin's shadow and highlight casts.
type Sky = {
  bands: string
  skyline: string
  disc: string
  night?: boolean
  shade: [number, number, number]
  sunlit: [number, number, number]
  hemi: number
  pool: number
}
export const skies: Sky[] = [
  { bands: '#3b2a70 #74388a #c24f82 #f4735f #ffa056 #ffcf78', skyline: '#3a2558', disc: '#fff0a0', shade: [0.92, 0.66, 1.06], sunlit: [1.17, 1, 0.8], hemi: 0xfffaff, pool: 0xffb44f },
  { bands: '#140f44 #2b1a73 #57299a #a23cb0 #ee5aa6 #ff9fb2', skyline: '#241552', disc: '#ffd0e4', shade: [0.68, 0.58, 1.28], sunlit: [1.12, 0.93, 1.1], hemi: 0xe2d6ff, pool: 0x48ffe3 },
  { bands: '#28467a #4b6fa0 #8f96b0 #e2a78f #ffc48b #ffe4a8', skyline: '#3c4468', disc: '#fff3c4', shade: [0.84, 0.76, 1.02], sunlit: [1.13, 1.05, 0.84], hemi: 0xf1f5ff, pool: 0xffe48f },
  { bands: '#7286ab #8ea2c4 #a9bbd8 #c3d2e8 #dbe6f4 #f1f6fc', skyline: '#6f83a8', disc: '#ffffff', shade: [0.7, 0.8, 1.14], sunlit: [1.02, 1.05, 1.1], hemi: 0xe8f1ff, pool: 0xd6e8ff },
  { bands: '#060925 #0a1136 #0f1c50 #162f6c #20467f #2d628e', skyline: '#0a1030', disc: '#e6eeff', night: true, shade: [0.52, 0.6, 1.16], sunlit: [1.14, 1.04, 0.92], hemi: 0xffe6cf, pool: 0x589aff },
  { bands: '#1c0a2e #45103f #7d1c46 #b93445 #e6573c #ff8d4a', skyline: '#2a0d2e', disc: '#ffb27a', shade: [0.86, 0.5, 0.86], sunlit: [1.22, 0.92, 0.8], hemi: 0xffd9cf, pool: 0xff4a3a },
  { bands: '#3f9fe0 #63b8ec #8bcdf2 #b2e0f6 #d5eff8 #f2fbf2', skyline: '#7fb59a', disc: '#fffdf0', shade: [0.78, 0.88, 1.02], sunlit: [1.1, 1.08, 0.94], hemi: 0xffffff, pool: 0xfff2c0 },
  { bands: '#080618 #130d33 #221850 #33276e #4a3b8c #6d5fa8', skyline: '#0b0820', disc: '#c9c4ff', night: true, shade: [0.56, 0.52, 1.24], sunlit: [1.08, 1.02, 1.1], hemi: 0xdcd6ff, pool: 0x8f9bff },
  { bands: '#571b6c #9f2b6d #e44c51 #ff8834 #ffbf3a #ffee80', skyline: '#5c1f55', disc: '#fffbb0', shade: [0.98, 0.58, 0.86], sunlit: [1.24, 1.02, 0.66], hemi: 0xfff4cf, pool: 0xffdf33 },
  { bands: '#07021c #1a0638 #3a0d63 #6b1c94 #a93bc4 #f07be0', skyline: '#12042c', disc: '#f6d8ff', night: true, shade: [0.72, 0.5, 1.3], sunlit: [1.14, 0.96, 1.18], hemi: 0xf0dcff, pool: 0xd77bff },
]

const grid = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export function paintSky(sky: CanvasRenderingContext2D, { bands: list, skyline, disc, night }: Sky, flash = 0) {
  const bands = list.split(' ')
  const dot = (color: string, x: number, y: number, w: number, h: number) => {
    sky.fillStyle = color
    sky.fillRect(x, y, w, h)
  }
  for (let y = 0; y < 160; y++)
    for (let x = 0; x < 256; x++) {
      const depth = Math.min(4.99, (y / 100) * 5 + flash)
      const mix = depth % 1 > 0.18 + ((grid[(y % 4) * 4 + (x % 4)] + 0.5) / 16) * 0.64
      dot(bands[Math.floor(depth) + Number(mix)], x, y, 1, 1)
    }
  const r = night ? 6 : 14
  for (let y = -r; y <= r; y++) {
    // The sun melts into scanlines; the moon loses a bite.
    if (!night && y > 1 && y % 4 === 2) continue
    const half = Math.round(Math.sqrt(r * r - y * y))
    dot(disc, 200 - half, 40 + y, half * 2, 1)
    const bite = night ? Math.round(Math.sqrt(Math.max(0, 26 - (y + 2) ** 2))) : 0
    if (bite) dot(bands[1], 203 - bite, 40 + y, bite * 2, 1)
  }
  for (let j = 0; j < 44; j++) {
    const x = (j * 43) % 256,
      y = (j * 61) % 58
    if (night) {
      dot(j % 5 ? '#8fa8e8' : '#ffffff', x, y, 1, 1)
      if (j % 11 === 0) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) dot('#c9d6ff80', x + a, y + b, 1, 1)
    } else if (j % 5 === 0) {
      const w = 22 + (j % 3) * 9
      const under = bands[Math.min(5, Math.floor(y / 20) + 2)]
      dot(under, x + 6, y - 3, w * 0.4, 1)
      dot(under, x + 3, y - 2, w * 0.7, 1)
      dot(under, x, y - 1, w, 1)
      dot(bands[5], x + 2, y, w - 1, 1)
      dot(bands[5], x + 9, y + 1, w * 0.5, 1)
    }
  }
  // Two rows of skyline, the near one with its lights on.
  for (const near of [false, true])
    for (let j = 0; j < 40; j++) {
      const w = near ? 11 : 8,
        x = j * w - (near ? 4 : 0),
        top = (near ? 87 : 78) - ((j * (near ? 7 : 13)) % (near ? 13 : 21))
      dot(near ? skyline : bands[night ? 1 : 2], x, top, w, 160)
      if (j % 3 === 0) dot(near ? skyline : bands[night ? 1 : 2], x + 3, top - 4, 1, 4)
      if (near)
        for (let k = 0; k < 6; k++)
          if ((j * 7 + k * 5) % 3) dot((j * 5 + k * 3) % 4 ? '#ffc65c' : '#ff8d5c', x + 2 + (k % 3) * 3, top + 3 + Math.floor(k / 3) * 4, 1, 2)
    }
}
export const skyCanvas = () => canvas(256, 160)
