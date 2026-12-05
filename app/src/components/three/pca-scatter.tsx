"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { Canvas, type ThreeEvent } from "@react-three/fiber"
import { OrbitControls, Line } from "@react-three/drei"
import * as THREE from "three"
import { SERIES, SCENE_BG } from "@/lib/colors"
import { SceneTooltip } from "./earth"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

type Pca = { explained_variance: number[]; features: string[]; loadings: number[][]; k: number;
  clusters: { cluster: number; n: number; median_alt_km: number; median_incl: number; top_constellation: string }[];
  points: { x: number; y: number; z: number; c: number; t: string }[] }
const TYPE = { P: "Payload", R: "Rocket body", D: "Debris", U: "Unknown" } as Record<string, string>

export function clusterName(c: Pca["clusters"][number]) {
  const alt = c.median_alt_km
  const band = alt < 2000 ? "Low Earth orbit" : alt < 35000 ? "Medium orbit (navigation)" : "Geostationary"
  return `${band}, ~${Math.round(alt).toLocaleString()} km`
}

function Points({ pts, scale, onHover }: { pts: Pca["points"]; scale: number; onHover: (i: number | null, e?: ThreeEvent<PointerEvent>) => void }) {
  const geo = useMemo(() => {
    const pos = new Float32Array(pts.length * 3), col = new Float32Array(pts.length * 3)
    pts.forEach((p, i) => {
      pos.set([p.x * scale, p.z * scale, p.y * scale], i * 3)
      const c = new THREE.Color(SERIES[p.c % SERIES.length]); col.set([c.r, c.g, c.b], i * 3)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3))
    return g
  }, [pts, scale])
  return <points geometry={geo} onPointerMove={(e) => { e.stopPropagation(); onHover(e.index ?? null, e) }} onPointerOut={() => onHover(null)}>
    <pointsMaterial size={0.045} vertexColors sizeAttenuation />
  </points>
}

/** 3D scatter of objects in principal-component space, coloured by K-means cluster. */
export default function PcaScatter3D() {
  const [data, setData] = useState<Pca | null>(null)
  const [show, setShow] = useState<string[]>([])
  const [rotate, setRotate] = useState(true)
  const [tip, setTip] = useState<{ x: number; y: number; lines: string[] } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { fetch("/data/pca_kmeans_3d.json").then((r) => r.json()).then((d: Pca) => { setData(d); setShow(d.clusters.map((c) => String(c.cluster))) }).catch(() => null) }, [])
  const pts = useMemo(() => data?.points.filter((p) => show.includes(String(p.c))) ?? [], [data, show])
  const scale = useMemo(() => 2 / (Math.max(...(data?.points.flatMap((p) => [Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)]) ?? [1])) || 1), [data])
  if (!data) return <div className="flex h-96 items-center justify-center text-sm text-muted-foreground">Loading…</div>
  const ev = data.explained_variance
  const onHover = (i: number | null, e?: ThreeEvent<PointerEvent>) => {
    const p = i == null ? null : pts[i]
    if (!p || !e || !box.current) { setTip(null); return }
    const b = box.current.getBoundingClientRect(), c = data.clusters.find((x) => x.cluster === p.c)!
    setTip({ x: e.nativeEvent.clientX - b.left, y: e.nativeEvent.clientY - b.top,
      lines: [`Cluster ${p.c + 1}: ${clusterName(c)}`, TYPE[p.t] ?? p.t, `PC1 ${p.x.toFixed(2)} · PC2 ${p.y.toFixed(2)} · PC3 ${p.z.toFixed(2)}`] })
  }
  return (
    <div className="grid gap-3">
      <ToggleGroup type="multiple" size="sm" variant="outline" value={show} onValueChange={(v) => v.length && setShow(v)} className="flex-wrap">
        {data.clusters.map((c) => <ToggleGroupItem key={c.cluster} value={String(c.cluster)} className="gap-1.5">
          <span className="inline-block size-2.5 rounded-full" style={{ background: SERIES[c.cluster % SERIES.length] }} />
          {clusterName(c)} <span className="text-muted-foreground tabular-nums">{c.n.toLocaleString()}</span>
        </ToggleGroupItem>)}
      </ToggleGroup>
      <div ref={box} className="relative h-[320px] w-full sm:h-[420px] overflow-hidden rounded-lg border" style={{ background: SCENE_BG }}
        onPointerDown={() => setRotate(false)}>
        <Canvas flat camera={{ position: [3.2, 2.4, 3.2], fov: 45 }} raycaster={{ params: { Points: { threshold: 0.03 } } as never }}>
          {([[2.3, 0, 0], [0, 0, 2.3], [0, 2.3, 0]] as [number, number, number][]).map((to, i) =>
            <Line key={i} points={[[0, 0, 0], to]} color="#8a929c" lineWidth={1} />)}
          <Points pts={pts} scale={scale} onHover={onHover} />
          <OrbitControls enablePan={false} autoRotate={rotate} autoRotateSpeed={0.6} />
        </Canvas>
        <SceneTooltip tip={tip} />
      </div>
      <p className="text-xs text-muted-foreground">
        Axes: PC1 ({(ev[0] * 100).toFixed(0)}% of variance), PC2 ({(ev[1] * 100).toFixed(0)}%), PC3 ({(ev[2] * 100).toFixed(0)}%). 5,000 sampled objects. Hover a dot; click and drag to rotate.
      </p>
    </div>
  )
}
