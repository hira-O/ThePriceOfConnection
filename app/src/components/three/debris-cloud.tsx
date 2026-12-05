"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import * as THREE from "three"
import { Earth, EARTH_R_KM, makePointsMaterial } from "./earth"
import { TYPE_COLOR } from "@/lib/colors"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Legend } from "@/components/legend"

type Row = { t: "P" | "R" | "D" | "U"; a: number; p: number; i: number }
const TYPES = [
  { k: "P", label: "Payload" }, { k: "R", label: "Rocket body" }, { k: "D", label: "Debris" }, { k: "U", label: "Unknown" },
] as const

// Seeded random so the cloud looks the same on every visit.
function rng(seed: number) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) }

/** Position on its orbit from apogee/perigee/inclination with seeded random node, argument of perigee and anomaly. */
function place(r: Row, rand: () => number): [number, number, number] {
  const ra = EARTH_R_KM + r.a, rp = EARTH_R_KM + r.p
  const a = (ra + rp) / 2, e = (ra - rp) / (ra + rp)
  const nu = rand() * 2 * Math.PI, raan = rand() * 2 * Math.PI, w = rand() * 2 * Math.PI, inc = (r.i * Math.PI) / 180
  const rad = (a * (1 - e * e)) / (1 + e * Math.cos(nu))
  const u = w + nu
  const x = rad * (Math.cos(raan) * Math.cos(u) - Math.sin(raan) * Math.sin(u) * Math.cos(inc))
  const y = rad * (Math.sin(raan) * Math.cos(u) + Math.cos(raan) * Math.sin(u) * Math.cos(inc))
  const z = rad * Math.sin(u) * Math.sin(inc)
  return [x / EARTH_R_KM, z / EARTH_R_KM, -y / EARTH_R_KM]
}

function Cloud({ rows, show }: { rows: Row[]; show: Set<string> }) {
  const ref = useRef<THREE.Points>(null)
  const geo = useMemo(() => {
    const rand = rng(7)
    const keep = rows.filter((r) => show.has(r.t))
    const pos = new Float32Array(keep.length * 3), col = new Float32Array(keep.length * 3)
    keep.forEach((r, i) => {
      pos.set(place(r, rand), i * 3)
      const c = new THREE.Color(TYPE_COLOR[TYPES.find((x) => x.k === r.t)!.label])
      col.set([c.r, c.g, c.b], i * 3)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3))
    return g
  }, [rows, show])
  const mat = useMemo(() => makePointsMaterial(0.016), [])
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.03 })
  return <points ref={ref} geometry={geo} material={mat} />
}

/** 3D debris cloud from a stratified sample of in-orbit objects (notebook 01, Lecture 5 sampling). */
export default function DebrisCloud() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [show, setShow] = useState<string[]>(["P", "R", "D", "U"])
  const [zoom, setZoom] = useState("leo")
  useEffect(() => { fetch("/data/debris_cloud_sample.json").then((r) => r.json()).then(setRows).catch(() => setRows([])) }, [])
  const counts = useMemo(() => Object.fromEntries(TYPES.map((t) => [t.k, rows?.filter((r) => r.t === t.k).length ?? 0])), [rows])
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-4">
        <ToggleGroup type="multiple" size="sm" variant="outline" value={show} onValueChange={(v) => v.length && setShow(v)}>
          {TYPES.map((t) => <ToggleGroupItem key={t.k} value={t.k}>
            <span className="inline-block size-2.5 rounded-sm" style={{ background: TYPE_COLOR[t.label] }} />{t.label} ({counts[t.k].toLocaleString()})
          </ToggleGroupItem>)}
        </ToggleGroup>
        <ToggleGroup type="single" size="sm" variant="outline" value={zoom} onValueChange={(v) => v && setZoom(v)}>
          <ToggleGroupItem value="leo">Low Earth orbit</ToggleGroupItem>
          <ToggleGroupItem value="geo">Out to GEO</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="h-[520px] w-full overflow-hidden rounded-md bg-[#0b0d12]">
        {!rows ? <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading sample…</div> : (
          <Canvas key={zoom} camera={{ position: zoom === "leo" ? [0, 1.5, 3.4] : [0, 6, 14], fov: 45 }}>
            <ambientLight intensity={0.6} /><directionalLight position={[5, 3, 5]} intensity={1.2} />
            <Earth />
            <Cloud rows={rows} show={new Set(show)} />
            <OrbitControls enablePan={false} minDistance={1.4} maxDistance={30} />
          </Canvas>)}
      </div>
      <Legend items={TYPES.map((t) => ({ label: t.label, color: TYPE_COLOR[t.label] }))} />
      <div className="text-xs text-muted-foreground">
        A stratified 10,000-object sample that keeps each type&apos;s share of the in-orbit population. Each object sits on an orbit with its real
        apogee, perigee and inclination; its position along that orbit is illustrative.
      </div>
    </div>
  )
}
