// node --experimental-strip-types tools/ground-cuts-check.mjs
import assert from 'node:assert/strict'
import { collectGroundCuts, GROUND_HALF, groundCutVertices } from '../src/model/groundCuts.ts'

const side = { x: 2, z: 1, w: 6, d: 4, grade: -.70 }
const well = { x: 4, z: 2, w: 2, d: 1, grade: -1.44 }
const base = -.125
const cuts = collectGroundCuts([{groundCuts:[side]}, {groundCuts:[well]}])
assert.deepEqual(cuts,[side,well])
const { positions: mesh } = groundCutVertices(cuts,base)
assert.ok(mesh?.length && mesh.every(Number.isFinite))
assert.deepEqual(mesh,groundCutVertices([well,side],base).positions)
assert.equal(groundCutVertices([],base),undefined)
assert.equal(groundCutVertices(cuts,-1.565),undefined) // Basement cutaway is already below the deepest local grade.
assert.equal(groundCutVertices(cuts,NaN),undefined)
assert.deepEqual(collectGroundCuts([{groundCuts:[null,{...side,w:-1},{...side,x:Infinity},
  {...side,grade:'-1'},{...side,x:GROUND_HALF}]},{groundCuts:'bad'}]),[])
assert.deepEqual(collectGroundCuts([{groundCuts:Array(33).fill(side)}]),[])
assert.deepEqual(collectGroundCuts([{groundCuts:Array(17).fill(side)},{groundCuts:Array(17).fill(well)}]),[])

const tops = [], walls = []
for (let i=0; i<mesh.length; i+=18) {
  const q = []
  for (let j=i; j<i+18; j+=3) q.push([...mesh.slice(j,j+3)])
  const [a,b,c] = q
  const ab=b.map((v,k)=>v-a[k]), ac=c.map((v,k)=>v-a[k])
  const normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]]
  const xs=q.map(v=>v[0]), ys=q.map(v=>v[1]), zs=q.map(v=>v[2])
  const rect={x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)}
  if(Math.max(...ys)===Math.min(...ys)) {
    assert.ok(normal[1]>0)
    tops.push({...rect,grade:base+a[1]})
  } else {
    assert.ok(normal[1]===0 && (normal[0]!==0 || normal[2]!==0))
    walls.push({...rect,normal})
  }
}
function grade(x,z) {
  const hit = tops.filter(t=>x>t.x0&&x<t.x1&&z>t.z0&&z<t.z1)
  assert.equal(hit.length,1,'Missing or overlapping terrain')
  return hit[0].grade
}
for(const [x,z,height] of [[-1,-1,base],[2.5,1.3,-.70],[5.2,2.4,-1.44],[8.2,3.7,base]])
  assert.ok(Math.abs(grade(x,z)-height)<1e-6)
for(const w of walls) {
  const mx=(w.x0+w.x1)/2, mz=(w.z0+w.z1)/2
  const dx=Math.sign(w.normal[0])*.0001, dz=Math.sign(w.normal[2])*.0001
  assert.ok(grade(mx+dx,mz+dz)<grade(mx-dx,mz-dz),'Return should face lower terrain')
}
assert.ok(walls.length>=8)
const lawn = {grade:-.6,slope:{axis:'x',from:10,to:15,grade:-.02}}
assert.equal(groundCutVertices([],-1.565,lawn),undefined)
assert.equal(groundCutVertices([],base,{grade:'bad'}),undefined)
assert.equal(groundCutVertices([],base,{grade:0,slope:{axis:'x',from:0,to:0,grade:-1}}),undefined)
const yard=groundCutVertices([well],base,lawn)
assert.equal(yard.grassStart,30,'Only the landing and four retaining faces are concrete')
for(let i=yard.grassStart*3;i<yard.positions.length;i+=3){
  const [x,y]=yard.positions.slice(i,i+2)
  assert.ok(Math.abs(y+base-(x<=10?-.6:-.02))<1e-6,'Continuous grade up to driveway')
}
const flat=groundCutVertices([],base,{grade:-.5})
assert.equal(flat.grassStart,0)
assert.equal(flat.positions.length,18)
const alongZ=groundCutVertices([{x:1,z:10,w:1,d:5,grade:-.31}],base,{grade:-.6,slope:{...lawn.slope,axis:'z'}})
assert(alongZ.positions.every(Number.isFinite))
assert(alongZ.positions.some((n,i)=>i%3===2&&Math.abs(n-12.5)<1e-5),'Intersection with graded lawn')
console.log('PASS: unchanged ordinary/lowest cutaway; nested absolute grades; closed inward-facing returns; bounded malformed imports.')
