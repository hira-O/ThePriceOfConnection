"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import * as THREE from "three"
import { Earth, EARTH_R_KM, makePointsMaterial, SceneTooltip } from "./earth"
import { TYPE_COLOR, SCENE_BG } from "@/lib/colors"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

type Row = { t: "P" | "R" | "D" | "U"; a: number; p: number; i: number }
const TYPES = [
  { k: "P", label: "Payload" }, { k: "R", label: "Rocket body" }, { k: "D", label: "Debris" }, { k: "U", label: "Unknown" },
] as const
const label = (k: string) => TYPES.find((x) => x.k === k)!.label

function rng(seed: number) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) }

/** Position on its orbit from apogee/perigee/inclination with seeded random node, argument of perigee and anomaly. */
function place(r: Row, rand: () => number): [number, number, number] {
  const ra = EARTH_R_KM + r.a, rp = EARTH_R_KM + r.p
  const a = (ra + rp) / 2, e = (ra - rp) / (ra + rp)
  const nu = rand() * 2 * Math.PI, raan = rand() * 2 * Math.PI, w = rand() * 2 * Math.PI, inc = (r.i * Math.PI) / 180
  const rad = (a * (1 - e * e)) / (1 + e * Math.cos(nu)), u = w + nu
  const x = rad * (Math.cos(raan) * Math.cos(u) - Math.sin(raan) * Math.sin(u) * Math.cos(inc))
  const y = rad * (Math.sin(raan) * Math.cos(u) + Math.cos(raan) * Math.sin(u) * Math.cos(inc))
  const z = rad * Math.sin(u) * Math.sin(inc)
  return [x / EARTH_R_KM, z / EARTH_R_KM, -y / EARTH_R_KM]
}

function Cloud({ rows, onHover }: { rows: Row[]; onHover: (i: number | null, e?: ThreeEvent<PointerEvent>) => void }) {
  const ref = useRef<THREE.Points>(null)
  const geo = useMemo(() => {
    const rand = rng(7)
    const pos = new Float32Array(rows.length * 3), col = new Float32Array(rows.length * 3)
    rows.forEach((r, i) => {
      pos.set(place(r, rand), i * 3)
      const c = new THREE.Color(TYPE_COLOR[label(r.t)]); col.set([c.r, c.g, c.b], i * 3)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3))
    return g
  }, [rows])
  const mat = useMemo(() => makePointsMaterial(0.02), [])
  const [hovering, setHovering] = useState(false)
  useFrame((_, dt) => { if (ref.current && !hovering) ref.current.rotation.y += dt * 0.03 })
  return <points ref={ref} geometry={geo} material={mat}
    onPointerMove={(e) => { e.stopPropagation(); setHovering(true); onHover(e.index ?? null, e) }}
    onPointerOut={() => { setHovering(false); onHover(null) }} />
}

/** 3D debris cloud from a stratified sample of in-orbit objects. Hover a dot for its orbit. */
export default function DebrisCloud() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [show, setShow] = useState<string[]>(["P", "R", "D", "U"])
  const [zoom, setZoom] = useState("leo")
  const [tip, setTip] = useState<{ x: number; y: number; lines: string[] } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { fetch("/data/debris_cloud_sample.json").then((r) => r.json()).then(setRows).catch(() => setRows([])) }, [])
  const visible = useMemo(() => rows?.filter((r) => show.includes(r.t)) ?? [], [rows, show])
  const counts = useMemo(() => Object.fromEntries(TYPES.map((t) => [t.k, rows?.filter((r) => r.t === t.k).length ?? 0])), [rows])
  const onHover = (i: number | null, e?: ThreeEvent<PointerEvent>) => {
    const r = i == null ? null : visible[i]
    if (!r || !e || !box.current) { setTip(null); return }
    const b = box.current.getBoundingClientRect()
    setTip({ x: e.nativeEvent.clientX - b.left, y: e.nativeEvent.clientY - b.top,
      lines: [label(r.t), `Apogee ${Math.round(r.a).toLocaleString()} km · perigee ${Math.round(r.p).toLocaleString()} km`, `Inclination ${r.i.toFixed(1)}°`] })
  }
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup type="multiple" size="sm" variant="outline" value={show} onValueChange={(v) => v.length && setShow(v)}>
          {TYPES.map((t) => <ToggleGroupItem key={t.k} value={t.k} className="gap-1.5">
            <span className="inline-block size-2.5 rounded-full" style={{ background: TYPE_COLOR[t.label] }} />{t.label}
            <span className="text-muted-foreground tabular-nums">{counts[t.k].toLocaleString()}</span>
          </ToggleGroupItem>)}
        </ToggleGroup>
        <ToggleGroup type="single" size="sm" variant="outline" value={zoom} onValueChange={(v) => v && setZoom(v)} className="ml-auto">
          <ToggleGroupItem value="leo">Low Earth orbit</ToggleGroupItem>
          <ToggleGroupItem value="geo">Out to GEO</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div ref={box} className="relative h-[340px] w-full sm:h-[480px] overflow-hidden rounded-lg border" style={{ background: SCENE_BG }}>
        {!rows ? <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading sample…</div> : (
          <Canvas flat key={zoom} camera={{ position: zoom === "leo" ? [0, 1.5, 3.4] : [0, 6, 14], fov: 45 }} raycaster={{ params: { Points: { threshold: zoom === "leo" ? 0.015 : 0.06 } } as never }}>
            <ambientLight intensity={1.6} /><directionalLight position={[5, 3, 5]} intensity={1.2} />
            <Earth />
            <Cloud rows={visible} onHover={onHover} />
            <OrbitControls enablePan={false} minDistance={1.4} maxDistance={30} />
          </Canvas>)}
        <SceneTooltip tip={tip} />
      </div>
      <p className="text-xs text-muted-foreground">A 10,000-object sample that keeps each type&apos;s real share. Orbits are real; each object&apos;s position along its orbit is illustrative. Hover a dot, toggle types, drag to rotate.</p>
    </div>
  )
}
