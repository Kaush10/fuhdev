const letters: Record<string, string[]> = {
  F: ['11111', '11111', '11000', '11110', '11000', '11000', '11000'],
  U: ['11011', '11011', '11011', '11011', '11011', '11011', '01110'],
  H: ['11011', '11011', '11011', '11111', '11011', '11011', '11011'],
  Y: ['110011', '110011', '110011', '011110', '001100', '001100', '001100'],
  O: ['01110', '11011', '11011', '11011', '11011', '11011', '01110'],
  D: ['11110', '11111', '11011', '11011', '11011', '11111', '11110'],
  E: ['11111', '11111', '11000', '11110', '11000', '11111', '11111'],
  V: ['110011', '110011', '110011', '110011', '110011', '011110', '001100'],
  '!': ['11', '11', '11', '11', '11', '00', '11'],
}
function line(text: string, x: number, y: number, size: number, fill: string) {
  let path = '',
    offset = 0
  for (const letter of text) {
    if (letter === ' ') {
      offset += 1.6
      continue
    }
    const glyph = letters[letter]
    glyph.forEach((row, j) => {
      for (const match of row.matchAll(/1+/g))
        path += 'M' + (offset + match.index) + ' ' + j + 'h' + match[0].length + 'v1H' + (offset + match.index) + 'Z'
    })
    offset += glyph[0].length + 1
  }
  return `<g transform="translate(${x} ${y}) scale(${size})">
    <path d="${path}" transform="translate(.2 .86)" stroke="#0b102b" stroke-width="1.06"/>
    <path d="${path}" stroke="#0b102b" stroke-width=".91"/>
    <path d="${path}" transform="translate(0 .5)" fill="${fill === 'honey' ? '#db501e' : '#159dda'}"/>
    <path d="${path}" fill="url(#${fill})"/></g>`
}
export const logo = `<svg viewBox="0 0 440 270" aria-hidden="true">
  <defs>
    <linearGradient id="cream" x2="0" y2="1"><stop stop-color="#fffdf0"/><stop offset=".68" stop-color="#fffdf0"/><stop offset=".69" stop-color="#baf2ff"/></linearGradient>
    <linearGradient id="honey" x2="0" y2="1"><stop stop-color="#fff469"/><stop offset=".59" stop-color="#ffdc23"/><stop offset=".6" stop-color="#ffb51f"/></linearGradient>
  </defs>
  <g transform="translate(32 33) rotate(-5) skewX(-8)">
  ${line('FUH YOU', 0, 0, 10.1, 'cream')}
  ${line('DEV!', 7, 82, 17.9, 'honey')}
  </g>
</svg><span>Tycoon</span>`
