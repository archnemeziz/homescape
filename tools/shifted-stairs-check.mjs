// Synthetic stairs regression. Loads the application modules without a browser, a listening server, or HA.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false, envDir: false, resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
})
try {
  const { stairTarget, stairsHeightLocal } = await server.ssrLoadModule('/src/model/stairs.ts')
  const { stairwellsOf, ceilingHoles } = await server.ssrLoadModule('/src/model/stairwell.ts')
  const { buildColliders, resolve, walkFlights, walkStairs } = await server.ssrLoadModule('/src/scene/fps.ts')
  const { railEdges } = await server.ssrLoadModule('/src/model/stairwell.ts')
  const { APERTURE_INSET } = await server.ssrLoadModule('/src/model/geometry.ts')
  const level = (id, elevation, baseHeight) => ({ id, elevation, baseHeight, rooms: [], items: [] })
  const stairs = (id, x, targetLevelId) => ({ id, kind: 'stairs', x, z: 0, rot: 0, len: 1, len2: 4, targetLevelId })
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`)
  // An exterior approach reaches the landing from outside: it does not cut a ceiling or add stairwell rails.
  const approach = level('path', 0, 0), porch = level('porch', 0, 1)
  approach.items.push({ ...stairs('front', 2, porch.id), variant: 'exterior', stepCount: 6 })
  const pair = [approach, porch]
  assert.deepEqual(ceilingHoles(approach, pair), [])
  assert.deepEqual(stairwellsOf(pair, porch), [])
  assert.equal(walkStairs(walkFlights(pair, approach), 2, -1.99, .98).next, porch)
  assert.equal(walkStairs(walkFlights(pair, porch), 2, 1.99, -.98).next, approach)
  const low = level('basement', -1, -2.64), garage = level('garage', 0, -1.2), main = level('main', 0, 0)
  const office = level('studio', 1, 1.65), upper = level('upper', 1, 3.15)
  const lg = stairs('low-garage', 1, garage.id), lm = stairs('low-main', 3, main.id), mu = stairs('main-upper', 8, upper.id)
  low.items.push(lg, lm)
  main.items.push(mu)
  // Deliberately unordered: neither the nearest slab nor the first same-storey slab is necessarily the landing.
  const levels = [office, upper, garage, main, low]
  assert.equal(stairTarget(levels, low, lg), garage)
  assert.equal(stairTarget(levels, low, lm), main)
  assert.deepEqual(stairwellsOf(levels, garage).map(w => w.id), [lg.id])
  assert.deepEqual(stairwellsOf(levels, main).map(w => w.id), [lm.id])
  assert.deepEqual(stairwellsOf(levels, office), [])
  assert.deepEqual(stairwellsOf(levels, upper).map(w => w.id), [mu.id])
  assert.equal(ceilingHoles(low, levels).length, 2)
  const from = walkFlights(levels, low), back = walkFlights(levels, garage)
  near(walkStairs(from, 1, 0, 0.6).height, 0.72)
  const up = walkStairs(from, 1, -1.9, 1.3), down = walkStairs(back, 1, 0.5, -0.5)
  assert.equal(up.next, garage); near(up.shift, 1.44); near(up.height + up.shift, 1.404)
  assert.equal(down.next, low); near(down.shift, -1.44); near(down.height + down.shift, -0.9)
  assert.equal(walkStairs(from, 3, -1.9, 2.4).next, main)
  assert.equal(walkStairs(walkFlights(levels, office), 1, 0, 0).next, undefined)
  // With vertically aligned flights, the upper end of the incoming run must be reachable despite another ramp above.
  garage.items.push(stairs('garage-to-main', 1, main.id))
  const overlap = walkFlights(levels, garage)
  assert.equal(walkStairs(overlap, 1, -0.45, -0.5).next, low)
  assert.equal(walkStairs(overlap, 1, -1.9, 1.1).next, main)
  const u = { ...mu, variant: 'uRight', len: 2.1, len2: 2.6 }
  near(stairsHeightLocal(u, -.55, 1.3, 1.5), 0)
  near(stairsHeightLocal(u, -.55, -1.28, 1.5), .75)
  near(stairsHeightLocal(u, .55, 1.3, 1.5), 1.5)
  // Deleted, missing, self and downhill targets produce neither an opening nor a walk transition.
  for (const id of ['absent', undefined, garage.id, low.id]) {
    garage.items = [stairs('broken', 5, id)]
    assert.equal(stairTarget(levels, garage, garage.items[0]), undefined)
    assert.equal(ceilingHoles(garage, levels).length, 0)
    assert.equal(walkStairs(walkFlights(levels, garage), 5, -1.9, 0).next, undefined)
  }
  const legacy = [level('ground', 0), level('up', 1)]
  legacy[0].items.push(stairs('plain', 0))
  assert.equal(stairTarget([...legacy, main], legacy[0], legacy[0].items[0]), legacy[1])
  near(walkStairs(walkFlights(legacy, legacy[0]), 0, 0, 1.3).height, 1.4)
  assert.equal(walkStairs(walkFlights(legacy, legacy[0]), 0, -1.8, 2.5).next, legacy[1])
  assert.equal(stairwellsOf(legacy, legacy[1])[0].id, 'plain')
  // Two offset slabs: the lower room ends partway up the flight and the upper room starts before the top tread.
  // Use real authored wall apertures; neither an explicit stair link nor its floor hole erases a partition.
  const bottom = level('bottom', 0, 0), landing = level('landing', 0, 1.65), split = [landing, bottom]
  bottom.rooms.push({ id: 'low-room', floor: 'wood', x: -2, z: -.3, w: 4, d: 6 })
  landing.rooms.push({ id: 'high-room', floor: 'wood', x: -2, z: -6, w: 4, d: 6.65 })
  bottom.items.push(stairs('steps', 0, landing.id))
  const passage = (id, z, rot) => ({ id, kind: 'door', variant: 'opening', x: 0, z, rot, len: 1.15, len2: 2.6 })
  bottom.items.push(passage('lower-opening', -.3 + APERTURE_INSET, 0))
  landing.items.push(passage('upper-opening', .65 - APERTURE_INSET, Math.PI))
  function traverse(start, x0, z0, sign, distance) {
    let active = start, feet = 0, x = x0, z = z0
    const colliders = new Map(split.map(l => [l, buildColliders(l, stairwellsOf(split, l).flatMap(w => railEdges(w, [])))]))
    for (let d = 0; d < distance; d += .035) {
      const { segs, boxes } = colliders.get(active)
      ;[x, z] = resolve(x, z + sign * .035, segs, boxes)
      const step = walkStairs(walkFlights(split, active), x, z, feet)
      feet = step.height
      if (step.next) active = step.next
    }
    return { active, x, z, feet }
  }
  const ascent = traverse(bottom, 0, 2.45, -1, 5)
  assert.equal(ascent.active, landing); assert.ok(ascent.z < -2.4); near(ascent.feet, 0)
  const descent = traverse(landing, 0, -2.5, 1, 5)
  assert.equal(descent.active, bottom); assert.ok(descent.z > 2.4); near(descent.feet, 0)
  const solid = traverse(bottom, 1.1, 2.45, -1, 5)
  assert.equal(solid.active, bottom); assert.ok(solid.z > -.3)
  bottom.items.pop()
  assert.ok(traverse(bottom, 0, 2.45, -1, 5).z > -.3, 'A missing door must not make a real wall passable')
  console.log('PASS shifted and legacy stairs: explicit landings, openings, physical rise, both directions, stacked and U flights, invalid links, offset slabs with real wall collisions')
} finally {
  await server.close()
}
