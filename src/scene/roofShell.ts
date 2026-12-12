import * as THREE from 'three'
import type { Level } from '@/model/types'
import type { RoofGeo } from './roof'

type RoofShell = NonNullable<Level['roofShell']>

/** Bound the mesh before expanding panels supplied by a portable plan. */
export function validRoofShell(value: unknown): value is RoofShell {
  if (!value || typeof value !== 'object' || !('encloses' in value) || !('faces' in value)) return false
  const { encloses, faces } = value
  if (!Array.isArray(encloses) || encloses.length > 32 || !Array.isArray(faces) || !faces.length || faces.length > 2048) return false
  for (const id of encloses) if (typeof id !== 'string' || id.length > 256 || !id.trim()) return false
  for (const face of faces) {
    if (!face || !Array.isArray(face.vertices) || (face.vertices.length !== 3 && face.vertices.length !== 4)) return false
    if (face.color !== undefined && (typeof face.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(face.color))) return false
    for (const point of face.vertices) {
      if (!Array.isArray(point) || point.length !== 3) return false
      for (const v of point) if (!Number.isFinite(v) || Math.abs(v) > 10000) return false
    }
  }
  return true
}

export function shellGeometry(shell: RoofShell): RoofGeo {
  const top = { positions: [] as number[], colors: [] as number[] }
  const trim = { positions: [] as number[], colors: [] as number[] }
  const bounds = new THREE.Box3()
  const point = new THREE.Vector3()
  const tint = new THREE.Color()
  for (const { vertices, color } of shell.faces) {
    const panel = color ? trim : top
    tint.set(color ?? '#4d3933')
    for (const i of vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) {
      panel.positions.push(...vertices[i])
      panel.colors.push(tint.r, tint.g, tint.b)
      bounds.expandByPoint(point.fromArray(vertices[i]))
    }
  }
  function geometry({ positions, colors }: typeof top) {
    const mesh = new THREE.BufferGeometry()
    mesh.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    mesh.computeVertexNormals()
    return mesh
  }
  const { min, max } = bounds
  return {
    top: geometry(top),
    trim: geometry(trim),
    chimneys: [],
    box: { minX: min.x, maxX: max.x, minZ: min.z, maxZ: max.z, maxY: max.y },
  }
}
