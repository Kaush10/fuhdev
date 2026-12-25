import { canvas } from './blocks'
import { center, write } from './glyphs'

const size = 512
const sheet = [
  ['fabric', 0, 0, 48, 48],
  ['cushion', 48, 0, 48, 24],
  ['shell', 96, 0, 48, 48],
  ['scratched', 144, 0, 48, 48],
  ['wall', 192, 0, 64, 32],
  ['heater', 256, 0, 64, 32],
  ['floor', 0, 48, 64, 64],
  ['ribs', 64, 48, 32, 64],
  ['ceiling', 96, 48, 128, 64],
  ['hatch', 224, 48, 128, 64],
  ['vent', 352, 48, 128, 64],
  ...[
    'quiet',
    'map',
    'squirrel',
    'hearing',
    'lost',
    'corn',
    'roommate',
    'boba',
    'tutor',
    'illini',
  ].map((name, i) => [name, (i % 5) * 102, 112 + Math.floor(i / 5) * 28, 100, 26] as const),
] as const
type Print = (typeof sheet)[number][0]

// UVs sit a hair inside each region so neighbouring prints never show at an edge.
export const prints = Object.fromEntries(
  sheet.map(([name, x, y, w, h]) => [
    name,
    [(x + 0.03) / size, 1 - (y + h - 0.03) / size, (w - 0.06) / size, (h - 0.06) / size],
  ]),
) as Record<Print, number[]>

const speck = (n: number) => Math.abs(Math.sin(n * 91.7) * 43758.5) % 1
const sprites = {
  squirrel: [
    '.......bbb....',
    '......bbbbb...',
    '.a.a..bbabbb..',
    '.aaaa.bbaabb..',
    'aakaa..baabb..',
    'kaaaaa..aabb..',
    '.aaaaaa.abb...',
    '..cccaaabb....',
    '.nncccaaab....',
    'nnncccaaaa....',
    '.nnccaaaaa....',
    '...aaaaaaa....',
    '..aaa.aaaa....',
  ],
  corn: ['...gg..', '..yyg..', '.yoyyg.', '.yyoyg.', 'gyoyyg.', 'gyyoyg.', 'gyoyyg.', 'gyyoyg.', 'gyoyyg.', '.gyyg..', '..gg...'],
  boba: ['....r...', '....r...', 'wwwwwwww', '.tttttt.', '.tttttt.', '.tttttt.', '.tktkkt.', '..ktkt..', '..tkkt..', '..wwww..'],
  ear: ['.sss...', 's...s..', 's.s..s.', 's..s.s.', '.s.s.s.', '...s.s.', '.sss.s.', '.s..s..', '..ss...'],
  phone: ['kkkkkk', 'k????k', 'k????k', 'k?rr?k', 'k????k', 'kkwwkk', 'kkkkkk'],
}
const dyes: Record<string, string> = {
  a: '#a35a2c',
  b: '#d78d4c',
  c: '#ffe3b4',
  k: '#1b1730',
  n: '#6d3f22',
  g: '#3f9b47',
  y: '#ffd53d',
  o: '#ff9f1f',
  r: '#ff4f4f',
  w: '#fff8e6',
  t: '#d59a6a',
  s: '#ffd2ac',
  '?': '#7fd4ff',
}

export function paintPrints() {
  const c = canvas(size, size)
  const at = Object.fromEntries(sheet.map(([name, x, y, w, h]) => [name, { x, y, w, h }])) as Record<
    Print,
    { x: number; y: number; w: number; h: number }
  >
  function on(name: Print, draw: (w: number, h: number) => void) {
    const { x, y, w, h } = at[name]
    c.setTransform(1, 0, 0, 1, x, y)
    draw(w, h)
  }
  function dot(color: string, x: number, y: number, w = 1, h = 1) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function sprite(name: keyof typeof sprites, x: number, y: number) {
    sprites[name].forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && dot(dyes[ch], x + i, y + j)))
  }

  // Transit moquette: a woven navy ground, flecked so spilled boba never shows.
  function weave(w: number, h: number) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) dot(['#1b4aa3', '#173f90', '#2156b4', '#173f90'][(x + y * 2) % 4], x, y)
    const thread = ['#ff7a2f', '#3fc3ee', '#ffd04a', '#5fe0c0', '#0e2a68', '#0e2a68', '#f7efd6']
    for (let row = 0; row * 6 < h; row++)
      for (let col = 0; col * 7 < w; col++) {
        const n = row * 13 + col * 5
        const x = col * 7 + (row % 2) * 3 + Math.floor(speck(n) * 2),
          y = row * 6 + 1 + Math.floor(speck(n + 9) * 2)
        const color = thread[Math.floor(speck(n + 3) * thread.length)]
        const lean = n % 2 ? 1 : -1
        for (let k = 0; k < 3; k++) dot(color, x + k * lean + 1, y + k, 2, 1)
      }
  }
  on('fabric', (w, h) => {
    weave(w, h)
    dot('#0d2a69', 0, 0, w, 2)
    dot('#4c8fe6', 2, 2, w - 4, 1)
    dot('#0d2a69', 0, 0, 2, h)
    dot('#0d2a69', w - 2, 0, 2, h)
    for (let y = 4; y < h; y += 3) dot('#0d2a69', w / 2, y, 1, 2)
    dot('#0d2a6966', 2, h - 9, w - 4, 9)
  })
  on('cushion', (w, h) => {
    weave(w, h)
    dot('#4c8fe6', 0, h - 3, w)
    dot('#0d2a69', 0, h - 2, w, 2)
  })
  for (const name of ['shell', 'scratched'] as const)
    on(name, (w, h) => {
      dot('#1f62b8', 0, 0, w, h)
      dot('#3c8ae0', 0, 0, w, 2)
      dot('#17498f', 3, 5, w - 6, h - 9)
      dot('#1b57a6', 4, 6, w - 8, h - 11)
      for (const x of [5, w - 7]) for (const y of [7, h - 8]) dot('#9ec9f2', x, y, 2, 2)
      if (name === 'scratched') {
        write(c, 'DEV WAS', 5, 12, '#d8ecff')
        write(c, 'HERE', 9, 21, '#d8ecff')
        write(c, 'NO', 14, 32, '#ffcf3f')
      } else {
        dot('#ff6a2a', 12, 14, 24, 17)
        dot('#fff6df', 13, 15, 22, 15)
        write(c, '22', 15, 19, '#1746a0')
        write(c, '♥', 28, 19, '#ff4f4f')
        for (let k = 0; k < 9; k++) dot('#2a6cc4', 8 + k * 3, 40 - (k % 3), 3, 1)
      }
    })
  for (const name of ['wall', 'heater'] as const)
    on(name, (w, h) => {
      dot('#2b74b8', 0, 0, w, 20)
      dot('#5da9e4', 0, 0, w, 1)
      for (let k = 0; k < 42; k++)
        dot(k % 3 ? '#266aab' : '#3580c6', Math.floor(speck(k) * w), 2 + Math.floor(speck(k + 60) * 16), 3, 1)
      dot('#143f74', 0, 18, w, 2)
      dot('#7f95b0', 0, 20, w, 12)
      dot('#a9bdd2', 0, 20, w, 1)
      dot('#566b88', 0, 29, w, 3)
      for (let k = 0; k < 14; k++)
        dot('#677d9a', Math.floor(speck(k + 200) * w), 22 + Math.floor(speck(k + 9) * 6), 4, 1)
      dot('#143f74', w - 1, 0, 1, h)
      if (name === 'heater') {
        dot('#1a2744', 8, 21, 48, 9)
        for (let x = 10; x < 55; x += 4) dot('#8ba0ba', x, 22, 2, 7)
      }
    })
  on('floor', (w, h) => {
    dot('#3d4a6b', 0, 0, w, h)
    for (let k = 0; k < 520; k++) {
      const color = ['#33405f', '#4a587c', '#2d3854', '#56668c', '#3fa7b8', '#e08a4a', '#c9c3ad'][
        k % 26 === 0 ? 4 : k % 31 === 0 ? 5 : k % 37 === 0 ? 6 : k % 4
      ]
      dot(color, Math.floor(speck(k) * w), Math.floor(speck(k + 777) * h), 1 + (k % 2), 1)
    }
    dot('#2b3550', 0, 0, w, 1)
  })
  on('ribs', (w, h) => {
    for (let x = 0; x < w; x += 4) {
      dot('#566282', x, 0, 1, h)
      dot('#465271', x + 1, 0, 2, h)
      dot('#323c59', x + 3, 0, 1, h)
    }
    for (let k = 0; k < 26; k++)
      dot('#2c3550', Math.floor(speck(k + 5) * w), Math.floor(speck(k + 31) * h), 2, 1)
    dot('#232c46', 0, 0, w, 2)
    dot('#6c7899', 0, 2, w, 1)
  })
  for (const name of ['ceiling', 'hatch', 'vent'] as const)
    on(name, (w, h) => {
      dot('#dfd2c4', 0, 0, w, h)
      // Cove shadow at the walls, then a stepped spill around each fluorescent run.
      for (let k = 0; k < 6; k++) for (const x of [k * 3, w - 3 - k * 3]) dot(`rgb(120 104 140 / ${0.62 - k * 0.1})`, x, 0, 3, h)
      for (const x of [42, 86])
        for (const [reach, alpha] of [
          [17, 0.22],
          [13, 0.28],
          [9, 0.42],
        ])
          dot(`rgb(255 248 220 / ${alpha})`, x - reach, 0, reach * 2, h)
      dot('#a594a4', 0, 0, w, 1)
      dot('#fff6e4', 0, 1, w, 1)
      for (const x of [24, 63, 103]) dot('#b5a4ac', x, 0, 1, h)
      for (const x of [21, 60, 66, 106]) for (const y of [5, 32, 59]) dot('#9c8a9c', x, y, 2, 2)
      if (name === 'hatch') {
        for (let k = 0; k < 44; k++) {
          const color = k % 8 < 4 ? '#ffc928' : '#231c36'
          for (const [x, y] of [
            [42 + k, 10],
            [42 + k, 52],
            [42, 10 + k],
            [84, 10 + k],
          ])
            dot(color, x, y, 2, 2)
        }
        dot('#c9bcb4', 44, 12, 40, 40)
        dot('#efe4d6', 45, 13, 38, 2)
        dot('#e2372f', 50, 18, 28, 13)
        center(c, 'EXIT', 64, 21, '#fff6df')
        dot('#4a4160', 54, 38, 20, 4)
        dot('#e2372f', 60, 36, 8, 8)
      }
      if (name === 'vent') {
        dot('#8d7f96', 46, 14, 36, 36)
        for (let y = 17; y < 48; y += 5) {
          dot('#3a3150', 49, y, 30, 3)
          dot('#f7ecdc', 49, y + 3, 30, 1)
        }
      }
    })

  function ad(name: Print, bg: string, edge: string) {
    on(name, (w, h) => {
      dot(edge, 0, 0, w, h)
      dot(bg, 1, 1, w - 2, h - 2)
    })
  }
  ad('quiet', '#d8301f', '#fff2d2')
  on('quiet', () => {
    dot('#fff2d2', 6, 5, 16, 16)
    dot('#d8301f', 9, 10, 4, 6)
    for (let k = 0; k < 4; k++) dot('#d8301f', 13 + k, 9 - k, 1, 8 + k * 2)
    for (let k = 0; k < 14; k++) dot('#1b1730', 7 + k, 19 - k, 2, 2)
    write(c, 'NO YELLING', 28, 5, '#fff2d2')
    write(c, 'THIS MEANS U', 28, 15, '#ffc7a0')
  })
  ad('map', '#fff3d6', '#16356f')
  on('map', () => {
    write(c, '22 ILLINI', 5, 4, '#e0521b')
    dot('#e0521b', 6, 15, 88, 2)
    for (let k = 0; k < 8; k++) {
      dot('#16356f', 6 + k * 12, 13, 5, 6)
      dot('#fff3d6', 7 + k * 12, 14, 3, 4)
    }
    write(c, 'U R HERE', 58, 4, '#16356f')
    dot('#9fb4cc', 6, 21, 88, 1)
  })
  ad('squirrel', '#2f7d4c', '#ffe9b5')
  on('squirrel', () => {
    sprite('squirrel', 6, 7)
    write(c, 'SQUIRREL', 25, 5, '#fff3d6')
    write(c, 'FOR SENATE', 25, 15, '#ffd53d')
  })
  ad('hearing', '#0f7f8c', '#d7fff2')
  on('hearing', () => {
    sprite('ear', 8, 8)
    write(c, 'HEARING TEST', 24, 5, '#fff3d6')
    write(c, 'WHAT? WHAT?', 24, 15, '#8effde')
  })
  ad('lost', '#f7efdb', '#c4b697')
  on('lost', () => {
    dot('#c9d6df', 5, 5, 16, 16)
    write(c, '?', 11, 9, '#d8301f')
    write(c, 'LOST:', 26, 5, '#d8301f')
    write(c, 'INDOOR VOICE', 26, 15, '#1b1730')
  })
  ad('corn', '#2c55b5', '#ffd53d')
  on('corn', () => {
    sprite('corn', 7, 7)
    sprite('corn', 16, 9)
    write(c, 'CORN MAZE', 29, 5, '#ffd53d')
    write(c, 'GET LOST $5', 29, 15, '#fff3d6')
  })
  ad('roommate', '#fdf6e0', '#c4b697')
  on('roommate', (w) => {
    center(c, 'ROOMMATE WANTED', w / 2, 3, '#1b1730')
    center(c, 'QUIET ONES ONLY', w / 2, 12, '#a4392c')
    for (let x = 1; x < w; x += 9) {
      dot('#d9cdae', x, 21, 8, 4)
      dot('#8d8368', x + 2, 22, 4, 1)
    }
  })
  ad('boba', '#d3447e', '#ffe3ee')
  on('boba', () => {
    sprite('boba', 7, 8)
    sprite('boba', 17, 8)
    write(c, 'BOBA 2 FOR 2', 29, 5, '#fff3d6')
    write(c, 'WHAT A DEAL', 29, 15, '#ffc2dc')
  })
  ad('tutor', '#ffcb3b', '#7a4a10')
  on('tutor', (w) => {
    center(c, 'CHEM 102 HELP', w / 2, 5, '#1b1730')
    center(c, 'I NEED IT TOO', w / 2, 15, '#b03a12')
  })
  ad('illini', '#f15a22', '#fff3d6')
  on('illini', (w, h) => {
    dot('#13294b', 1, 16, w - 2, h - 17)
    center(c, 'ILLINI', w / 2, 5, '#13294b', 2)
    center(c, 'ILLINI', w / 2 - 1, 4, '#fff3d6', 2)
  })
  c.setTransform(1, 0, 0, 1, 0, 0)
  return c
}
