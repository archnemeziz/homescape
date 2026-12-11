import type { Level } from './types'

type Cut = NonNullable<Level['groundCuts']>[number]
type Point = [number, number, number]
export const GROUND_HALF = 600
const LIMIT = 32 // At most (2 * LIMIT + 1)^2 cells in the terrain mesh.

/** Ignore malformed imports; don't render an arbitrary subset when too many cuts are visible. */
export function collectGroundCuts(hosts: readonly Pick<Level, 'groundCuts'>[]): Cut[] {
  const cuts: Cut[] = []
  for (const host of hosts) {
    if (!Array.isArray(host.groundCuts) || host.groundCuts.length > LIMIT) continue
    for (const c of host.groundCuts) {
      if (!c || ![c.x, c.z, c.w, c.d, c.grade].every(Number.isFinite) || c.w < .01 || c.d < .01 ||
          c.x < -GROUND_HALF || c.z < -GROUND_HALF || c.x + c.w > GROUND_HALF || c.z + c.d > GROUND_HALF ||
          Math.abs(c.grade) > GROUND_HALF) continue
      cuts.push({ x: c.x, z: c.z, w: c.w, d: c.d, grade: c.grade })
      if (cuts.length > LIMIT) return []
    }
  }
  return cuts
}

/** Non-indexed upward surfaces and inward-facing vertical returns. Y is relative to the ordinary terrain plane. */
export function groundCutVertices(cuts: readonly Cut[], base: number): Float32Array | undefined {
  const lowered = cuts.filter(c => c.grade < base - .001)
  if (!Number.isFinite(base) || !lowered.length || lowered.length > LIMIT) return
  const xs = [...new Set([-GROUND_HALF, GROUND_HALF, ...lowered.flatMap(c => [c.x, c.x + c.w])])].sort((a,b) => a-b)
  const zs = [...new Set([-GROUND_HALF, GROUND_HALF, ...lowered.flatMap(c => [c.z, c.z + c.d])])].sort((a,b) => a-b)
  const heights = new Float64Array((xs.length-1) * (zs.length-1))
  const vertices: number[] = []
  const quad = (a: Point, b: Point, c: Point, d: Point) => vertices.push(...a, ...b, ...c, ...a, ...c, ...d)
  for (let j = 0; j < zs.length-1; j++) for (let i = 0; i < xs.length-1; i++) {
    const x0 = xs[i], x1 = xs[i+1], z0 = zs[j], z1 = zs[j+1]
    const mx = (x0+x1)/2, mz = (z0+z1)/2
    let y = 0
    for (const c of lowered) if (mx > c.x && mx < c.x+c.w && mz > c.z && mz < c.z+c.d) y = Math.min(y,c.grade-base)
    const k = j*(xs.length-1)+i
    heights[k] = y
    quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0])
    const left = heights[k-1], back = heights[k-(xs.length-1)]
    if (i && left !== y) quad([x0,y,z0],[x0,left,z0],[x0,left,z1],[x0,y,z1])
    if (j && back !== y) quad([x0,y,z0],[x1,y,z0],[x1,back,z0],[x0,back,z0])
  }
  return new Float32Array(vertices)
}
