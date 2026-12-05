"use client"
import { useEffect, useMemo, useState } from "react"
import DeckGL from "@deck.gl/react"
import { MapView } from "@deck.gl/core"
import { GeoJsonLayer, PathLayer, ScatterplotLayer } from "@deck.gl/layers"
import type { Feature, Geometry, MultiLineString } from "geojson"
import { worldCountries } from "./world"
import { SEQ_BLUE, hexToRgb } from "@/lib/colors"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

type Country = { iso3: string; country: string; internet_pct: number | null; year: number | null; payloads_ever: number; landing_points: number }
type Cable = Feature<MultiLineString, { name: string }>
type Landing = { name: string; lat: number; lon: number }

const INITIAL = { longitude: 40, latitude: 20, zoom: 0.9, minZoom: 0.5, maxZoom: 6 }
const ramp = SEQ_BLUE.map(hexToRgb)
const colorFor = (v: number | null | undefined): [number, number, number, number] =>
  v == null ? [48, 48, 48, 255] : [...ramp[Math.min(ramp.length - 1, Math.floor((v / 100) * ramp.length))], 255] as [number, number, number, number]

/** Choropleth of internet users (%) with submarine cables and landing points overlaid. */
export default function ConnectivityMap({ countries }: { countries: Country[] }) {
  const [cables, setCables] = useState<Cable[]>([])
  const [landing, setLanding] = useState<Landing[]>([])
  const [layersOn, setLayersOn] = useState<string[]>(["cables", "landing"])
  useEffect(() => {
    fetch("/data/cables.geojson").then((r) => r.json()).then((g) => setCables(g.features)).catch(() => null)
    fetch("/data/landing_points.json").then((r) => r.json()).then(setLanding).catch(() => null)
  }, [])
  const byIso = useMemo(() => new Map(countries.map((c) => [c.iso3, c])), [countries])
  const world = useMemo(() => worldCountries(), [])
  const paths = useMemo(() => cables.flatMap((c) => c.geometry.coordinates.map((path) => ({ path, name: c.properties.name }))), [cables])
  const layers = [
    new GeoJsonLayer<{ name: string; iso3?: string }>({
      id: "countries", data: world as never, pickable: true, stroked: true, filled: true,
      getFillColor: (f: Feature<Geometry, { iso3?: string }>) => colorFor(byIso.get(f.properties.iso3 ?? "")?.internet_pct),
      getLineColor: [16, 16, 18, 255], lineWidthMinPixels: 0.5,
      updateTriggers: { getFillColor: [byIso] },
    }),
    layersOn.includes("cables") && new PathLayer({ id: "cables", data: paths, getPath: (d: { path: number[][] }) => d.path as [number, number][],
      getColor: [231, 102, 36, 200], widthMinPixels: 1, pickable: true, wrapLongitude: true }),
    layersOn.includes("landing") && new ScatterplotLayer<Landing>({ id: "landing", data: landing, getPosition: (d) => [d.lon, d.lat],
      getRadius: 2, radiusUnits: "pixels", getFillColor: [239, 239, 239, 220], pickable: true }),
  ].filter(Boolean)
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-4">
        <ToggleGroup type="multiple" size="sm" variant="outline" value={layersOn} onValueChange={setLayersOn}>
          <ToggleGroupItem value="cables"><span className="inline-block h-0.5 w-4" style={{ background: "#e76624" }} />Submarine cables</ToggleGroupItem>
          <ToggleGroupItem value="landing"><span className="inline-block size-2 rounded-full bg-foreground" />Landing points</ToggleGroupItem>
        </ToggleGroup>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Internet users: 0%</span>
          <span className="h-2 w-40 rounded" style={{ background: `linear-gradient(90deg, ${SEQ_BLUE.join(",")})` }} />
          <span>100%</span>
          <span className="ml-2 inline-block size-2.5 rounded-sm bg-[#303030]" /> no data
        </div>
      </div>
      <div className="relative h-[460px] w-full overflow-hidden rounded-md bg-[#0b0d12]">
        <DeckGL views={new MapView({ repeat: false })} initialViewState={INITIAL} controller layers={layers}
          getTooltip={({ object, layer }) => {
            if (!object) return null
            if (layer?.id === "countries") {
              const c = byIso.get((object as Feature<Geometry, { iso3?: string; name: string }>).properties.iso3 ?? "")
              const name = (object as Feature<Geometry, { name: string }>).properties.name
              return { text: c ? `${c.country}\n${c.internet_pct != null ? c.internet_pct.toFixed(1) + "% online (" + c.year + ")" : "no data"}\n${c.payloads_ever.toLocaleString()} satellites ever · ${c.landing_points} cable landings` : name }
            }
            if (layer?.id === "cables") return { text: (object as { name: string }).name }
            return { text: (object as Landing).name }
          }} />
      </div>
    </div>
  )
}
