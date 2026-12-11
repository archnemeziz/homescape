// Run with a local demo dev server: HOMESCAPE_URL=http://127.0.0.1:5190/ node tools/shifted-levels-check.mjs
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = new URL(process.env.HOMESCAPE_URL ?? 'http://127.0.0.1:5190/')
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) throw new Error('Use a local development server with HA_URL unset')
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const p = await b.newPage({ viewport: { width: 1400, height: 900 }, locale: 'en-US', serviceWorkers: 'block' })
  await p.route('**/*', (r) => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort())
  await p.routeWebSocket('**/*', () => {}) // Demo test: no HA WebSocket and no HMR.
  await p.addInitScript(() => {
    localStorage.setItem('homescape-roof-v2', 'off')
    localStorage.setItem('homescape-labels', '0')
    localStorage.setItem('homescape-lower-floors', '0')
    localStorage.setItem('homescape-panel', '{"open":false}')
  })
  await p.goto(base.href)
  await p.waitForSelector('body[data-ready="1"]')
  await p.evaluate(() => {
    const level = (id, x, baseHeight) => ({
      id, name: id, elevation: 0, viewGroup: 'entry', baseHeight,
      rooms: [{ id: id + '-room', name: id, x, z: 0, w: 4, d: 4, floor: 'wood' }],
      items: [{ id: id + '-lamp', kind: 'floorLamp', x: x + 1, z: 2, rot: 0, entityId: 'light.fixture' }],
    })
    const s = window.__homescape.getState().layout
    s.setLayout({ version: 1, levels: [level('left', 0, 0), level('right', 4, -1.05)] })
    s.setMode('view')
    window.__homescape.planView(true)
  })
  const expected = async (left, right) => p.waitForFunction(async ([a, b]) => {
    const H = window.__homescape
    const x = await H.itemObject('left-lamp')
    const y = await H.itemObject('right-lamp')
    return x && y && Math.abs(x.y - a) < 0.001 && Math.abs(y.y - b) < 0.001
  }, [left, right])
  await expected(0, -1.05)
  await p.waitForTimeout(1200)
  const point = await p.evaluate(() => window.__homescape.project(6, -1.05, 2))
  assert.ok(point)
  await p.mouse.click(point.x, point.y)
  await p.waitForFunction(() => window.__homescape.getState().layout.levelId === 'right')
  assert.equal(await p.evaluate(() => window.__homescape.getState().layout.selection), null)
  await expected(1.05, 0)
  console.log('PASS: both wing meshes coexist; a pointer click focuses the correct slab without selecting a room or item')

  await p.evaluate(() => {
    const s = window.__homescape.getState().layout
    // Start the authoring test with two ordinary floors and a saved stair link that no longer exists.
    const levels = s.layout.levels.map((l, index) => {
      const { viewGroup: _, baseHeight: __, ...rest } = l
      return { ...rest, elevation: index, items: index ? [...l.items, { id: 'stair', kind: 'stairs', x: 6, z: 2, rot: 0, targetLevelId: 'old-upper' }] : l.items }
    })
    s.setLayout({ version: 1, levels })
    s.setLevel('right')
    s.setMode('edit')
  })
  await p.click('#floor-switcher')
  await p.click('#floor-split-settings')
  await p.fill('#floor-base-height', '-1.05 m')
  await p.press('#floor-base-height', 'Enter')
  const saved = () => p.evaluate(() => window.__homescape.getState().layout.layout.levels)
  assert.equal((await saved())[1].baseHeight, -1.05)
  assert.deepEqual(await p.locator('[data-level]').evaluateAll((buttons) => buttons.map((b) => b.dataset.level)), ['left', 'right'])
  await p.selectOption('#floor-view-peer', 'level:left')
  let edited = await saved()
  assert.ok(edited[0].viewGroup && edited[0].viewGroup === edited[1].viewGroup)
  await p.evaluate(() => window.__homescape.getState().layout.undo())
  edited = await saved()
  assert.ok(!edited[0].viewGroup && !edited[1].viewGroup && edited[1].baseHeight === -1.05)
  await p.evaluate(() => window.__homescape.getState().layout.redo())
  await p.selectOption('#floor-view-peer', '')
  assert.ok((await saved()).every((l) => !l.viewGroup))
  await p.getByRole('button', { name: 'Restore default height' }).click()
  assert.equal((await saved())[1].baseHeight, undefined)
  await p.evaluate(() => window.__homescape.getState().layout.undo())
  assert.equal((await saved())[1].baseHeight, -1.05)
  await p.click('#floor-switcher')
  await p.evaluate(() => window.__homescape.select({ type: 'item', id: 'stair' }))
  const target = p.locator('#stair-target-level')
  if (!await target.isVisible()) await p.click('#panel-toggle')
  assert.equal(await target.inputValue(), 'old-upper')
  assert.ok(await target.locator('option[value="old-upper"]').evaluate((o) => o.disabled))
  assert.deepEqual(await target.locator('option').evaluateAll((opts) => opts.map((o) => o.value)), ['', 'old-upper', 'left'])
  await target.selectOption('left')
  assert.equal((await saved())[1].items.find((it) => it.id === 'stair').targetLevelId, 'left')
  await p.evaluate(() => window.__homescape.getState().layout.undo())
  assert.equal(await target.inputValue(), 'old-upper')
  console.log('PASS: height, reset, grouping, ungrouping, stair destination and undo through the editor')

  await p.setViewportSize({ width: 390, height: 844 })
  await p.click('#floor-switcher')
  await p.click('#floor-split-settings')
  const box = await p.locator('#floor-base-height').boundingBox()
  assert.ok(box && box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844)
  console.log('PASS: the split-level height field fits a 390 px phone viewport')
} finally {
  await b.close()
}
