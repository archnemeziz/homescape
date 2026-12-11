// Run against npm run dev; the isolated browser uses a synthetic home and no HA connection.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const sample = JSON.parse(await readFile(new URL('../docs/examples/underfloor-heating.json', import.meta.url), 'utf8'))
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, locale: 'en-US' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(process.env.HOMESCAPE_URL ?? 'http://localhost:5190/')
  await page.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 90_000 })
  await page.evaluate(() => {
    const h = window.__homescape
    h.getState().layout.setLayout({
      version: 1,
      levels: [
        { id: 'ground', name: 'Ground', elevation: 0, rooms: [{ id: 'room', name: 'Room', floor: 'tile', x: 0, z: 0, w: 4, d: 3 }], items: [] },
        { id: 'upper', name: 'Upper', elevation: 2.8, rooms: [], items: [] },
      ],
    })
    h.setMode('edit')
  })
  const openMenu = async () => {
    const button = page.locator('#floor-switcher')
    if (await button.getAttribute('aria-expanded') !== 'true') await button.click()
  }
  const input = page.locator('#heating-overlay-import')
  const toggle = page.locator('#heating-overlay-toggle')
  const upload = (obj) => input.setInputFiles({ name: 'overlay.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(obj)) })
  const groundData = () => page.evaluate(() => window.__homescape.getState().layout.layout.levels[0].underfloorHeating ?? null)
  const rendered = (expected) => page.waitForFunction(async (count) => {
    const { sceneRef } = await import('/src/scene/frame.ts')
    return (sceneRef.scene?.getObjectByName('underfloor-heating')?.children.length ?? 0) === count
  }, expected)
  await openMenu()
  assert.equal(await toggle.count(), 0, 'old plan has no toggle')
  await upload(sample)
  await rendered(2)
  assert.deepEqual(await groundData(), sample)
  assert.deepEqual(await page.evaluate(async () => {
    const { sceneRef } = await import('/src/scene/frame.ts')
    return sceneRef.scene.getObjectByName('underfloor-heating').children.map((line) => {
      const hits = []
      line.raycast(null, hits)
      return [line.name, line.geometry.attributes.instanceStart.count, hits.length]
    })
  }), [['heating-runs', 4, 0], ['heating-manifolds', 4, 0]], 'independent pipe runs and manifold geometry have no pick hits')
  await page.evaluate(() => window.__homescape.setMode('view'))
  await openMenu()
  assert.equal(await input.count(), 0, 'no editing controls in View')
  await toggle.uncheck()
  await rendered(0)
  await page.reload()
  await page.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 90_000 })
  await openMenu()
  assert.equal(await toggle.isChecked(), false, 'visibility preference survived reload')
  assert.deepEqual(await groundData(), sample, 'overlay drawing survived reload')
  await toggle.check()
  await rendered(2)
  await page.evaluate(async () => {
    const { cameraApi, useView } = await import('/src/scene/camera.ts')
    useView.getState().request({ kind: 'house' })
    useView.getState().setRoof('on')
    for (let i = 0; i < 10; i++) cameraApi.zoomOut()
  })
  const roof = (down) => page.waitForFunction(async (down) => {
    const { roofView } = await import('/src/scene/camera.ts')
    const alpha = roofView.alpha.ground
    return down ? alpha > 0.99 : alpha < 0.01
  }, down)
  await roof(true) // Explicit On wins over the overlay.
  await page.evaluate(async () => (await import('/src/scene/camera.ts')).useView.getState().setRoof('auto'))
  await roof(false)
  await toggle.uncheck()
  await roof(true) // The far-away house view returns without changing the saved roof mode.
  await toggle.check()
  await roof(false)
  await page.evaluate(async () => (await import('/src/scene/camera.ts')).useView.getState().setFps(true))
  await roof(true) // Walk mode retains ceilings even with an active drawing.
  await page.evaluate(async () => {
    const { useView } = await import('/src/scene/camera.ts')
    useView.getState().setRoof('off')
    useView.getState().setFps(false)
  })
  await roof(false)
  await page.evaluate(() => window.__homescape.getState().layout.setLevel('upper'))
  await rendered(0)
  assert.equal(await toggle.count(), 0, 'no active overlay on a different floor')
  await page.evaluate(() => {
    window.__homescape.getState().layout.setLevel('ground')
    window.__homescape.setMode('edit')
  })
  await openMenu()
  await upload({ runs: [[[0, 0]]], manifolds: [] })
  await page.getByText('Invalid heating overlay file.', { exact: true }).first().waitFor()
  assert.deepEqual(await groundData(), sample, 'malformed import does not change the overlay')
  await Promise.all([
    page.waitForEvent('dialog').then((dialog) => dialog.dismiss()),
    upload({ runs: [], manifolds: [] }),
  ])
  assert.deepEqual(await groundData(), sample)
  page.once('dialog', (dialog) => dialog.accept())
  await upload({ runs: [], manifolds: [] })
  await rendered(0)
  assert.equal(await groundData(), null)
  await page.evaluate(() => window.__homescape.getState().layout.undo())
  await rendered(2)
  assert.deepEqual(await groundData(), sample, 'one Undo restores the replaced overlay')
  assert.deepEqual(await page.evaluate((overlay) => {
    const store = window.__homescape.getState().layout
    store.setLayout({ version: 1, levels: [{ id: 'empty', name: 'Empty', rooms: [], items: [], underfloorHeating: overlay }] })
    store.clearAll()
    return window.__homescape.getState().layout.backup.layout.levels[0].underfloorHeating
  }, sample), sample, 'a floor with only heating geometry counts as backup content')
  assert.deepEqual(errors, [])
  console.log('PASS floor heating: import, disjoint lines, manifold, no pick hits, toggle, roof reveal/overrides/walk, old/empty floor, persistence, invalid import, replace/cancel and undo')
} finally {
  await browser.close()
}
