// node --experimental-strip-types tools/roof-shell-check.mjs
import assert from 'node:assert/strict'
import { Color } from 'three'
import { shellGeometry, validRoofShell } from '../src/scene/roofShell.ts'

const slope = { vertices: [[0, 3, 0], [0, 3, 5], [2, 5, 5], [2, 5, 0]] }
const gable = { vertices: [[0, 3, 0], [2, 5, 0], [4, 3, 0]], color: '#bB7733' }
const shell = { encloses: ['loft'], faces: [slope, gable] }
assert.ok(validRoofShell(shell))
for (const encloses of [null, [' '], [1], Array(33).fill('loft')]) {
  assert.equal(validRoofShell({ ...shell, encloses }), false)
}
for (const faces of [[], [null], Array(2049).fill(slope), [{ ...gable, color: 'red' }], [{ vertices: [[0, 0, 0]] }]]) {
  assert.equal(validRoofShell({ ...shell, faces }), false)
}
for (const point of [[0, 0], [NaN, 0, 0], [0, '5', 0], [0, 0, Infinity], [10001, 0, 0]]) {
  assert.equal(validRoofShell({ ...shell, faces: [{ vertices: [point, ...gable.vertices.slice(1)] }] }), false)
}

const { top, trim, box, chimneys } = shellGeometry(shell)
assert.deepEqual(box, { minX: 0, maxX: 4, minZ: 0, maxZ: 5, maxY: 5 })
assert.deepEqual(chimneys, [])
for (const [mesh, count, color] of [[top, 6, '#4d3933'], [trim, 3, gable.color]]) {
  assert.equal(mesh.attributes.position.count, count)
  assert.equal(mesh.attributes.normal.count, count)
  assert.equal(mesh.attributes.color.count, count)
  assert.equal(new Color().fromBufferAttribute(mesh.attributes.color, 0).getHexString(), color.slice(1).toLowerCase())
  mesh.dispose()
}
const plain = shellGeometry({ encloses: [], faces: [slope] })
assert.equal(plain.trim.attributes.position.count, 0)
plain.top.dispose()
plain.trim.dispose()
