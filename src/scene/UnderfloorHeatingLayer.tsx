import { Line } from '@react-three/drei'
import { useMemo } from 'react'
import type { UnderfloorHeating } from '@/model/types'
import { validUnderfloorHeating } from '@/model/underfloorHeating'

const noRaycast = () => null
type Point = [number, number, number]

/** Two draw calls at most. Each pair is a segment: the last pipe in a run never connects to the next run. */
export function UnderfloorHeatingLayer({ overlay }: { overlay: UnderfloorHeating }) {
  const [pipes, marks] = useMemo(() => {
    const pipes: Point[] = [], marks: Point[] = []
    if (validUnderfloorHeating(overlay)) {
      for (const run of overlay.runs) {
        for (let i = 1; i < run.length; i++) pipes.push([run[i - 1][0], 0.04, run[i - 1][1]], [run[i][0], 0.04, run[i][1]])
      }
      for (const { x, z } of overlay.manifolds) {
        // A distribution bar with three branches is distinct from a pipe turn, including without colour.
        marks.push([x - 0.18, 0.045, z], [x + 0.18, 0.045, z])
        for (const dx of [-0.13, 0, 0.13]) marks.push([x + dx, 0.045, z], [x + dx, 0.045, z + 0.16])
      }
    }
    return [pipes, marks]
  }, [overlay])
  return (
    <group name="underfloor-heating">
      {pipes.length > 0 && <Line name="heating-runs" points={pipes} segments lineWidth={2.5} color="#f38327" depthTest={false} depthWrite={false} transparent toneMapped={false} renderOrder={20} raycast={noRaycast} />}
      {marks.length > 0 && <Line name="heating-manifolds" points={marks} segments lineWidth={4} color="#16a4a4" depthTest={false} depthWrite={false} transparent toneMapped={false} renderOrder={21} raycast={noRaycast} />}
    </group>
  )
}
