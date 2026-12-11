import type { UnderfloorHeating } from './types'

export const hasHeatingOverlay = (overlay?: UnderfloorHeating) => Boolean(overlay?.runs?.length || overlay?.manifolds?.length)

/** Both the floor-only importer and rendering of a portable home accept the same bounded input. */
export function validUnderfloorHeating(value: unknown): value is UnderfloorHeating {
  if (!value || typeof value !== 'object' || !('runs' in value) || !('manifolds' in value)) return false
  const { runs, manifolds } = value
  if (Object.keys(value).length !== 2 || !Array.isArray(runs) || runs.length > 1024 || !Array.isArray(manifolds) || manifolds.length > 256) return false
  const coordinate = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 10000
  let points = 0
  for (const run of runs) {
    if (!Array.isArray(run) || run.length < 2 || (points += run.length) > 16000) return false
    for (const p of run) if (!Array.isArray(p) || p.length !== 2 || !coordinate(p[0]) || !coordinate(p[1])) return false
  }
  return manifolds.every((p: unknown) => p && typeof p === 'object' && 'x' in p && 'z' in p && Object.keys(p).length === 2 && coordinate(p.x) && coordinate(p.z))
}
