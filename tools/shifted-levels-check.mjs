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
} finally {
  await b.close()
}
