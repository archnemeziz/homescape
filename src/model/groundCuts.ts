import type { Level } from './types'

type Cut = NonNullable<Level['groundCuts']>[number]
type Lawn = NonNullable<Level['lawn']>
type Point = [number, number, number]
export const GROUND_HALF = 600
const LIMIT = 32 // Each cut adds two edges per axis and at most one intersection with a slope.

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

export function validLawn(value: Level['lawn']): value is Lawn {
  const bounded = (n: number) => Number.isFinite(n) && Math.abs(n) <= GROUND_HALF
  if (!value || !bounded(value.grade)) return false
  const s = value.slope
  return s === undefined || Boolean(s && (s.axis === 'x' || s.axis === 'z') &&
    bounded(s.from) && bounded(s.to) && bounded(s.grade) && s.to - s.from >= .01)
}

/** Non-indexed upward surfaces and inward-facing returns. Concrete first, then grass. Heights relative to base. */
export function groundCutVertices(cuts: readonly Cut[], base: number, lawn?: Lawn) {
  if (!Number.isFinite(base) || cuts.length > LIMIT) return
  // Do not bury a basement cutaway under the exterior grade.
  const site = validLawn(lawn) && Math.max(lawn.grade, lawn.slope?.grade ?? lawn.grade) <= base + .125 ? lawn : undefined
  const slope = site?.slope
  const low = site?.grade ?? base
  const high = slope?.grade ?? low
  const lowered = cuts.filter(c => c.grade < Math.max(low, high) - .001)
  if (!site && !lowered.length) return
  const axis = (key: 'x' | 'z') => {
    const ticks = new Set([-GROUND_HALF, GROUND_HALF, ...lowered.flatMap(c => [c[key], c[key] + (key === 'x' ? c.w : c.d)])])
    if (slope?.axis === key) {
      ticks.add(slope.from).add(slope.to)
      // Split where the slope meets a flat tread so the visible part stays horizontal.
      for (const c of lowered) if (c.grade > Math.min(low, high)) {
        ticks.add(slope.from + (slope.to - slope.from) * (c.grade - low) / (high - low))
      }
    }
    return [...ticks].sort((a,b) => a-b)
  }
  const xs = axis('x'), zs = axis('z')
  const grade = (x: number, z: number) => {
    if (!slope) return low
    const t = ((slope.axis === 'x' ? x : z) - slope.from) / (slope.to - slope.from)
    return low + (high - low) * Math.max(0, Math.min(1, t))
  }
  const heights = new Float64Array((xs.length-1) * (zs.length-1))
  const vertices: number[] = []
  const grass: number[] = []
  const quad = (out: number[], a: Point, b: Point, c: Point, d: Point) => out.push(...a, ...b, ...c, ...a, ...c, ...d)
  const point = (x: number, z: number, limit: number): Point => [x, Math.min(grade(x,z),limit)-base, z]
  for (let j = 0; j < zs.length-1; j++) for (let i = 0; i < xs.length-1; i++) {
    const x0 = xs[i], x1 = xs[i+1], z0 = zs[j], z1 = zs[j+1]
    const mx = (x0+x1)/2, mz = (z0+z1)/2
    let y = Infinity
    for (const c of lowered) if (mx > c.x && mx < c.x+c.w && mz > c.z && mz < c.z+c.d) y = Math.min(y,c.grade)
    const k = j*(xs.length-1)+i
    heights[k] = y
    const a=point(x0,z0,y), b=point(x0,z1,y), c=point(x1,z1,y), d=point(x1,z0,y)
    quad(site && y > grade(mx,mz) ? grass : vertices, a,b,c,d)
    const left = heights[k-1], back = heights[k-(xs.length-1)]
    if (i && left !== y && Math.min(left,y) < grade(x0,mz)) quad(vertices,a,point(x0,z0,left),point(x0,z1,left),b)
    if (j && back !== y && Math.min(back,y) < grade(mx,z0)) quad(vertices,a,d,point(x1,z0,back),point(x0,z0,back))
  }
  return { positions: new Float32Array(vertices.concat(grass)), grassStart: vertices.length / 3 }
}
