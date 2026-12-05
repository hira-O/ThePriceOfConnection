"use client"
import { useEffect, useMemo, useState } from "react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Line } from "@react-three/drei"
import * as THREE from "three"
import { SERIES } from "@/lib/colors"
import { Legend } from "@/components/legend"

type Pca = { explained_variance: number[]; features: string[]; loadings: number[][]; k: number;
  clusters: { cluster: number; n: number; median_alt_km: number; median_incl: number; top_constellation: string }[];
  points: { x: number; y: number; z: number; c: number; t: string }[] }

export function clusterName(c: Pca["clusters"][number]) {
  const alt = c.median_alt_km
  const band = alt < 2000 ? "LEO" : alt < 35000 ? "MEO" : "GEO"
  return `${band} · ~${Math.round(alt).toLocaleString()} km, ${Math.round(c.median_incl)}°`
}

function Points({ data }: { data: Pca }) {
  const geo = useMemo(() => {
    const ext = Math.max(...data.points.flatMap((p) => [Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)])) || 1
    const s = 2 / ext
    const pos = new Float32Array(data.points.length * 3), col = new Float32Array(data.points.length * 3)
    data.points.forEach((p, i) => {
      pos.set([p.x * s, p.z * s, p.y * s], i * 3)
      const c = new THREE.Color(SERIES[p.c % SERIES.length]); col.set([c.r, c.g, c.b], i * 3)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3))
    return g
  }, [data])
  return <points geometry={geo}><pointsMaterial size={0.035} vertexColors sizeAttenuation transparent opacity={0.85} /></points>
}

function Axes({ ev }: { ev: number[] }) {
  const L = 2.3
  const axes: { to: [number, number, number]; label: string }[] = [
    { to: [L, 0, 0], label: `PC1 (${(ev[0] * 100).toFixed(0)}%)` },
    { to: [0, 0, L], label: `PC2 (${(ev[1] * 100).toFixed(0)}%)` },
    { to: [0, L, 0], label: `PC3 (${(ev[2] * 100).toFixed(0)}%)` },
  ]
  return <>{axes.map((a) => (
    <group key={a.label}>
      <Line points={[[0, 0, 0], a.to]} color="#6b6b6b" lineWidth={1} />
    </group>))}</>
}

/** 3D scatter of objects in principal-component space, coloured by K-means cluster (notebook 01). */
export default function PcaScatter3D() {
  const [data, setData] = useState<Pca | null>(null)
  useEffect(() => { fetch("/data/pca_kmeans_3d.json").then((r) => r.json()).then(setData).catch(() => null) }, [])
  if (!data) return <div className="flex h-96 items-center justify-center text-sm text-muted-foreground">Loading…</div>
  return (
    <div className="grid gap-3">
      <Legend items={data.clusters.map((c) => ({ label: `Cluster ${c.cluster + 1}: ${clusterName(c)} (${c.n.toLocaleString()} objects)`, color: SERIES[c.cluster % SERIES.length] }))} />
      <div className="h-[460px] w-full overflow-hidden rounded-md bg-[#0b0d12]">
        <Canvas camera={{ position: [3.2, 2.4, 3.2], fov: 45 }}>
          <Axes ev={data.explained_variance} />
          <Points data={data} />
          <OrbitControls enablePan={false} autoRotate autoRotateSpeed={0.6} />
        </Canvas>
      </div>
      <div className="text-xs text-muted-foreground">
        Gray axes: PC1 ({(data.explained_variance[0] * 100).toFixed(0)}% of variance, horizontal), PC2 ({(data.explained_variance[1] * 100).toFixed(0)}%, depth),
        PC3 ({(data.explained_variance[2] * 100).toFixed(0)}%, vertical). 5,000 sampled objects; drag to rotate.
      </div>
    </div>
  )
}
