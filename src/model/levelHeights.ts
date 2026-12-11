import type { Level } from './types'

/** Standard storey: wall 2.6 m plus slab 0.2 m. */
export const FLOOR_H = 2.8

type Slab = Pick<Level, 'id' | 'elevation' | 'baseHeight' | 'viewGroup' | 'foundation'>
type Strip = NonNullable<Level['foundation']>[number]

export function validFoundationStrip(s: Strip): boolean {
  return Boolean(s && [s.x, s.z, s.w, s.d, s.bottom, s.top].every(Number.isFinite) &&
    s.w > 0 && s.d > 0 && s.top <= 0 && s.top > s.bottom)
}

export function levelBase(level: Pick<Level, 'elevation' | 'baseHeight'>): number {
  return typeof level.baseHeight === 'number' && Number.isFinite(level.baseHeight) ? level.baseHeight : (level.elevation ?? 0) * FLOOR_H
}

export function sameView(a: Slab, b: Slab): boolean {
  return a.id === b.id || (typeof a.viewGroup === 'string' && a.viewGroup.trim() !== '' && a.viewGroup === b.viewGroup)
}

export function viewRooms(levels: Level[], focus: Level) {
  return focus.viewGroup ? levels.filter((l) => sameView(l, focus)).flatMap((l) => l.rooms) : focus.rooms
}

export function drawsLevel(level: Slab, focus: Slab, lower: boolean, walk: boolean): boolean {
  return walk || sameView(level, focus) || (lower && (level.elevation ?? 0) >= 0 && levelBase(level) < levelBase(focus))
}

/** Keep the flat terrain below visible shifted slabs without excavating every ordinary basement in walk mode. */
export function groundHeight(levels: Slab[], focus: Slab, lower: boolean, walk: boolean): number {
  const origin = levelBase(focus)
  let ground = lower || walk ? -Math.max(0, origin) : 0
  for (const l of levels) {
    if ((sameView(l, focus) || (l.baseHeight != null && (l.elevation ?? 0) >= 0)) && drawsLevel(l, focus, lower, walk)) {
      ground = Math.min(ground, levelBase(l) - origin)
      if (Array.isArray(l.foundation) && l.foundation.length <= 1024 && l.foundation.some(validFoundationStrip)) ground = Math.min(ground, -origin)
    }
  }
  return ground
}
