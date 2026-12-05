"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import * as THREE from "three"
import { json2satrec, propagate, gstime, eciToEcf, type SatRec, type OMMJsonObject } from "satellite.js"
import { Earth, ecfToVec, makePointsMaterial } from "./earth"
import { SERIES, GRAY } from "@/lib/colors"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Legend } from "@/components/legend"

type Rec = OMMJsonObject & { constellation: string; over_pakistan: boolean }
const GROUPS = [
  { key: "Starlink", color: SERIES[0] },
  { key: "OneWeb", color: SERIES[1] },
  { key: "Other", color: GRAY },
]

const groupIndex = (c: string) => (c === "Starlink" ? 0 : c === "OneWeb" ? 1 : 2)

function Sats({ recs, speed, filter, onCount }: { recs: { s: SatRec; g: number; pk: boolean }[]; speed: number; filter: string; onCount: (n: number) => void }) {
  const geo = useMemo(() => new THREE.BufferGeometry(), [])
  const mat = useMemo(() => makePointsMaterial(0.022), [])
  const t = useRef(0), last = useRef(0)
  useEffect(() => { t.current = Date.now() }, [])
  const colors = useMemo(() => {
    const c = new Float32Array(recs.length * 3)
    recs.forEach((r, i) => {
      const col = new THREE.Color(filter === "pakistan" && !r.pk ? "#333333" : GROUPS[r.g].color)
      c.set([col.r, col.g, col.b], i * 3)
    })
    return c
  }, [recs, filter])
  useEffect(() => { geo.setAttribute("color", new THREE.BufferAttribute(colors, 3)) }, [geo, colors])
  useFrame((_, dt) => {
    if (!t.current) return
    t.current += dt * 1000 * speed
    last.current += dt
    if (last.current < 0.12 && geo.getAttribute("position")) return
    last.current = 0
    const date = new Date(t.current), gmst = gstime(date)
    const pos = new Float32Array(recs.length * 3)
    let n = 0
    for (let i = 0; i < recs.length; i++) {
      const pv = propagate(recs[i].s, date)
      const p = pv?.position
      if (!p || typeof p === "boolean" || Number.isNaN(p.x)) { pos.set([0, 0, 0], i * 3); continue }
      const e = eciToEcf(p, gmst)
      pos.set(ecfToVec(e.x, e.y, e.z), i * 3); n++
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3))
    geo.computeBoundingSphere()
    onCount(n)
  })
  return <points geometry={geo} material={mat} />
}

/** Live 3D globe: every active satellite propagated in the browser with SGP4 (satellite.js). */
export default function SatelliteGlobe({ src = "/data/satellites_omm.json" }: { src?: string }) {
  const [recs, setRecs] = useState<{ s: SatRec; g: number; pk: boolean }[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [speed, setSpeed] = useState(60)
  const [filter, setFilter] = useState("all")
  const [count, setCount] = useState(0)
  useEffect(() => {
    fetch(src).then((r) => { if (!r.ok) throw new Error("missing"); return r.json() })
      .then((rows: Rec[]) => setRecs(rows.map((r) => ({ s: json2satrec(r), g: groupIndex(r.constellation), pk: r.over_pakistan }))))
      .catch(() => setErr("Data not generated yet: run notebook 02 in Colab."))
  }, [src])
  if (err) return <div className="flex h-96 items-center justify-center text-sm text-muted-foreground">{err}</div>
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-4">
        <ToggleGroup type="single" size="sm" variant="outline" value={filter} onValueChange={(v) => v && setFilter(v)}>
          <ToggleGroupItem value="all">All satellites</ToggleGroupItem>
          <ToggleGroupItem value="pakistan">Passed over Pakistan today</ToggleGroupItem>
        </ToggleGroup>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Speed</span>
          <Slider className="w-32" min={1} max={600} step={1} value={[speed]} onValueChange={(v) => setSpeed(v[0])} />
          <span className="tabular-nums w-12">{speed}×</span>
        </div>
        <Legend items={GROUPS.map((g) => ({ label: g.key === "Other" ? "All other satellites" : g.key, color: g.color }))} />
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">{count.toLocaleString()} satellites drawn</span>
      </div>
      <div className="h-[520px] w-full overflow-hidden rounded-md bg-[#0b0d12]">
        {!recs ? <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading orbital elements…</div> : (
          <Canvas camera={{ position: [0, 1.2, 3.6], fov: 45 }}>
            <ambientLight intensity={0.6} /><directionalLight position={[5, 3, 5]} intensity={1.2} />
            <Earth highlightId="586" />
            <Sats recs={recs} speed={speed} filter={filter} onCount={setCount} />
            <OrbitControls enablePan={false} minDistance={1.5} maxDistance={12} />
          </Canvas>)}
      </div>
      <div className="text-xs text-muted-foreground">Drag to rotate, scroll to zoom. Pakistan is outlined in orange. Positions are computed live from CelesTrak GP elements with SGP4.</div>
    </div>
  )
}
