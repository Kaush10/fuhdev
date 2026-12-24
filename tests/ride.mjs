import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'

const directory = '/tmp/fuhdev-qa'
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
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log('error', e.message.slice(0, 250))
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || /WebGL.*(invalid|error|failed)/i.test(m.text())) errors.push(m.text())
    if (['error', 'warning'].includes(m.type())) console.log(name, m.type(), m.text().slice(0, 300))
  })
  const benchmark = (target) =>
    target.evaluate(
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
            resolve({ fps: +(240000 / (now - samples[0])).toFixed(2), medianMs: times[120], p95Ms: times[228] })
          }
          requestAnimationFrame(step)
        }),
    )
  const shot = async (label) => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: directory + '/' + name + '-' + label + '@2x.png', timeout: 12000 })
  }
  const click = (selector) => page.locator(selector).click()
  const press = (k) => page.keyboard.press(k)
  const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  const seed = async (patch, away = 0) => {
    await page.reload()
    await page.evaluate(
      ([k, patch, away]) =>
        localStorage.setItem(
          k,
          JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), ...patch, saved: Date.now() - away }),
        ),
      [key, patch, away],
    )
    await page.reload()
    await click('#hop')
  }
  try {
    const play = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    play.on('pageerror', (e) => errors.push(e.message))
    play.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await play.goto(url)
    await play.locator('#hop').click()
    await play.waitForTimeout(1200)
    const aisle = await benchmark(play)
    await play.close()
    await page.goto(url)
    await page.waitForFunction(() => document.querySelector('#db').textContent === '32')
    await page.waitForTimeout(550)
    await shot('title')
    const voice = page.locator('[data-audio=voice]')
    if (await voice.isEnabled()) await voice.click()
    await click('#hop')
    await shot('aisle')
    await click('#yell')
    await press('Space')
    for (let i = 0; i < 6; i++) await page.mouse.click(720, 430)
    assert.equal(await page.locator('#aura').innerText(), '8')
    await click('#shop')
    await click('[data-id="0"]')
    assert.ok(parseInt(await page.locator('#db').innerText()) > 32)
    await click('#close')
    await page.keyboard.down('Space')
    await page.waitForFunction(() => document.querySelector('#lungs span').textContent === 'RELEASE!')
    await page.keyboard.up('Space')
    assert.match(await page.locator('#burst').innerText(), /MEGA ECHO/)
    await click('[data-audio=mute]')
    await click('#quality')
    assert.match(await page.locator('#quality').innerText(), /720p/)
    await click('#quality')
    await click('#quality')
    await page.mouse.move(720, 440)
    await press('2')
    await page.waitForTimeout(920)
    await shot('dev')
    await press('4')
    assert.equal(await page.locator('#view').innerText(), 'Hype Orbit')
    await page.reload()
    assert.equal((await state()).owned[0], 1)
    await click('#hop')
    await seed({ owned: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0] }, 120000)
    assert.match(await page.locator('dialog strong').innerText(), /240 Aura/)
    await click('#confirm')
    await seed({ damage: 99 })
    await press('Space')
    assert.match(await page.locator('#prize').innerText(), /jackpot/)
    await shot('jackpot')
    await seed({ damage: 0, crash: 0, owned: [4, 5, 4, 2, 1, 0, 0, 0, 0, 0], earned: 12000, aura: 3400 })
    await press('Space')
    await page.waitForTimeout(240)
    await shot('shock')
    assert.ok(parseInt(await page.locator('#db').innerText()) >= 75)
    await seed({ owned: [7, 8, 6, 5, 5, 4, 3, 2, 1, 1], earned: 300000, aura: 240000 })
    await press('3')
    await click('#shop')
    await page.waitForTimeout(300)
    await shot('cutaway')
    await click('nav button:nth-child(2)')
    await page.waitForTimeout(200)
    await shot('upgrades')
    await click('[data-id="0"]')
    assert.match(await page.locator('[data-id="0"]').innerText(), /Owned/)
    await click('nav button:nth-child(3)')
    await click('[data-id="1"]')
    await click('#confirm')
    assert.equal(await page.locator('#route').innerText(), '12 TEAL')
    await page.reload()
    assert.equal((await state()).route, 1)
    await click('#hop')
    await seed({ route: 3, owned: [4, 4, 3, 2, 1, 0, 0, 0, 0, 0] })
    await page.waitForTimeout(350)
    await shot('rain')
    await page.evaluate(() => {
      const gl = document.querySelector('#bus').getContext('webgl2')
      if (gl.getError() !== gl.NO_ERROR) throw Error('WebGL error')
    })
    await page.setViewportSize(phone)
    await page.waitForTimeout(220)
    await shot('mobile')
    await click('#shop')
    await page.waitForTimeout(230)
    await shot('mobile-shop')
    await page.reload()
    await page.waitForTimeout(350)
    await shot('mobile-title')
    await page.setViewportSize(desktop)
    await click('#hop')
    await page.waitForTimeout(650)
    const rain = await benchmark(page)
    console.log(name, { aisle, rain, errors: errors.length })
    assert.equal(errors.length, 0)
    assert.ok(Math.round(aisle.fps) >= 60, name + ' below 60 FPS')
  } finally {
    await browser.close()
  }
}
try {
  for (const engine of [chromium, webkit]) await ride(engine)
} finally {
  await previewServer.close()
}
