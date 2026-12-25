import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'

const directory = '/tmp/fuhdev-v7-qa'
await mkdir(directory, { recursive: true })
const previewServer = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = previewServer.resolvedUrls.local[0]
const desktop = { width: 1440, height: 900 }
const phone = { width: 390, height: 844 }
const compact = { width: 320, height: 568 }
const key = 'fuhdev.ride.v1'

async function ride(engine) {
  const name = engine.name()
  const browser = await engine.launch(name === 'chromium' ? { channel: 'chromium' } : {})
  const page = await browser.newPage({ viewport: desktop, deviceScaleFactor: 2 })
  const errors = []
  const results = {}
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log('Page error', e.name)
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || /WebGL.*(invalid|error|failed)/i.test(m.text())) errors.push(m.text())
    if (['error', 'warning'].includes(m.type()))
      console.log(name, m.type(), m.text().split('data:')[0].slice(0, 140))
  })
  const checkGL = () =>
    page.evaluate(() => {
      const gl = document.querySelector('#bus').getContext('webgl2')
      if (gl.getError() !== gl.NO_ERROR) throw Error('WebGL error')
    })
  const benchmark = async (view) => {
    await page.waitForTimeout(1300)
    results[view] = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const samples = []
          function step(now) {
            samples.push(now)
            if (samples.length < 361) return requestAnimationFrame(step)
            // Use all contiguous 240-interval spans to avoid depending on the jitter of two timestamps.
            // Check every individual gap too, including the edges of the measurement.
            const spans = samples
              .slice(240)
              .map((t, i) => t - samples[i])
              .sort((a, b) => a - b)
            const times = samples
              .slice(1)
              .map((t, i) => t - samples[i])
              .sort((a, b) => a - b)
            resolve({
              fps: 240000 / spans[60],
              elapsedMs: spans[60],
              rangeMs: [spans[0], spans.at(-1)],
              medianMs: +times[180].toFixed(2),
              p95Ms: +times[342].toFixed(2),
              maxMs: times.at(-1),
            })
          }
          requestAnimationFrame(step)
        }),
    )
    await checkGL()
    console.log(name, view, results[view])
  }
  const shot = async (label) => {
    await checkGL()
    await page.evaluate(() => document.fonts.ready)
    const overlap = await page.evaluate(() => {
      const boxes = [
        ...document.querySelectorAll(
          '#line,.plate,#view,#quality,#postcard,#mix,#shop,#yell,#tactic,#hop,#echo,#lungs,#award,#toast,#buff,#prize,aside',
        ),
      ]
        .map((node) => ({ id: node.id || node.localName, rect: node.getBoundingClientRect() }))
        .filter((b) => b.rect.width)
      for (const { id, rect: a } of boxes) {
        if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) return id + ' clipped'
        for (const { id: other, rect: b } of boxes) {
          if (id !== other && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
            return id + ' overlaps ' + other
        }
      }
    })
    assert.equal(overlap, undefined, label + ' ' + overlap)
    await page.screenshot({ path: directory + '/' + name + '-' + label + '@2x.png', timeout: 12000 })
  }
  const click = (selector) => page.locator(selector).click()
  const press = (k) => page.keyboard.press(k)
  const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  let initial
  const seed = async (patch, away = 0) => {
    await page.reload()
    await page.evaluate(
      ([k, patch, away, initial]) =>
        localStorage.setItem(k, JSON.stringify({ ...initial, ...patch, saved: Date.now() - away })),
      [key, patch, away, initial],
    )
    await page.reload()
    await click('#hop')
  }
  const postcard = async (label, trigger) => {
    const pending = page.waitForEvent('download')
    await trigger()
    const photo = await pending
    assert.match(photo.suggestedFilename(), /^MTD-.*\.png$/)
    const path = directory + '/' + name + '-' + label + '.png'
    await photo.saveAs(path)
    assert.ok((await stat(path)).size > 10000)
  }
  const checkV7 = async () => {
    // Let the previous ride finish saving on pagehide, then boot the untouched v6 export.
    const raw = await readFile(new URL('./fixtures/v6.json', import.meta.url), 'utf8')
    await page.reload()
    await page.evaluate(([k, value]) => localStorage.setItem(k, value), [key, raw])
    await page.reload()
    await click('#hop')
    const migrated = await state()
    assert.deepEqual(migrated, { ...JSON.parse(raw), version: 6, stamps: 0, saved: migrated.saved })

    const owned = [6, 5, 4, 2, 1, 0, 0, 0, 0, 0]
    for (const viewport of [compact, phone, desktop]) {
      await page.setViewportSize(viewport)
      await seed({ owned, route: 3, yells: 1 })
      await click('#shop')
      await page.locator('#tactic').waitFor()
      await page.waitForTimeout(350)
      await press('Space')
      await page.locator('#echo').waitFor()
      const gap = await page.evaluate(() => {
        const rect = (selector) => document.querySelector(selector).getBoundingClientRect()
        const echo = rect('#echo'), tactic = rect('#tactic'), shop = rect('aside')
        if (!echo.width || !echo.height || !tactic.width || !tactic.height || !shop.width) return -1
        return echo.top - tactic.bottom
      })
      console.log(name, viewport.width, 'tactic to echo gap', gap)
      assert.ok(gap > 0, 'Shop + defense + live echo at ' + viewport.width)
      await shot('shop-echo-' + viewport.width)
    }

    await seed({ owned: [6, 6, 5, 3, 2, 0, 0, 0, 0, 0], lapTime: 0 })
    await page.waitForTimeout(5380)
    await shot('driver-pa')
    const prompt = page.locator('#event[data-bonus="2"]')
    await prompt.waitFor()
    await page.waitForTimeout(310)
    await shot('driver-showdown')
    await page.setViewportSize(compact)
    await page.waitForTimeout(180)
    await shot('compact-showdown')
    await click('#event')
    await page.locator('#toast').filter({ hasText: 'Sneak Aura Jackpot' }).waitFor()
    assert.equal((await state()).sneaks, 1)
    await page.setViewportSize(desktop)
    await page.waitForTimeout(180)
    await shot('driver-stealth')

    await seed({ lapTime: 69.55, stamps: 31 })
    await press('3')
    await page.locator('#stop.boarding-now').waitFor()
    await page.waitForTimeout(400)
    await shot('isr-stamp')
    assert.equal((await state()).stamps, 63)
    await click('#shop')
    await click('nav button:nth-child(4)')
    assert.equal(await page.locator('#ticket .printed').count(), 6)
    assert.match(await page.locator('#ticket').innerText(), /\+6% Aura/)
    await shot('ticket')
    await page.setViewportSize(compact)
    await page.waitForTimeout(300)
    await shot('compact-ticket')
    await page.setViewportSize(desktop)
  }
  const checkV5 = async () => {
    await page.setViewportSize(desktop)
    await seed({ aura: 1000 })
    for (const preset of [480, 720, 320]) {
      if (preset !== 480) await click('#quality')
      assert.equal((await state()).resolution, preset)
      assert.equal(await page.locator('#bus').evaluate((canvas) => canvas.width), preset)
      await shot('pixels-' + preset)
    }
    await page.reload()
    await click('#hop')
    assert.match(await page.locator('#quality').innerText(), /320p PS1/)
    await click('#quality')
    await page.waitForFunction(() => !document.querySelector('#yell').classList.contains('beat'))
    await page.waitForFunction(() => document.querySelector('#yell').classList.contains('beat'))
    await press('Space')
    assert.match(await page.locator('#burst').innerText(), /ON-BEAT \+50%/)
    await shot('groove')

    const next = async (time, stop, label, view = '3') => {
      await seed({ lapTime: time })
      await press(view)
      await page.waitForTimeout(600)
      assert.ok((await page.locator('#stop').innerText()).includes(stop))
      await shot(label)
    }
    await next(9.4, 'GREEN & WRIGHT', 'green-st')
    await next(19.1, 'ILLINI UNION', 'altgeld-approach')
    // Track the brass bells above the roof in the actual drawing buffer as the bus brakes.
    const bells = () =>
      page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => {
              const bus = document.querySelector('#bus')
              const c = document.createElement('canvas').getContext('2d')
              c.canvas.width = bus.width
              c.drawImage(bus, 0, -Math.floor(bus.height * 0.23))
              const pixels = c.getImageData(0, 0, bus.width, Math.floor(bus.height * 0.11)).data
              let total = 0,
                count = 0
              for (let i = 0; i < pixels.length; i += 4) {
                if (pixels[i] > 205 && pixels[i + 1] > 142 && pixels[i + 2] < 105) {
                  total += (i / 4) % bus.width
                  count++
                }
              }
              resolve(count ? total / count : -1)
            }),
          ),
      )
    const approach = await bells()
    await page.waitForTimeout(1550)
    const arrived = await bells()
    assert.ok(approach > 0 && arrived - approach > 40, `Altgeld scroll ${approach} → ${arrived}`)
    await shot('altgeld')
    await next(33.2, 'MAIN QUAD', 'foellinger')
    await next(57.5, 'TRANSIT PLAZA', 'terminal')
    await next(39.56, 'COUNTY MARKET', 'headlights', '1')
    await page.waitForTimeout(590)
    await shot('inbound-22')
    const owned = Array(10).fill(1)
    await seed({ owned, route: 1 })
    await page.waitForTimeout(450)
    await shot('all-props')
    await click('#shop')
    await click('#bulk button:nth-of-type(2)')
    await shot('gear-ten')

    for (const mobile of [false, true]) {
      const prefix = mobile ? 'phone-' : ''
      await page.setViewportSize(mobile ? phone : desktop)
      if (mobile) {
        await next(9.4, 'GREEN & WRIGHT', 'phone-green-st')
        await next(21.5, 'ILLINI UNION', 'phone-altgeld')
        await next(39.56, 'COUNTY MARKET', 'phone-headlights', '1')
        await page.waitForTimeout(590)
        await shot('phone-inbound-22')
        await seed({ resolution: 320 })
        await shot('phone-pixels-320')
        await click('#quality')
        await shot('phone-pixels-480')
      }
      await seed({ aura: 1000 })
      await click('#shop')
      await click('#bulk button:nth-of-type(2)')
      const price = (n) =>
        Array.from({ length: n }, (_, i) => Math.ceil(8 * 1.16 ** i)).reduce((a, b) => a + b)
      assert.match(await page.locator('[data-id="0"] b').innerText(), new RegExp('^' + price(10)))
      await shot(prefix + 'bulk-10')
      await click('[data-id="0"]')
      assert.equal((await state()).aura, 1000 - price(10))
      await click('#bulk button:nth-of-type(3)')
      await shot(prefix + 'bulk-max')
      await click('[data-id="0"]')
      const { aura, owned } = await state()
      assert.equal(aura, 1000 - price(owned[0]))
      assert.ok(owned[0] > 10 && price(owned[0] + 1) > 1000)
      await click('#close')
      const duel = async (counters, title, label) => {
        await seed({ counters, owned: [6, 5, 4, 2, 1, 0, 0, 0, 0, 0] })
        await press('2')
        await page.locator('#tactic').filter({ hasText: title }).waitFor()
        await page.waitForTimeout(450)
        await shot(prefix + label)
      }
      await duel(0, 'AirPods', 'anc')
      if (mobile) {
        await page.keyboard.down('Space')
        await page.waitForFunction(() => document.querySelector('#lungs span').textContent === 'RELEASE!')
        await page.keyboard.up('Space')
      } else {
        await press('Space')
        await page.waitForFunction(() => document.querySelector('#echo').classList.contains('ready'))
        await press('Space')
      }
      await page.waitForTimeout(208)
      await shot(prefix + 'anc-pop')
      assert.equal((await state()).counters, 1)
      await duel(1, 'Fake call', 'call')
      const { width, height } = mobile ? phone : desktop
      await page.mouse.click(width / 2, height * (mobile ? 0.475 : 0.555))
      assert.equal((await state()).counters, 3)
      assert.equal((await state()).yells, 0)
      await shot(prefix + 'exposed')
      if (!mobile) {
        await duel(3, 'Behind Ginger', 'duck')
        await press('1')
        await page.waitForTimeout(610)
        await page.mouse.click(1095, 350)
        assert.equal((await state()).counters, 7)
        await shot('flushed')
      }
    }
    await page.setViewportSize(desktop)
  }
  const checkCabin = async (mobile) => {
    const prefix = mobile ? 'phone-' : ''
    const owned = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0]
    await page.setViewportSize(mobile ? phone : desktop)
    await seed({ owned, route: mobile ? 1 : 0 })
    // Boarding flies the camera to the front seats before the props line up.
    await page.waitForTimeout(950)
    const [x, y] = mobile ? [317, 349] : [1095, 350]
    await page.mouse.move(x, y)
    await shot(prefix + 'hover')
    await page.mouse.click(x, y)
    await page.locator('#toast').filter({ hasText: 'Stop requested' }).waitFor()
    await shot(prefix + 'pull')
    await page.mouse.click(...(mobile ? [51, 391] : [425, 395]))
    await page.locator('#buff').filter({ hasText: '2× BASS' }).waitFor()
    await page.waitForTimeout(155)
    await shot(prefix + 'bass')
    await page.mouse.click(...(mobile ? [60, 272] : [310, 304]))
    await page.locator('#event').filter({ hasText: 'Act casual' }).waitFor()
    await shot(prefix + 'mirror')
    await page.locator('#toast').filter({ hasText: 'Sneak Aura Jackpot' }).waitFor()
    assert.equal(await page.locator('#burst b').count(), 0)
    await page.reload()
    assert.equal((await state()).yells, 0)
    await seed({ owned, lapTime: 93.45, damage: 97, route: mobile ? 3 : 4 })
    await page.locator('#buff').filter({ hasText: 'ENCORE' }).waitFor()
    await page.waitForTimeout(330)
    await shot(prefix + 'encore')
    await press('Space')
    await page.waitForFunction(() => document.querySelector('#echo').classList.contains('ready'))
    await press('Space')
    assert.match(await page.locator('#burst b').last().innerText(), /4× ECHO!/)
    assert.match(await page.locator('#prize').innerText(), /ENCORE BREAK/)
    await page.waitForTimeout(415)
    await shot(prefix + 'finale')
    await postcard(prefix + 'postcard', () => (mobile ? click('#postcard') : press('p')))
  }
  try {
    await page.goto(url)
    await page.waitForFunction(() => document.querySelector('#db').textContent === '32')
    await page.waitForTimeout(550)
    await shot('title')
    await click('#mix')
    await click('[data-audio=voice]')
    await click('#mix')
    await click('#hop')
    initial = await state()
    await shot('aisle')
    await benchmark('aisle')
    await press('2')
    await page.waitForTimeout(120)
    await shot('camera-transition')
    await benchmark('dev')
    await shot('dev-cam-7-cast')
    await press('3')
    await benchmark('cutaway')
    await shot('cutaway')
    await press('4')
    await benchmark('orbit')
    await shot('orbit')
    await seed({ route: 3, owned: [4, 4, 3, 2, 1, 0, 0, 0, 0, 0] })
    await benchmark('nightRain')
    await shot('night-rain')
    // Observe decoded one-shots after the frame benchmarks without changing playback.
    await page.addInitScript(() => {
      const start = AudioBufferSourceNode.prototype.start
      window.cues = []
      const connect = DelayNode.prototype.connect
      DelayNode.prototype.connect = function (gain, ...args) {
        window.reflection = gain.gain
        return connect.call(this, gain, ...args)
      }
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (!this.loop) window.cues.push([this.buffer.duration, this.playbackRate.value])
        return start.apply(this, args)
      }
    })
    await seed({})
    await click('#mix')
    await page.getByLabel('SFX volume').press('ArrowLeft')
    assert.equal((await state()).levels[1], 79)
    await click('#mix')
    await click('#yell')
    await press('Space')
    for (let i = 0; i < 6; i++) await page.mouse.click(720, 430)
    assert.ok(Number(await page.locator('#aura').innerText()) >= 8)
    await click('#shop')
    await click('[data-id="0"]')
    assert.ok(parseInt(await page.locator('#db').innerText()) > 32)
    await click('#close')
    await page.locator('#echo').waitFor({ state: 'hidden' })
    await page.keyboard.down('Space')
    await page.waitForFunction(() => document.querySelector('#lungs span').textContent === 'RELEASE!')
    await page.keyboard.up('Space')
    assert.match(await page.locator('#burst').innerText(), /MEGA ECHO/)
    for (const factor of [2, 3, 5]) {
      await page.waitForFunction(() => document.querySelector('#echo').classList.contains('ready'))
      await press('Space')
      assert.match(await page.locator('#burst b').last().innerText(), new RegExp(factor + '× ECHO!'))
    }
    await page.waitForTimeout(420)
    await shot('echo-return')
    const pitches = await page.evaluate(() =>
      window.cues.filter(([duration]) => duration < 0.7).map(([, rate]) => rate),
    )
    assert.equal(pitches.length, 3)
    assert.ok(pitches[0] < pitches[1] && pitches[1] < pitches[2])
    await click('#mix')
    await click('[data-audio=mute]')
    await click('#mix')
    await click('#quality')
    assert.match(await page.locator('#quality').innerText(), /720p/)
    await click('#quality')
    await click('#quality')
    await page.mouse.move(720, 440)
    await press('2')
    await page.waitForTimeout(920)
    await shot('side-eye')
    await press('4')
    assert.equal(await page.locator('#view').innerText(), 'Hype Orbit')
    await page.reload()
    assert.equal((await state()).owned[0], 1)
    await click('#hop')
    await seed({ owned: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0] }, 120000)
    assert.match(await page.locator('dialog strong').innerText(), /240 Aura/)
    await click('#confirm')
    await seed({ damage: 99 })
    await press('2')
    await press('Space')
    assert.match(await page.locator('#prize').innerText(), /jackpot/)
    await page.waitForTimeout(870)
    await shot('jackpot')
    await seed({ damage: 0, crash: 0, owned: [6, 6, 5, 3, 2, 0, 0, 0, 0, 0], earned: 12000, aura: 3400 })
    await press('Space')
    await page.waitForTimeout(240)
    await shot('aisle-shockwave')
    assert.ok(parseInt(await page.locator('#db').innerText()) >= 75)
    await seed({ owned: [7, 8, 6, 5, 5, 4, 3, 2, 1, 1], earned: 300000, aura: 240000 })
    await press('3')
    await click('#shop')
    await page.waitForTimeout(300)
    await press('Space')
    await page.waitForTimeout(145)
    await shot('cutaway-upgrades')
    await click('nav button:nth-child(2)')
    await page.waitForTimeout(200)
    await shot('upgrades')
    await click('[data-id="0"]')
    assert.match(await page.locator('[data-id="0"]').innerText(), /Owned/)
    await click('nav button:nth-child(3)')
    await click('[data-id="1"]')
    await click('#confirm')
    assert.equal(await page.locator('#route').innerText(), '12 TEAL')
    await page.waitForTimeout(500)
    await shot('all-aboard')
    await page.locator('#doors').waitFor({ state: 'hidden' })
    await click('[data-line="0"][data-choice="1"]')
    await click('#confirm')
    await page.reload()
    assert.equal((await state()).route, 1)
    assert.equal((await state()).perks[0], 1)
    await click('#hop')
    await seed({ route: 3, damage: 27, owned: [4, 4, 3, 2, 1, 0, 0, 0, 0, 0] })
    await page.setViewportSize(phone)
    await page.waitForTimeout(320)
    await shot('mobile-portrait')
    const yell = await page.locator('#yell').boundingBox()
    await page.mouse.move(yell.x + 50, yell.y + 20)
    await page.mouse.down()
    await page.waitForTimeout(450)
    await shot('mobile-inhale')
    await page.waitForFunction(() => document.querySelector('#lungs span').textContent === 'RELEASE!')
    await page.mouse.up()
    assert.match(await page.locator('#burst').innerText(), /MEGA ECHO/)
    await page.waitForTimeout(100)
    await shot('mobile-overcharge')
    await page.waitForTimeout(2200)
    await click('#shop')
    await page.waitForTimeout(230)
    await shot('mobile-shop')
    await click('nav button:nth-child(4)')
    await shot('mobile-stats')
    await page.reload()
    await page.waitForTimeout(350)
    await shot('mobile-title')
    await press('Enter')
    await page.locator('#yell').waitFor()
    await page.setViewportSize(desktop)
    await seed({ route: 1, owned: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0] })
    await press('3')
    await page.locator('#stop.boarding-now').waitFor({ timeout: 12000 })
    assert.match(await page.locator('#stop').innerText(), /GREEN & WRIGHT/)
    await page.waitForTimeout(420)
    const boarding = await page.evaluate(() => window.reflection.value)
    await shot('teal-boarding')
    await page.locator('#stop').filter({ hasText: 'ILLINI UNION' }).waitFor()
    await press('1')
    await page.waitForTimeout(600)
    await shot('teal-chorus')
    const closed = await page.evaluate(() => window.reflection.value)
    assert.ok(boarding > 0 && closed > boarding * 2)
    // MP3 decoding retains up to two extra frames of encoder padding in WebKit.
    const sounds = await page.evaluate(() => window.cues.map(([duration]) => duration).filter((n) => n > 1))
    assert.equal(sounds.length, 3)
    for (const [i, seconds] of [1.1, 1.5, 3].entries()) assert.ok(Math.abs(sounds[i] - seconds) < 0.08)
    await seed({ route: 2 })
    await press('3')
    await page.waitForTimeout(600)
    await shot('gold-twilight')
    await seed({ route: 4, owned: [0, 0, 0, 0, 0, 0, 1, 0, 0, 1] })
    await page.waitForTimeout(300)
    await shot('yellow-express')
    await press('3')
    await page.waitForTimeout(600)
    await shot('flashmob')
    await click('#shop')
    await click('nav button:nth-child(4)')
    assert.match(await page.locator('.hype').innerText(), /Bus Hype/)
    await shot('hype')
    await click('#export')
    const field = page.getByLabel('Save string')
    const exported = await field.inputValue()
    assert.equal(JSON.parse(exported).version, 6)
    await click('#confirm')
    await seed({ aura: 22 })
    await click('#shop')
    await click('nav button:nth-child(4)')
    await click('#import')
    await field.fill('broken')
    await click('#confirm')
    assert.match(await page.locator('dialog strong').innerText(), /unchanged/)
    await click('#confirm')
    assert.equal((await state()).aura, 22)
    await click('#import')
    await field.fill(exported)
    await click('#confirm')
    await click('#confirm')
    await page.locator('#hop').waitFor()
    assert.equal((await state()).route, 4)
    assert.equal((await state()).owned[9], 1)
    await checkV7()
    await checkV5()
    await checkCabin(false)
    await checkCabin(true)
    await page.setViewportSize(desktop)
    await seed({ voice: true, beat: false, sfx: false })
    await page.waitForTimeout(650)
    for (let i = 0; i < 5; i++) {
      await press('Space')
      await page.waitForTimeout(600)
    }
    const crew = await page.evaluate(() => window.cues.map(([, rate]) => rate))
    assert.equal(crew.length, 5)
    assert.equal(new Set(crew.slice(0, 4)).size, 4)
    assert.equal(crew[0], crew[4])
    // Advance only the long waits between events. All performance samples use the real display clock.
    await page.clock.install()
    await seed({ aura: 1000 })
    const event = page.locator('#event')
    for (const [i, label] of ['golden-event', 'hype-stop', 'act-casual'].entries()) {
      if (i > 0) await seed({ gold: i, aura: 1000 })
      await page.waitForTimeout(950)
      await page.clock.fastForward(18100)
      await event.waitFor({ state: 'visible' })
      await shot(label)
      if (i === 2) {
        await press('Space')
        await page.locator('#toast').filter({ hasText: 'Sneak Aura Jackpot' }).waitFor()
        assert.equal(await page.locator('#aura').innerText(), '1.15K')
      } else {
        const point = await event.evaluate((b) => [
          (parseFloat(b.style.getPropertyValue('--x')) * innerWidth) / 100,
          (parseFloat(b.style.getPropertyValue('--y')) * innerHeight) / 100,
        ])
        await page.mouse.click(...point)
        await event.waitFor({ state: 'hidden' })
        assert.match(await page.locator('#buff').innerText(), i === 0 ? /7× FRENZY/ : /5× CLICKS/)
      }
    }
    await click('#shop')
    await click('nav button:nth-child(4)')
    assert.match(await page.locator('#items').innerText(), /Sneak jackpots/)
    await checkGL()
    console.log(name, 'errors', errors.length)
    await writeFile(
      directory + '/' + name + '.json',
      JSON.stringify({ results, errors: errors.length }, null, 2),
    )
    assert.equal(errors.length, 0)
    return Object.values(results).every((sample) => sample.fps >= 60 && sample.maxMs < 25)
  } finally {
    await browser.close()
  }
}
try {
  // Name one engine to run it alone.
  const only = process.argv[2]
  for (const engine of [webkit, chromium].filter((e) => !only || e.name() === only)) {
    if (!(await ride(engine))) {
      console.error(engine.name() + ' below 60 FPS or missed a frame')
      process.exitCode = 1
    }
  }
} finally {
  await previewServer.close()
}
