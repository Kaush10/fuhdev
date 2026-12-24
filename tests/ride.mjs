import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'

const directory = '/tmp/fuhdev-v2-qa'
await mkdir(directory, { recursive: true })
const previewServer = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = previewServer.resolvedUrls.local[0]
const desktop = { width: 1440, height: 900 }
const phone = { width: 390, height: 844 }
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
            if (samples.length < 241) return requestAnimationFrame(step)
            const times = samples
              .slice(1)
              .map((t, i) => t - samples[i])
              .sort((a, b) => a - b)
            resolve({
              fps: 240000 / (now - samples[0]),
              medianMs: +times[120].toFixed(2),
              p95Ms: +times[228].toFixed(2),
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
  try {
    await page.goto(url)
    await page.waitForFunction(() => document.querySelector('#db').textContent === '32')
    await page.waitForTimeout(550)
    await shot('title')
    const voice = page.locator('[data-audio=voice]')
    if (await voice.isEnabled()) await voice.click()
    await click('#hop')
    initial = await state()
    await shot('aisle')
    await benchmark('aisle')
    await press('2')
    await benchmark('dev')
    await shot('dev-cam-7-cast')
    await press('3')
    await benchmark('cutaway')
    await seed({ route: 3, owned: [4, 4, 3, 2, 1, 0, 0, 0, 0, 0] })
    await benchmark('nightRain')
    await shot('night-rain')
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
    await click('[data-audio=mute]')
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
    await click('#shop')
    await page.waitForTimeout(230)
    await shot('mobile-shop')
    await page.reload()
    await page.waitForTimeout(350)
    await shot('mobile-title')
    await page.setViewportSize(desktop)
    // Advance only the long waits between events. All performance samples use the real display clock.
    await page.clock.install()
    await seed({ aura: 1000 })
    const event = page.locator('#event')
    for (const [i, label] of ['golden-event', 'hype-stop', 'act-casual'].entries()) {
      if (i > 0) await seed({ gold: i, aura: 1000 })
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
    await writeFile(directory + '/' + name + '.json', JSON.stringify({ results, errors: errors.length }, null, 2))
    assert.equal(errors.length, 0)
    return Object.values(results).every((sample) => sample.fps >= 60)
  } finally {
    await browser.close()
  }
}
try {
  for (const engine of [chromium, webkit]) {
    if (!(await ride(engine))) {
      console.error(engine.name() + ' below 60 FPS')
      process.exitCode = 1
    }
  }
} finally {
  await previewServer.close()
}
