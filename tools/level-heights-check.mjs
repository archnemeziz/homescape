// Node 22.13 or newer: node --experimental-strip-types tools/level-heights-check.mjs
import assert from 'node:assert/strict'
import { drawsLevel, FLOOR_H, groundHeight, levelBase, sameView } from '../src/model/levelHeights.ts'

const ground = { id: 'ground' }
const upper = { id: 'upper', elevation: 1 }
const cellar = { id: 'cellar', elevation: -1 }
const stock = [cellar, ground, upper]
assert.equal(levelBase(upper), FLOOR_H)
assert.equal(levelBase({ ...upper, baseHeight: NaN }), FLOOR_H)
assert.deepEqual(stock.filter((l) => drawsLevel(l, upper, true, false)), [ground, upper])
assert.deepEqual(stock.filter((l) => drawsLevel(l, ground, true, true)), stock)
assert.deepEqual(stock.filter((l) => drawsLevel(l, cellar, true, false)), [cellar])
assert.equal(groundHeight(stock, upper, true, false), -FLOOR_H)
assert.equal(groundHeight(stock, upper, false, false), 0)
assert.ok(groundHeight(stock, ground, true, true) === 0)

const hall = { id: 'hall', elevation: 0, viewGroup: 'entry' }
const wing = { id: 'wing', elevation: 0, baseHeight: -1.05, viewGroup: 'entry' }
const office = { id: 'office', elevation: 1, baseHeight: 1.75 }
const layout = [office, wing, hall, cellar]
assert.equal(sameView(hall, wing), true)
assert.equal(sameView({ ...hall, viewGroup: ' ' }, { ...wing, viewGroup: ' ' }), false)
for (const active of [hall, wing]) {
  for (const lower of [false, true]) assert.deepEqual(layout.filter((l) => drawsLevel(l, active, lower, false)), [wing, hall])
}
assert.equal(groundHeight(layout, hall, false, false), -1.05)
assert.equal(groundHeight(layout, wing, false, false), 0)
assert.deepEqual(layout.filter((l) => drawsLevel(l, office, true, false)), [office, wing, hall])
assert.equal(groundHeight(layout, office, true, false), -2.8)
console.log('PASS: unchanged legacy floors; shifted slab heights, cutaway terrain and simultaneous view groups')
