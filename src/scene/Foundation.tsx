import { useLayoutEffect, useMemo, useRef } from 'react'
import { InstancedMesh, Matrix4 } from 'three'
import type { Level } from '@/model/types'
import { validFoundationStrip } from '@/model/levelHeights'

/** Separate strips leave room for windows, doors and lowered exterior approaches. */
export function Foundation({ strips }: { strips: NonNullable<Level['foundation']> }) {
  const mesh = useRef<InstancedMesh>(null)
  const pieces = useMemo(() => strips.length > 1024 ? [] : strips.filter(validFoundationStrip), [strips])
  useLayoutEffect(() => {
    if (!mesh.current) return
    const m = new Matrix4()
    pieces.forEach(({ x, z, w, d, bottom, top }, i) => {
      m.makeScale(w, top - bottom, d).setPosition(x + w / 2, (bottom + top) / 2, z + d / 2)
      mesh.current!.setMatrixAt(i, m)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [pieces])
  return pieces.length ? (
    <instancedMesh ref={mesh} name="foundation" args={[undefined, undefined, pieces.length]} castShadow receiveShadow>
      <boxGeometry /><meshStandardMaterial color="#918e89" roughness={0.96} />
    </instancedMesh>
  ) : null
}
