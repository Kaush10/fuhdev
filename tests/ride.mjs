import assert from 'node:assert/strict'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { account, connect, store } from './cloud.mjs'

// npm run qa -- [engine] [scenario]
const [onlyEngine, onlyScenario] = process.argv.slice(2)
const directory = '/tmp/fuhdev-v2-qa'
await mkdir(directory, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const sizes = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 }, compact: { width: 320, height: 568 } }
const key = 'fuhdev.ride.v1'
const clips = JSON.parse(await readFile(new URL('./fixtures/clips.json', import.meta.url), 'utf8'))

// Runs inside the page: remembers every sound that starts, and plays the game the way a person would.
function passenger() {
  // Play to a silent output. Every source still starts and ends on time.
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (to, ...rest) {
    if (!(to instanceof AudioDestinationNode)) return connect.call(this, to, ...rest)
    const hush = new GainNode(to.context, { gain: 0 })
    connect.call(hush, to)
    connect.call(this, hush)
    return to
  }
  window.cues = []
  const files = new WeakMap()
  const bytes = Response.prototype.arrayBuffer
  Response.prototype.arrayBuffer = async function () {
    const data = await bytes.call(this)
    const name = this.url.split('/').pop().replace(/^(crew\d)-.*\.mp3$/, '$1').replace(/\.mp3$/, '')
    files.set(data, name)
    return data
  }
  const decode = BaseAudioContext.prototype.decodeAudioData
  BaseAudioContext.prototype.decodeAudioData = async function (data) {
    const buffer = await decode.call(this, data)
    files.set(buffer, files.get(data))
    return buffer
  }
  const speaking = new Map()
  const stop = AudioBufferSourceNode.prototype.stop
  AudioBufferSourceNode.prototype.stop = function (...args) {
    speaking.delete(this)
    return stop.apply(this, args)
  }
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    const name = files.get(this.buffer)
    const voice = /^(crew|adlib)/.test(name) ? 'crew' : /^(dev|driver|friend|announcer)-/.test(name) ? 'dev' : null
    if (voice) {
      for (const [source, channel] of speaking)
        if (channel === voice) console.error(name + ' overlaps ' + files.get(source.buffer))
      speaking.set(this, voice)
      this.addEventListener('ended', () => speaking.delete(this), { once: true })
    }
    window.cues.push({ name, seconds: this.buffer.duration, rate: this.playbackRate.value, loop: this.loop })
    return start.apply(this, args)
  }
  const $ = (selector) => document.querySelector(selector)
  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }))
  const tap = (code, ms = 34) => {
    key('keydown', code)
    setTimeout(() => key('keyup', code), ms)
  }
  window.mega = () => {
    key('keydown', 'Space')
    requestAnimationFrame(function step() {
      if ($('#lungs').hidden || $('#lungs span').textContent !== 'RELEASE!') return requestAnimationFrame(step)
      key('keyup', 'Space')
    })
  }
  // Taps on the first frame an element picks up a class. A round trip to the test would miss the window.
  window.tapOn = (selector, name) =>
    new Promise((done) => {
      let was = true
      requestAnimationFrame(function step() {
        const is = $(selector).classList.contains(name)
        if (was || !is) {
          was = is
          return requestAnimationFrame(step)
        }
        tap('Space')
        setTimeout(() => done($('#burst b:last-child').textContent), 60)
      })
    })
  let bot = 0
  window.rest = () => {
    bot++
    for (const code of ['Space', 'KeyD', 'KeyS']) key('keyup', code)
  }
  // Yells once per lit beat, holds a mega against AirPods, and waits out a clapback.
  window.yellOnBeat = () => {
    const mine = ++bot
    let lit = false,
      holding = false,
      answered = false
    requestAnimationFrame(function step() {
      if (mine !== bot) return
      requestAnimationFrame(step)
      const beat = $('#yell').classList.contains('beat')
      const rising = beat && !lit
      lit = beat
      // A slip in the way swallows the breath he was holding.
      if ($('dialog').open) {
        if (holding) key('keyup', 'Space')
        holding = false
        return
      }
      if (holding) {
        if ($('#lungs').hidden || $('#lungs span').textContent === 'LUNG OVERCHARGE') return
        key('keyup', 'Space')
        holding = false
        return
      }
      if (!$('#event').hidden && $('#event').dataset.bonus === '2') return
      const move = $('#tactic').hidden ? -1 : Number($('#tactic').dataset.move)
      if (move === 5 && $('#tactic').dataset.phase !== 'open') return
      if (move === 0) {
        key('keydown', 'Space')
        holding = true
      } else if (move === 2) {
        // Ginger only moves for a 3× echo, so follow the ring instead of the beat.
        const ready = $('#echo').classList.contains('ready')
        if ($('#echo').hidden ? rising : ready && !answered) tap('Space')
        answered = ready
      } else if (rising || (move === 5 && !lit)) tap('Space')
    })
  }
  // Walks in, strings hits together, guards now and then, and spends meter when told to.
  window.brawl = (spend = true) => {
    const mine = ++bot
    const plan = ['KeyJ', 'KeyJ', 'KeyJ', 'KeyK', 'KeyJ', 'KeyJ', 'KeyK', 'KeyL', 'KeyJ', 'KeyJ', 'KeyJ', 'KeyU']
    let frame = 0
    key('keydown', 'KeyD')
    requestAnimationFrame(function step() {
      if (mine !== bot) return
      requestAnimationFrame(step)
      frame++
      // Walk into jab range before attempting the opening chain.
      if (!spend) {
        if (frame >= 96) {
          if (frame % 5 === 0) tap('KeyU')
          return
        }
        if (frame >= 30 && !(frame % 5)) tap('KeyJ')
        return
      }
      if (frame % 7) return
      const beat = Math.floor(frame / 7)
      if (beat % 29 === 20) {
        key('keyup', 'KeyD')
        tap('KeyS', 260)
        setTimeout(() => mine === bot && key('keydown', 'KeyD'), 300)
      } else if (spend && $('[data-act=super]').classList.contains('ready')) tap('Space')
      else tap(plan[beat % plan.length])
    })
  }
}

async function board(browser, engine, hasTouch = false) {
  const page = await browser.newPage({ viewport: sizes.desktop, deviceScaleFactor: 2, hasTouch })
  const errors = []
  page.setDefaultTimeout(9000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text().slice(0, 300)))
  page.on('response', (r) => r.status() >= 400 && errors.push(r.status() + ' ' + r.url()))
  await page.addInitScript(passenger)
  const api = account()
  await connect(page, api)
  await page.goto(url)
  await page.waitForFunction(() => document.querySelector('#db').textContent === '32')
  const rider = {
    page,
    api,
    engine,
    errors,
    size: (name) => page.setViewportSize(sizes[name]),
    wait: (ms) => page.waitForTimeout(ms),
    click: (selector) => page.locator(selector).click(),
    press: (k) => page.keyboard.press(k),
    text: (selector) => page.locator(selector).innerText(),
    // Looks every frame, because some of these are on screen for a third of a second.
    see: (selector, text = '', timeout = 15000) =>
      page
        .waitForFunction(([selector, text]) => [...document.querySelectorAll(selector)].some((node) => node.checkVisibility() && node.textContent.includes(text)), [selector, text], { timeout })
        .catch(() => assert.fail(`never saw ${selector} ${text}`)),
    gone: (selector) => page.locator(selector).waitFor({ state: 'hidden', timeout: 15000 }),
    state: (k = key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), k),
    async heard(name) {
      await page.waitForFunction(([name, seconds]) => window.cues.some((cue) => cue.name === name && Math.abs(cue.seconds - seconds) < 0.06), [name, clips[name]], { timeout: 6000 }).catch(() => assert.fail('never heard ' + name))
    },
    async store(value) {
      // Leaving the page saves the running ride, so swap the save in from a page that has none.
      await page.reload()
      await page.evaluate(([k, value]) => localStorage.setItem(k, value), [key, value])
      await page.reload()
      await page.waitForFunction(() => document.querySelector('#db').textContent)
    },
    // Starts from a brand-new save with a few fields changed.
    async seed(patch = {}, away = 0, hop = true) {
      const { fresh } = rider
      const save = { ...fresh, intro: true, ...patch, saved: Date.now() - away }
      for (const [name, list] of Object.entries(patch)) if (Array.isArray(list)) save[name] = fresh[name].map((n, i) => list[i] ?? n)
      await rider.store(JSON.stringify(save))
      if (hop) await rider.click('#hop')
    },
    async shot(label) {
      await page.evaluate(() => document.fonts.ready)
      const wrong = await page.evaluate(() => {
        for (const node of document.querySelectorAll('#strikes-pad button, #pad i')) {
          if (!node.checkVisibility() || document.querySelector('dialog').open) continue
          const { x, y, width, height } = node.getBoundingClientRect()
          if (!node.contains(document.elementFromPoint(x + width / 2, y + height / 2))) return 'blocked ' + (node.dataset.act ?? node.dataset.dir)
        }
        const gl = document.querySelector('#bus').getContext('webgl2')
        if (gl?.getError()) return 'WebGL error'
        const boxes = [
          ...document.querySelectorAll(
            '#line,.plate,footer>button,#view,#yell,#tactic,#gate,#run,#strikes,#echo,#lungs,#award,#toast,#buff,#prize,#caption,#event[data-bonus="2"],h1,#menu,#account,#skip,#answer,#playtest,.corner,#clock,#pause,#banner,#cut,#readout dl,#readout button,#warning,#pad,#strikes-pad>button,.combo,#hurry,#result,#bar>*,#hub nav button',
          ),
        ]
          .filter((node) => node.checkVisibility({ visibilityProperty: true }))
          .map((node) => ({ node, name: node.id || node.dataset.act || node.dataset.tab || node.className || node.localName, box: node.getBoundingClientRect() }))
          .filter(({ box }) => box.width > 1)
        for (const { node, name, box: a } of boxes) {
          if (a.left < -1 || a.top < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) return name + ' clipped'
          for (const { node: other, name: second, box: b } of boxes)
            if (node !== other && !node.contains(other) && !other.contains(node) && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)
              return name + ' overlaps ' + second
        }
        const panel = document.querySelector('#panel')
        if (!panel.checkVisibility()) return
        if (panel.scrollWidth > panel.clientWidth + 1) return 'hub panel scrolls sideways'
        const items = [...panel.querySelectorAll('button,.ticket,.slot,.facts,.pads,li,canvas')].filter((node) => !node.closest('.detail') && node.checkVisibility())
        const rects = items.map((node) => node.getBoundingClientRect())
        for (let i = 0; i < items.length; i++) {
          if (items[i].scrollWidth > items[i].clientWidth + 2) return 'text spills out of ' + items[i].textContent.trim().slice(0, 30)
          for (let j = i + 1; j < items.length; j++) {
            const [a, b] = [rects[i], rects[j]]
            if (!items[i].contains(items[j]) && a.left < b.right - 3 && b.left < a.right - 3 && a.top < b.bottom - 3 && b.top < a.bottom - 3)
              return items[i].textContent.trim().slice(0, 24) + ' overlaps ' + items[j].textContent.trim().slice(0, 24)
          }
        }
      })
      await page.screenshot({ path: `${directory}/${engine}-${label}@2x.png`, timeout: 15000 })
      assert.equal(wrong, undefined, label + ': ' + wrong)
    },
    async tab(id, view) {
      await rider.click(`#hub nav [data-tab="${id}"]`)
      if (view !== undefined) await rider.click(`#panel [data-do="view"][data-arg="${view}"]`)
    },
  }
  await rider.click('#hop')
  await rider.click('#skip')
  await rider.see('#yell')
  rider.fresh = await rider.state()
  return rider
}

const strong = {
  route: 9, beaten: true, earned: 9e25, aura: 1e26, total: 1e27, peak: 320, yells: 5000,
  owned: Array(16).fill(30), tuned: Array(16).fill(2), boosts: Array(9).fill(true), crew: Array(4).fill(10),
  props: Array(6).fill(true), loadout: [0, 1, 3, 5], stars: Array(10).fill(2), tree: Array(24).fill(true), cred: 500, clout: 5000,
}
const middle = {
  route: 2, aura: 3e8, earned: 2e11, total: 5e12, owned: [22, 31, 28, 18, 14, 9, 6, 3, 1], tuned: [2, 3, 2, 1, 1], boosts: [true, true, true],
  cred: 80, clout: 210, crew: [4, 3, 2, 1], props: [true, true, true], loadout: [0, 1, 2], stars: [3, 2], relics: [true], tree: [true, true], peak: 132,
  yells: 900, megas: 44, crashes: 9, parries: 6, sneaks: 3, counters: 63, stamps: 1023, income: [2e12, 2.4e12, 4e11, 2e11],
}
// Everything a second lap and a long night outside McDonald's can win.
const champ = {
  ...strong, relics: Array(7).fill(true), cups: [1, 2, 3, 1, 2, 3], endless: 9, bestCombo: 16, bestDamage: 74, bestRank: 4,
  hardWins: 2, bossWins: 1, clean: 1, mastery: 2, fights: 30, wins: 22, badge: 0,
}

const starter = [6, 6, 5, 4, 3, 2, 1]

// Each runs in its own browser tab. A second argument means one tab per variant.
const everySize = Object.keys(sizes)
const variants = { intro: everySize, lines: everySize, hub: everySize, driver: everySize, sparring: everySize, cameras: everySize, lab: everySize, reduced: everySize, playtest: everySize, cloud: everySize, arcade: ['hard', 'boss', 'endless'] }
const scenarios = {
  async intro(r, size) {
    await r.size(size)
    await r.store(JSON.stringify({ ...r.fresh, intro: false }))
    await r.wait(500)
    await r.shot('title-' + size)
    await r.click('#hop')
    await r.see('#pow')
    await r.heard('dev-intro-middleschool')
    await r.see('#caption', 'Go back to middle school')
    await r.wait(500)
    await r.shot('intro-shout-' + size)
    await r.heard('sfx-crowd-laugh')
    await r.gone('#pow')
    await r.wait(700)
    await r.shot('intro-stunned-' + size)
    await r.see('#answer')
    await r.wait(250)
    await r.shot('intro-answer-' + size)
    if (size === 'desktop') await r.press('Space')
    else await r.click('#answer')
    await r.see('#burst .first', 'FUH YOU DEV!')
    assert.equal(await r.page.locator('#comic').isVisible(), false)
    await r.heard('crew0')
    await r.see('#yell')
    await r.wait(700)
    await r.shot('intro-handoff-' + size)
    await r.page.locator('#comic').waitFor()
    const saved = await r.state()
    assert.equal(saved.intro, true)
  },

  async replay(r) {
    await r.press('Space')
    await r.press('m')
    await r.tab('setup')
    await r.click('[data-do="intro"]')
    await r.see('#pow')
    await r.press('Escape')
    await r.see('#yell')
    await r.press('m')
    await r.tab('setup')
    await r.click('[data-do="home"]')
    await r.see('#departures')
    assert.equal(await r.text('#hop'), 'CONTINUE RIDE')
    assert.equal(await r.page.locator('#departures button').count(), 6)
    // New Ride takes the next empty seat, so the first ride is still there afterwards.
    await r.click('[data-go="new"]')
    await r.see('#skip')
    await r.press('Escape')
    await r.see('#yell')
    assert.ok(await r.state(key + '.2'))
    assert.equal((await r.state()).yells, 1)
  },

  async ride(r) {
    await r.seed({ owned: [3] })
    await r.press('Space')
    await r.see('#echo')
    for (const factor of [2, 3, 5]) assert.match(await r.page.evaluate(() => window.tapOn('#echo', 'ready')), new RegExp(factor + '× ECHO!'))
    await r.shot('echo-chain')
    await r.heard('sfx-echo-ping')
    await r.page.keyboard.down('Space')
    await r.page.waitForFunction(() => document.querySelector('#lungs span').textContent === 'RELEASE!')
    await r.shot('overcharge')
    await r.page.keyboard.up('Space')
    await r.wait(400)
    await r.page.evaluate(() => window.mega())
    await r.see('#burst b', 'MEGA ECHO')
    await r.heard('sfx-inhale')
    assert.match(await r.page.evaluate(() => window.tapOn('#yell', 'beat')), /ON BEAT/)
    const saved = await r.page.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).megas > 0, key)
    assert.ok(saved)
    const pending = r.page.waitForEvent('download')
    await r.press('p')
    const photo = await pending
    assert.match(photo.suggestedFilename(), /^MTD-.*\.png$/)
    await photo.saveAs(`${directory}/postcard.png`)
    assert.ok((await stat(`${directory}/postcard.png`)).size > 10000)

    await r.seed({ ...strong, route: 0, beaten: false, earned: 1 })
    await r.wait(1100)
    for (const [i, view] of ['aisle', 'dev', 'cutaway', 'orbit', 'devs-pov'].entries()) {
      await r.press(String(i + 1))
      await r.wait(700)
      await r.press('Space')
      await r.wait(160)
      await r.shot('gear16-' + view)
    }
    await r.click('#view')
    await r.click('#choices button:nth-child(2)')
    assert.equal(await r.text('#view'), 'Dev Cam')
    await r.click('#mix')
    assert.equal((await r.state()).mute, true)
    // A lap ends in a full-bus Encore.
    await r.seed({ owned: [4, 4, 3, 2, 1], lapTime: 93.45, damage: 97 })
    await r.see('#buff', 'ENCORE')
    await r.page.evaluate(() => window.yellOnBeat())
    await r.see('#prize', 'ENCORE BREAK')
    await r.page.evaluate(() => window.rest())
    await r.heard('sfx-crashout-boom')
    await r.wait(300)
    await r.shot('encore')
  },

  async lines(r, size) {
    await r.size(size)
    for (let route = 0; route < 10; route++) {
      await r.seed({ owned: starter, route, lapTime: 8.8 + route * 12, peak: 200 })
      await r.wait(1300)
      await r.shot(`line-${route}-aisle-${size}`)
      await r.press('3')
      await r.wait(700)
      await r.shot(`line-${route}-cutaway-${size}`)
      await r.press('5')
      await r.wait(550)
      await r.press('Space')
      // Measure both while the number is still rising, on the same frame.
      const clearance = await r.page.waitForFunction(() => {
        const gain = document.querySelector('#burst b:last-child')
        const echo = document.querySelector('#echo')
        if (gain && !echo.hidden) return { gap: echo.getBoundingClientRect().top - gain.getBoundingClientRect().bottom }
      })
      assert.ok((await clearance.jsonValue()).gap >= 0, 'Echo covers the Aura gain')
      await r.wait(120)
      await r.shot(`line-${route}-crew-${size}`)
      await r.press('2')
      await r.wait(500)
      await r.shot(`line-${route}-dev-${size}`)
    }
  },

  async cameras(r, size) {
    await r.size(size)
    await r.seed({ owned: starter, route: 7, lapTime: 60 })
    for (const [i, view] of ['aisle', 'dev', 'cutaway', 'orbit', 'devs-pov'].entries()) {
      await r.press(String(i + 1))
      await r.wait(1000)
      await r.shot(size + '-' + view)
    }
  },

  async hub(r, size) {
    const views = { shop: 0, crew: 2, lab: 2, map: 2, runs: 3, sound: 4, setup: 0 }
    await r.size(size)
    await r.seed(middle)
    await r.see('#yell')
    await r.click('#shop')
    for (const [id, count] of Object.entries(views))
      for (let view = 0; view < Math.max(1, count); view++) {
        await r.tab(id, count ? view : undefined)
        await r.wait(count > 2 ? 60 : 120)
        await r.shot(`hub-${id}${count ? '-' + view : ''}-${size}`)
      }
    await r.tab('lab', 0)
    for (const branch of [0, 1, 2]) {
      if (size !== 'desktop') await r.click(`[data-do="branch"][data-arg="${branch}"]`)
      await r.shot(`hub-tree-${branch}-${size}`)
    }
    await r.seed(champ)
    await r.click('#shop')
    await r.tab('map', 1)
    await r.shot('hub-mastery-' + size)
    await r.tab('sound', 2)
    await r.shot('hub-trophies-' + size)
    await r.tab('runs', 0)
    await r.shot('hub-cups-' + size)
    await r.tab('runs', 2)
    await r.click('[data-do="tier"][data-arg="2"]')
    await r.click('[data-do="lab"][data-arg="1"]')
    await r.click('[data-do="badge"][data-arg="1"]')
    assert.equal((await r.state()).badge, 1)
    await r.shot('hub-arena-' + size)
    await r.page.locator('.badges').evaluate((list) => list.scrollIntoView({ block: 'center' }))
    await r.shot('hub-badges-' + size)
    assert.equal(await r.page.locator('[data-do="badge"]').count(), 12)
    await r.press('Escape')
    await r.gone('#hub')
  },

  async shopping(r) {
    await r.seed(middle)
    await r.press('Tab')
    await r.see('#hub')
    await r.click('[data-do="buy"][data-arg="0"]')
    await r.click('[data-do="size"][data-arg="1"]')
    await r.click('[data-do="buy"][data-arg="1"]')
    let now = await r.state()
    assert.deepEqual([now.owned[0], now.owned[1]], [23, 41])
    await r.heard('sfx-ui-buy')
    await r.tab('crew', 0)
    await r.click('[data-do="kid"][data-arg="3"]')
    await r.click('[data-do="train"]')
    await r.click('[data-do="role"][data-arg="0"]')
    await r.click('[data-do="prop"][data-arg="3"]')
    now = await r.state()
    assert.equal(now.crew[3], 2)
    assert.deepEqual(now.roles, [3, 1, 2, 0])
    assert.equal(now.loadout[3], 3)
    await r.tab('crew', 1)
    await r.click('[data-do="friend"][data-arg="2"]')
    await r.tab('lab', 0)
    await r.click('[data-do="node"][data-arg="8"]')
    await r.click('[data-do="light"]')
    await r.tab('lab', 1)
    await r.click('[data-do="boost"][data-arg="3"]')
    await r.click('[data-do="tune"][data-arg="4"]:enabled, [data-do="tune"][data-arg="3"]:enabled')
    now = await r.state()
    assert.equal(now.tree[8], true)
    assert.equal(now.boosts[3], true)
    await r.tab('map', 1)
    await r.click('[data-do="punch"][data-arg="2"]')
    now = await r.state()
    assert.deepEqual([now.pass[2], now.clout], [1, 206])
    await r.tab('map', 0)
    const map = await r.page.locator('#atlas').boundingBox()
    await r.page.mouse.click(map.x + map.width * 0.95, map.y + map.height * (50 / 120))
    await r.see('.line-card h3', 'GREEN')
    await r.tab('sound', 0)
    await r.click('[data-do="play"][data-arg="dev-intro-middleschool"]')
    await r.heard('dev-intro-middleschool')
    await r.tab('sound', 1)
    await r.click('[data-do="track"][data-arg="2"]')
    assert.equal((await r.state()).jukebox, 2)
    await r.heard('music-rainy')
    await r.press('ArrowRight')
    await r.see('.mixer')
    assert.equal(await r.page.locator('.mixer input').count(), 5)
    await r.page.locator('[data-level="3"]').press('ArrowLeft')
    await r.click('[data-do="channel"][data-arg="4"]')
    now = await r.state()
    assert.equal(now.levels[3], 64)
    assert.equal(now.on[4], false)
    for (const [i, width] of [320, 480, 720].entries()) {
      await r.click(`[data-do="size"][data-arg="${i}"]`)
      assert.equal(await r.page.locator('#bus').evaluate((canvas) => canvas.width), width)
      await r.press('Escape')
      await r.wait(150)
      await r.shot('pixels-' + width)
      await r.press('m')
    }
    await r.click('[data-do="dither"]')
    await r.press('Escape')
    await r.wait(150)
    await r.shot('pixels-no-dither')
    assert.equal((await r.state()).dither, false)
  },

  async campaign(r) {
    // An early boss, lost and then won, opens the first transfer.
    await r.seed({ earned: 9e8, aura: 1e6, owned: [30, 20, 12, 6, 4, 2], crew: [5, 4, 4, 3], peak: 120, megas: 5 })
    await r.see('#gate', 'Boss showdown')
    await r.shot('gate-boss')
    await r.click('#gate')
    await r.see('#run', 'READY')
    await r.heard('sfx-boss-klaxon')
    await r.wait(400)
    await r.shot('boss-ready')
    await r.see('#tactic')
    await r.wait(350)
    await r.shot('boss-defense')
    await r.press('Escape')
    await r.see('dialog', 'Give up?')
    await r.click('#confirm')
    await r.page.evaluate(() => window.yellOnBeat())
    // Dev wins some. Run it back, the way a rider would.
    for (let go = 0; go < 3; go++) {
      await r.page.waitForFunction(() => document.querySelector('dialog').open, null, { timeout: 80000 })
      if ((await r.state()).beaten) break
      await r.click('#confirm')
    }
    await r.see('dialog', '★')
    await r.page.evaluate(() => window.rest())
    await r.shot('boss-beaten')
    assert.equal((await r.state()).beaten, true)
    await r.click('#confirm')
    await r.see('#hub')
    await r.click('[data-do="transfer"]')
    await r.click('#confirm')
    await r.see('#doors')
    await r.heard('sfx-farebox')
    await r.wait(500)
    await r.page.screenshot({ path: `${directory}/doors-${r.engine}@2x.png` })
    await r.gone('#doors')
    const now = await r.state()
    assert.deepEqual([now.route, now.beaten, now.owned[0], now.earned < 100], [1, false, 0, true])
    assert.ok(now.clout >= 35 && now.cred > 0 && now.stars[0] > 0)
    await r.wait(500)
    await r.shot('second-line')
  },

  async gauntlet(r) {
    await r.seed({ ...middle, relics: [] }, 0, false)
    await r.click('[data-go="gauntlet"]')
    await r.click('[data-do="challenge"][data-arg="1"]')
    await r.see('#run', '45s')
    // Five off-beat yells end a Rhythm Lockdown. The next one is already coming and must not answer the slip.
    for (let i = 0; i < 40 && !(await r.page.evaluate(() => document.querySelector('dialog').open)); i++) {
      await r.press('Space')
      await r.wait(50)
    }
    await r.press('Space')
    await r.see('dialog', 'Off the beat')
    await r.shot('challenge-lost')
    await r.click('#confirm')
    await r.see('#run', '45s')
    await r.page.evaluate(() => window.yellOnBeat())
    await r.wait(3000)
    await r.shot('challenge-live')
    await r.see('dialog', 'Gold Metronome', 45000)
    await r.page.evaluate(() => window.rest())
    await r.shot('challenge-won')
    assert.equal((await r.state()).relics[1], true)
    await r.click('#confirm')
    // Six parries, on the last word each time.
    await r.press('m')
    await r.tab('runs', 0)
    await r.click('[data-do="challenge"][data-arg="3"]')
    await r.page.evaluate(() => window.yellOnBeat())
    await r.see('#tactic[data-phase="wait"]')
    await r.shot('parry-wait')
    await r.see('#tactic[data-phase="open"]')
    await r.heard('dev-clapback-1')
    await r.see('dialog', 'Detention Slip', 60000)
    await r.page.evaluate(() => window.rest())
    assert.ok((await r.state()).parries >= 12)
  },

  async driver(r, size) {
    const owned = [12, 14, 10, 8, 6, 3]
    await r.size(size)
    await r.seed({ owned, warnings: 2, peak: 130, counters: 63, crew: [6, 6, 6, 6] })
    await r.see('#event[data-bonus="2"]')
    await r.wait(250)
    await r.shot('act-casual-' + size)
    if (size === 'desktop') {
      // Hush and the driver lets it go.
      await r.see('#toast', 'Sneak jackpot')
      await r.shot('stealth-bonus')
      const now = await r.state()
      assert.deepEqual([now.sneaks, now.warnings], [1, 0])
      await r.heard('driver-calm')
      return
    }
    // Keep yelling through the third warning and the ride goes quiet. Nothing is taken.
    const banked = (await r.state()).aura
    for (let i = 0; i < 8; i++) {
      await r.press('Space')
      await r.wait(820)
    }
    await r.see('#yell.silent')
    await r.wait(200)
    await r.shot('silent-ride-' + size)
    assert.match(await r.text('#income'), / 0\/sec/)
    const now = await r.state()
    assert.equal(now.kicks, 1)
    assert.ok(now.aura >= banked)
    await r.heard('driver-kick')
  },

  async sparring(r, size) {
    await r.size(size)
    await r.seed({ ...middle, crew: [7, 7, 7, 7], props: Array(6).fill(true) }, 0, false)
    await r.click('[data-go="arena"]')
    await r.wait(150)
    assert.equal(await r.page.locator('[data-do="fight"][data-arg="finale"]').isDisabled(), true)
    await r.click('[data-do="fight"][data-arg="spar"]')
    await r.see('#banner', 'ROUND 1')
    await r.gone('#doors')
    await r.wait(340)
    await r.shot('fight-round-' + size)
    await r.see('#banner', 'FIGHT!')
    await r.gone('#banner')
    const jab = r.page.locator('[data-act="jab"]')
    if (size === 'desktop') await jab.click()
    else await jab.tap()
    await r.heard('sfx-fight-whoosh')
    await r.page.evaluate(() => window.brawl(false))
    async function laterRounds() {
      await r.see('#banner', 'ROUND 2', 120000)
      await r.wait(350)
      await r.shot('fight-squad-' + size)
      await r.page.waitForFunction(() => /FINAL ROUND|CRASHED OUT/.test(document.querySelector('#banner').textContent), null, { timeout: 120000 })
      await r.wait(400)
      await r.shot('fight-final-' + size)
    }
    // A guard or a jump can put the first three-hit string after the assist or the super.
    async function combo() {
      await r.page.waitForFunction(() => Number(document.querySelector('.combo.you b').textContent) >= 3 && !document.querySelector('.combo.you').hidden, null, { timeout: 120000 })
      await r.shot('fight-combo-' + size)
    }
    async function knockout() {
      await r.see('#banner', 'K.O.!', 100000)
      await r.wait(250)
      await r.shot('fight-ko-' + size)
    }
    async function fight() {
      await r.page.waitForFunction(() => document.querySelector('[data-act="assist"]').classList.contains('wait'), null, { timeout: 30000 })
      await r.wait(260)
      await r.shot('fight-assist-' + size)
      await r.page.evaluate(() => window.brawl())
      await r.see('#cut', 'MAX AURA', 60000)
      await r.wait(150)
      await r.shot('fight-super-' + size)
      await r.wait(1050)
      await r.shot('fight-super-blast-' + size)
      await r.heard('sfx-fight-super')
      await r.press('Escape')
      await r.see('dialog', 'Paused')
      await r.wait(300)
      await r.shot('fight-pause-' + size)
      await r.press('Escape')
      await r.gone('dialog')
      await r.page.evaluate(() => window.brawl())
      // A locator can poll more slowly than the guard itself. Watch the first visible frame.
      await r.see('#result', '', 150000)
      assert.equal(await r.page.locator('#result').evaluate((box) => box.inert), true)
      await r.page.evaluate(() => window.rest())
    }
    await Promise.all([laterRounds(), combo(), knockout(), fight()])
    await r.wait(300)
    await r.shot('fight-result-' + size)
    assert.equal((await r.state()).fights, 1)
    await r.click('[data-end="again"]')
    await r.see('#banner', 'ROUND 1')
    await r.click('#pause')
    await r.click('#cancel')
    await r.see('#departures')
  },

  // Dev keeps getting up, the bars keep refilling, and the board reads out every string.
  async lab(r, size) {
    await r.size(size)
    await r.seed({ ...middle, crew: [7, 7, 7, 7] }, 0, false)
    await r.click('[data-go="arena"]')
    await r.click('[data-do="lab"][data-arg="1"]')
    await r.click('[data-do="fight"][data-arg="lab"]')
    await r.see('#clock', 'LAB')
    await r.gone('#doors')
    await r.gone('#banner')
    assert.equal(await r.text('[data-lab="drill"]'), 'Dev: Stands')
    await r.page.evaluate(() => window.brawl())
    const board = () => r.page.locator('#readout dd').allTextContents()
    await r.page.waitForFunction(() => parseInt(document.querySelectorAll('#readout dd')[1].textContent) >= 3, null, { timeout: 30000 })
    await r.shot('lab-string-' + size)
    const [last, , damage, style] = await board()
    assert.ok(last && Number(damage) > 0 && style)
    await r.see('#cut', 'MAX AURA', 30000)
    await r.wait(150)
    await r.shot('lab-super-' + size)
    await r.page.evaluate(() => window.rest())
    await r.press('r')
    assert.equal(await r.page.locator('#cut').isVisible(), false)
    await r.press('t')
    await r.see('[data-lab="drill"]', 'Dev: Guards')
    await r.press('t')
    await r.see('[data-lab="drill"]', 'Dev: Fights')
    await r.click('[data-lab="drill"]')
    await r.see('[data-lab="drill"]', 'Dev: Stands')
    await r.click('[data-lab="reset"]')
    await r.wait(200)
    assert.deepEqual((await board()).slice(0, 4), ['—', '—', '—', '—'])
    await r.click('#pause')
    await r.click('#cancel')
    await r.see('#departures')
    const now = await r.state()
    assert.deepEqual([now.fights, now.wins, now.clout], [0, 0, middle.clout])
    assert.ok(now.bestDamage > 0)
  },

  async reduced(r, size) {
    await r.size(size)
    await r.seed({ calm: true }, 0, false)
    await r.click('[data-go="arena"]')
    await r.click('[data-do="lab"][data-arg="1"]')
    await r.click('[data-do="fight"][data-arg="lab"]')
    await r.see('#banner', 'FIGHT!')
    await r.gone('#banner')
    await r.press('Space')
    await r.see('#cut', 'MAX AURA')
    await r.wait(250)
    await r.shot('lab-reduced-' + size)
    await r.see('#readout dd', 'MAX AURA')
  },

  async finale(r) {
    await r.seed(strong)
    await r.see('#gate', "Final stop: Green St McDonald's")
    await r.click('#gate')
    await r.heard('driver-mcd')
    await r.see('#caption', 'Take that outside')
    await r.see('#hurry')
    await r.gone('#doors')
    await r.shot('finale-curb')
    await r.wait(1900)
    await r.shot('finale-walk-off')
    await r.heard('dev-mcd-intro')
    await r.heard('music-mcd-fight')
    await r.see('#banner', 'ROUND 1')
    for (let go = 0; go < 4; go++) {
      await r.page.evaluate(() => window.brawl())
      await r.page.locator('#result').waitFor({ timeout: 280000 })
      await r.page.evaluate(() => window.rest())
      if ((await r.state()).relics[6]) break
      await r.click('[data-end="again"]')
    }
    await r.see('.crown', 'Golden Fry Crown')
    await r.shot('finale-won')
    await r.click('[data-end="leave"]')
    await r.gone('#doors')
    await r.see('#yell')
    await r.press('m')
    await r.tab('runs', 2)
    for (const mode of ['versus', 'endless']) assert.equal(await r.page.locator(`[data-do="fight"][data-arg="${mode}"]`).isDisabled(), false)
    // The Boss tier stays shut until Hard has been beaten once.
    await r.click('[data-do="tier"][data-arg="2"]')
    assert.equal(await r.page.locator('[data-do="fight"][data-arg="versus"]').isDisabled(), true)
    await r.click('[data-do="tier"][data-arg="1"]')
    assert.equal(await r.page.locator('[data-do="fight"][data-arg="versus"]').isDisabled(), false)
    await r.shot('arena-unlocked')
    await r.tab('map', 0)
    await r.click('[data-do="line"][data-arg="0"]')
    await r.see('.line-card .facts', '2× Aura')
    await r.click('[data-do="line"][data-arg="10"]')
    await r.click('[data-do="mastery"]')
    await r.click('#confirm')
    await r.see('#doors')
    await r.gone('#doors')
    const now = await r.state()
    assert.deepEqual([now.mastery, now.route, now.relics[6]], [1, 0, true])
  },

  async arcade(r, mode) {
    // Walk into range after the bell, then start the string with a jab.
    const tier = ['', 'hard', 'boss'].indexOf(mode)
    await r.seed({ ...champ, endless: 0, bestRank: 5, badge: 4 }, 0, false)
    await r.page.evaluate(() => {
      const buttons = Array.from({ length: 17 }, () => ({ pressed: false }))
      window.pad = { connected: true, buttons, axes: [1, 0] }
      navigator.getGamepads = () => [window.pad]
    })
    await r.click('[data-go="arena"]')
    if (tier > 0) await r.click(`[data-do="tier"][data-arg="${tier}"]`)
    await r.click(`[data-do="fight"][data-arg="${tier > 0 ? 'versus' : mode}"]`)
    await r.see('#banner', mode === 'endless' ? 'CHALLENGER 1' : 'ROUND 1')
    await r.gone('#doors')
    for (const size of ['compact', 'phone', 'desktop']) {
      await r.size(size)
      await r.wait(160)
      await r.shot(`opening-${mode}-${size}`)
      const badge = r.page.locator('.corner.you .name b')
      assert.equal(await badge.textContent(), 'Generational')
      assert.ok(await badge.evaluate((name) => name.scrollWidth <= name.clientWidth))
    }
    await r.see('#banner', 'FIGHT!')
    await r.page.evaluate(() => {
      const { buttons } = window.pad
      let frame = 0
      requestAnimationFrame(function attack() {
        requestAnimationFrame(attack)
        frame++
        buttons[2].pressed = frame >= 30 && frame % 6 === 0
        buttons[3].pressed = frame > 150 && frame % 30 === 15
        buttons[7].pressed = document.querySelector('[data-act="super"]').classList.contains('ready') && frame % 7 === 0
      })
    })
    await r.see('.combo.you', '', 40000)
    await r.heard('sfx-fight-jab')
    await r.shot('fight-' + mode)
    if (tier > 0) return
    // The streak is safe before the next challenger even arrives.
    await r.see('#banner', 'K.O.!', 90000)
    assert.equal((await r.state()).endless, 1)
    await r.see('#banner', 'CHALLENGER', 90000)
    await r.wait(400)
    await r.shot('fight-next-challenger')
    await r.press('Escape')
    await r.click('#cancel')
    await r.see('#departures')
    assert.equal((await r.state()).endless, 1)
  },

  async playtest(r, size) {
    await r.size(size)
    // An odd but valid save: old schema, second slot active, quiet mixer.
    const v7 = await readFile(new URL('./fixtures/v7.json', import.meta.url), 'utf8')
    const quiet = JSON.stringify({ ...r.fresh, intro: true, yells: 12, mute: true, levels: [11, 22, 33, 44, 55] }, null, 1)
    await r.page.reload()
    await r.page.evaluate(([v7, quiet]) => {
      localStorage.setItem('fuhdev.ride.v1', v7)
      localStorage.setItem('fuhdev.ride.v1.2', quiet)
      localStorage.setItem('fuhdev.slot', '1')
    }, [v7, quiet])
    const stored = () => r.page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))
    const before = await stored()
    const same = async (step) => assert.equal(await stored(), before, 'saves changed ' + step)
    const title = async () => {
      await r.see('#progress', 'PLAYTEST')
      assert.equal(await r.page.evaluate(() => new URL(location.href).searchParams.get('playtest')), '1')
    }
    const fight = async (go) => {
      await r.click(`[data-go="${go}"]`)
      await r.see('#banner', 'FIGHT!', 30000)
      await r.gone('#doors')
      assert.ok(await r.page.locator('#playtest').isVisible())
      await r.shot(`playtest-${go.replace(':', '-')}-${size}`)
      await same('during ' + go)
      await r.page.reload()
      await title()
      await same('after leaving ' + go)
    }

    // The address opens it, and leaves the account out of it even for a player who is signed in.
    r.api.signedIn = true
    r.api.log.length = 0
    await r.page.goto(url + '?playtest=1')
    await title()
    assert.equal(await r.page.locator('#mix').getAttribute('aria-pressed'), 'true')
    await r.wait(300)
    await r.shot('playtest-title-' + size)
    for (const go of ['finale:0', 'versus:1', 'versus:2', 'endless:0']) await fight(go)

    // Any line, from the title and from the map.
    assert.equal(await r.page.locator('#departures div button').count(), 10)
    await r.click('[data-go="line:3"]')
    await r.see('#route', '13 SILVER')
    await r.gone('#doors')
    await r.wait(500)
    await r.shot('playtest-ride-' + size)
    await r.press('Space')
    await r.press('m')
    await r.tab('map')
    await r.click('[data-do="line"][data-arg="8"]')
    await r.shot('playtest-map-' + size)
    await r.click('[data-do="ride"]')
    await r.see('#route', '1 YELLOW')
    await r.gone('#doors')
    // Off the last line, the arena still has nothing locked and opens on the boss.
    await r.press('m')
    await r.tab('runs', 2)
    assert.equal(await r.page.locator('[data-do="fight"]:disabled').count(), 0)
    assert.equal(await r.page.locator('[data-do="tier"][data-arg="2"]').getAttribute('aria-pressed'), 'true')
    await r.shot('playtest-arena-' + size)
    await r.tab('setup')
    assert.equal(await r.page.locator('[data-do="slot"],[data-do="import"]').count(), 0)
    await r.page.locator('[data-do="playtest"]').scrollIntoViewIfNeeded()
    await r.shot('playtest-setup-' + size)
    await same('while riding')
    assert.deepEqual(r.api.log, [], 'a playtest never calls the cloud')
    assert.equal(await r.page.locator('#account > *').count(), 0)
    r.api.signedIn = false

    // The switch in Setup closes it, and opens it again.
    await r.click('[data-do="playtest"]')
    await r.see('#progress', '22 ILLINI')
    await r.wait(300)
    assert.equal(new URL(r.page.url()).search, '')
    assert.equal(await r.page.locator('#playtest').isVisible(), false)
    await same('after the switch')
    await r.click('[data-go="setup"]')
    await r.click('[data-do="playtest"]')
    await title()
    await same('after switching back on')
    await r.click('[data-go="exit"]')
    await r.see('#progress', '22 ILLINI')
    await same('after Exit Playtest')
    // The real ride picks up where it was, on its own slot.
    await r.click('#hop')
    await r.press('Space')
    await r.press('m')
    await r.tab('setup')
    await r.click('[data-do="home"]')
    const mine = await r.state(key + '.2')
    assert.deepEqual([mine.yells, mine.route, mine.mute, mine.relics.some(Boolean)], [13, 0, true, false])
    assert.equal(await r.page.evaluate(() => localStorage.getItem('fuhdev.ride.v1')), v7)
  },

  async cloud(r, size) {
    const { api, page } = r
    const second = key + '.2'
    const badge = (name) => page.locator('#account').getByRole('button', { name })
    const chooser = page.getByRole('dialog', { name: 'Which save do you want to keep?' })
    const cloud = (k = key) => api.save?.payload[k]
    const until = async (what, done) => {
      for (let i = 0; i < 100 && !(await done()); i++) await r.wait(100)
      assert.ok(await done(), what)
    }
    const line = (route) => ({ ...r.fresh, intro: true, route, stars: r.fresh.stars.map((n, i) => Number(i < route)) })
    await r.size(size)

    // A guest with two rides sends nothing.
    await page.reload()
    await page.evaluate(([k, ride]) => localStorage.setItem(k, ride), [second, JSON.stringify(line(6))])
    await r.seed({ route: 3, stars: [1, 1, 1] }, 0, false)
    await badge('Sign in').waitFor()
    await r.shot('cloud-guest-' + size)
    assert.deepEqual(new Set(api.log), new Set(['GET /auth/session']))

    // Signing in sends both, and riding keeps the cloud up to date without another word.
    api.signedIn = true
    await page.reload()
    await badge('Player One').waitFor()
    await until('both rides went up', () => cloud(second))
    assert.deepEqual([cloud().route, cloud(second).route], [3, 6])
    await r.click('#hop')
    for (let i = 0; i < 3; i++) {
      await r.press('Space')
      await r.wait(300)
    }
    // Leaving mid-ride saves twice on the way out. It still comes back in step.
    await page.reload()
    await badge('Player One').waitFor()
    await until('the ride went up on the way out', async () => cloud().yells === (await r.state()).yells && cloud().yells >= 3)
    assert.equal(await chooser.count(), 0)
    if (size === 'desktop') await badge('Player One').click()
    else await badge('Player One').tap()
    await badge('Sign out').waitFor()
    await r.wait(300)
    await r.shot('cloud-synced-' + size)
    await badge('Player One').click()

    // A new device picks it all up.
    const other = await page.context().browser().newPage()
    await other.addInitScript(passenger)
    await connect(other, api)
    await other.goto(url)
    await other.locator('#progress').filter({ hasText: '13 SILVER' }).waitFor()
    assert.equal(await other.evaluate((k) => JSON.parse(localStorage.getItem(k)).route, second), 6)
    await other.close()

    // Another device rides on while this tab waits, mid-ride. Coming back swaps its ride in.
    const show = (state) => page.evaluate((state) => {
      Object.defineProperty(document, 'visibilityState', { value: state, configurable: true })
      Object.defineProperty(document, 'hidden', { value: state === 'hidden', configurable: true })
      document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
    }, state)
    await r.click('#hop')
    await r.see('#yell')
    await show('hidden')
    await until('the ride went up before the tab slept', async () => cloud().saved === (await r.state()).saved)
    await until('the session was recorded', () => api.stats)
    assert.equal(api.stats.summary.label.split(',')[0], 'Line 4 of 10')
    store(api, { ...api.save.payload, [key]: line(7) }, 8)
    await show('visible')
    await r.see('#progress', '220 ILLINI LIMITED')
    assert.equal((await r.state()).route, 7)
    assert.equal(await chooser.count(), 0)

    // Both rode on. The bus keeps moving until the player picks, and the choice goes back to the stop.
    await r.click('#hop')
    store(api, { ...api.save.payload, [key]: line(8) }, 8)
    await r.press('Space')
    await show('hidden')
    await show('visible')
    await chooser.waitFor()
    await r.wait(400)
    await page.screenshot({ path: `${directory}/${r.engine}-cloud-conflict-${size}@2x.png` })
    assert.deepEqual([(await r.state()).route, cloud().route], [7, 8])
    await chooser.getByRole('button', { name: 'Keep cloud save' })[size === 'desktop' ? 'click' : 'tap']()
    await r.see('#progress', '1 YELLOW')
    assert.deepEqual([(await r.state()).route, cloud().route], [8, 8])

    // With no API there is no badge, and the ride goes on.
    api.online = false
    await page.reload()
    await r.click('#hop')
    await r.press('Space')
    await r.click('#shop')
    await r.tab('setup')
    await r.click('[data-do="home"]')
    await r.see('#progress', '1 YELLOW')
    assert.equal(await badge(/./).count(), 0)
    // The browser itself reports the refused upload and the missing API. Nothing else went wrong.
    assert.deepEqual(r.errors.filter((e) => !/^409 .*\/api\/saves\/fuhdev$|^Failed to load resource|access control checks/.test(e)), [])
    r.errors.length = 0
  },

  async saves(r) {
    for (const version of ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v2.0', 'v2.1']) {
      const raw = JSON.parse(await readFile(new URL(`./fixtures/${version}.json`, import.meta.url), 'utf8'))
      await r.store(JSON.stringify(raw))
      await r.click('#hop')
      if (!raw.intro) await r.click('#skip')
      const now = await r.state()
      assert.equal(now.version, 8)
      assert.deepEqual([now.route, now.yells, now.peak, now.owned.slice(0, raw.owned.length)], [raw.route, raw.yells, raw.peak, raw.owned])
      // A relic won before 2.2 comes with its bronze cup.
      if (raw.relics) assert.deepEqual([now.relics, now.cups], [raw.relics, raw.relics.slice(0, 6).map(Number)])
      await r.wait(200)
      await r.shot('migrated-' + version)
    }
    for (const junk of ['{', 'null', '[]', '42', '{"version":99}', '{"version":7}', '{"version":8}', '"' + 'x'.repeat(4000) + '"', JSON.stringify({ ...r.fresh, aura: 'lots' }), JSON.stringify({ ...r.fresh, owned: [] })]) {
      await r.store(junk)
      assert.equal(await r.text('#hop'), 'HOP ON THE BUS')
    }
    await r.seed({ owned: [0, 10], total: 1 }, 120000)
    await r.see('dialog', 'While you were away')
    await r.shot('offline')
    await r.click('#confirm')
    // Export, start a second slot, then bring the export back.
    await r.press('m')
    await r.tab('setup')
    await r.click('[data-do="export"]')
    const field = r.page.getByLabel('Save string')
    const exported = await field.inputValue()
    await r.click('#confirm')
    await r.click('[data-do="slot"][data-arg="1"]')
    await r.see('#departures')
    await r.click('#hop')
    await r.click('#skip')
    await r.press('m')
    await r.tab('setup')
    await r.click('[data-do="slot"][data-arg="2"]')
    await r.see('#departures')
    await r.click('#hop')
    await r.click('#skip')
    assert.deepEqual((await r.state(key + '.3')).owned.slice(0, 2), [0, 0])
    await r.press('m')
    await r.tab('setup')
    await r.click('[data-do="import"]')
    await field.fill('broken')
    await r.click('#confirm')
    await r.see('dialog', 'Ride unchanged')
    await r.click('#confirm')
    await r.click('[data-do="import"]')
    await field.fill(exported)
    await r.click('#confirm')
    await r.see('dialog', 'Replace this ride?')
    await r.click('#confirm')
    await r.see('#departures')
    assert.equal((await r.state(key + '.2')).owned[1], 0)
    assert.equal((await r.state(key + '.3')).owned[1], 10)
    assert.equal((await r.state()).owned[1], 10)
  },
}

// The browser can refuse storage, sound or graphics. The first two only cost their feature.
async function boundaries(browser) {
  const page = await browser.newPage({ viewport: sizes.phone })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await connect(page)
  await page.addInitScript(() => {
    for (const name of ['getItem', 'setItem']) Storage.prototype[name] = () => { throw new DOMException('denied') }
    window.AudioContext = class { constructor() { throw new Error('no device') } }
  })
  await page.goto(url)
  await page.locator('#hop').click()
  await page.locator('#skip').click()
  await page.locator('#yell').click()
  await page.waitForFunction(() => Number(document.querySelector('#aura').textContent) > 0)
  await page.close()
  const dark = await browser.newPage()
  dark.on('pageerror', (e) => errors.push(e.message))
  await dark.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      return kind === 'webgl2' ? null : get.call(this, kind, ...rest)
    }
  })
  await dark.goto(url)
  await dark.locator('#progress').filter({ hasText: 'needs WebGL 2' }).waitFor()
  await dark.close()
  assert.deepEqual(errors, [])
}

// Start each file through the real soundboard and mixer, including every locked pad.
async function library(browser, engine) {
  await ride(browser, engine, 'library', async (r) => {
    await r.seed({ ...strong, fights: 3, wins: 1, supers: 1, parries: 20, counters: 63, kicks: 1, sneaks: 1, megas: 10, crashes: 1 }, 0, false)
    assert.equal(await r.page.evaluate(() => performance.getEntriesByType('resource').filter((e) => e.name.endsWith('.mp3')).length), 0)
    await r.click('[data-go="sound"]')
    const pads = r.page.locator('[data-do="play"]')
    assert.equal(await pads.count(), Object.keys(clips).length)
    for (const name of Object.keys(clips)) {
      await r.page.evaluate(() => { window.cues.length = 0 })
      await r.click(`[data-do="play"][data-arg="${name}"]`)
      await r.heard(name)
    }
  })
}

async function ride(browser, engine, name, run) {
  const r = await board(browser, engine, /-(phone|compact)$/.test(name))
  try {
    await run(r)
    assert.deepEqual(r.errors, [])
  } catch (e) {
    await r.page.screenshot({ path: `${directory}/failed-${engine}-${name}.png` }).catch(() => {})
    throw r.errors.length ? new Error(e.message + '\n' + r.errors.join('\n')) : e
  } finally {
    await r.page.close()
  }
}

/* Frame pacing */
async function pace(browser, engine) {
  const r = await board(browser, engine)
  const results = {}
  r.page.on('requestfailed', (request) => r.errors.push(request.url() + ' ' + request.failure().errorText))
  // Finish loading the boarding sounds before the first save swap reloads the page.
  await r.page.waitForLoadState('networkidle')
  async function measure(view) {
    await r.wait(1300)
    results[view] = await r.page.evaluate(
      () =>
        new Promise((resolve) => {
          const samples = []
          requestAnimationFrame(function step(now) {
            samples.push(now)
            if (samples.length < 361) return requestAnimationFrame(step)
            // Use all contiguous 240-interval spans to avoid depending on the jitter of two timestamps.
            // Check every individual gap too, including the edges of the measurement.
            const spans = samples.slice(240).map((t, i) => t - samples[i]).sort((a, b) => a - b)
            const times = samples.slice(1).map((t, i) => t - samples[i]).sort((a, b) => a - b)
            resolve({ fps: 240000 / spans[60], medianMs: +times[180].toFixed(2), p95Ms: +times[342].toFixed(2), maxMs: +times.at(-1).toFixed(2) })
          })
        }),
    )
    assert.equal(await r.page.evaluate(() => document.querySelector('#bus').getContext('webgl2').getError()), 0)
    console.log(engine, view.padEnd(16), JSON.stringify(results[view]))
  }
  for (const size of everySize) {
    const at = (view) => size + ' ' + view
    await r.size(size)
    await r.seed(strong, 0, false)
    await measure(at('title'))
    await r.click('#hop')
    await measure(at('aisle'))
    for (const [i, view] of ['dev', 'cutaway', 'orbit', 'devsPov'].entries()) {
      await r.press(String(i + 2))
      await measure(at(view))
    }
    await r.seed({ ...strong, route: 7 })
    await r.page.evaluate(() => window.yellOnBeat())
    await measure(at('storm'))
    await r.press('3')
    await measure(at('stormCut'))
    await r.page.evaluate(() => window.rest())
    await r.press('m')
    await measure(at('hub'))
    await r.tab('runs', 2)
    await r.click('[data-do="fight"][data-arg="spar"]')
    await r.see('#banner', 'FIGHT!')
    await r.page.evaluate(() => window.brawl())
    await measure(at('arena'))
    await r.page.evaluate(() => window.rest())
  }
  assert.deepEqual(r.errors, [])
  await r.page.close()
  return results
}

const engines = [webkit, chromium].filter((e) => !onlyEngine || e.name() === onlyEngine)
const browsers = Object.fromEntries(
  await Promise.all(engines.map(async (e) => [e.name(), await e.launch(e.name() === 'chromium' ? { channel: 'chromium', args: ['--mute-audio'] } : {})])),
)
let failed = 0
try {
  const jobs = Object.entries(browsers).flatMap(([engine, browser]) => [
    ...Object.entries(scenarios).flatMap(([scenario, run]) =>
      (variants[scenario] ?? ['']).map((variant) => {
        const name = variant ? scenario + '-' + variant : scenario
        return { engine, name, run: () => ride(browser, engine, name, (r) => run(r, variant)) }
      }),
    ),
    { engine, name: 'library', run: () => library(browser, engine) },
    { engine, name: 'boundaries', run: () => boundaries(browser) },
  ]).filter(({ name }) => !onlyScenario || name === onlyScenario || name.startsWith(onlyScenario + '-'))
  // Independent rides share the machine four at a time. The longest go first.
  const long = ['finale', 'gauntlet', 'arcade-endless', 'lines-desktop', 'sparring-desktop', 'lab-compact']
  jobs.sort((a, b) => Number(long.includes(b.name)) - Number(long.includes(a.name)))
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const from = Date.now()
        try {
          await job.run()
          console.log('ok  ', job.engine, job.name, ((Date.now() - from) / 1000).toFixed(0) + 's')
        } catch (e) {
          failed++
          console.error('FAIL', job.engine, job.name, e.stack ?? e)
        }
      }
    }),
  )
  // Frame pacing gets the display to itself, one engine at a time.
  if (!onlyScenario || onlyScenario === 'pace') {
    const report = {}
    for (const [engine, browser] of Object.entries(browsers)) {
      report[engine] = await pace(browser, engine)
      const slow = Object.entries(report[engine]).filter(([, { fps, p95Ms, maxMs }]) => fps < 60 || p95Ms > (engine === 'chromium' ? 16.8 : 20) || maxMs > 22)
      if (!slow.length) continue
      failed++
      console.error('FAIL', engine, 'missed frame budget in', slow.map(([view]) => view).join(', '))
    }
    await writeFile(directory + '/pace.json', JSON.stringify(report, null, 2))
  }
} finally {
  await Promise.all(Object.values(browsers).map((browser) => browser.close()))
  await server.close()
}
console.log(failed ? failed + ' failed' : 'All clear')
process.exitCode = failed ? 1 : 0
