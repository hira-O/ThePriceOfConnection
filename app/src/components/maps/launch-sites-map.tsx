"use client"
import { useMemo, useState } from "react"
import DeckGL from "@deck.gl/react"
import { MapView } from "@deck.gl/core"
import { ColumnLayer, GeoJsonLayer, ScatterplotLayer } from "@deck.gl/layers"
import { worldCountries, TIP_STYLE } from "./world"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

type Site = { site_key: string; country: string; lat: number; lon: number; launches: number; failures: number; "failure_rate_%": number; first_year: number; last_year: number }

/** Launch sites: bubbles sized by launches (2D) or extruded columns (3D). */
export default function LaunchSitesMap({ sites }: { sites: Site[] }) {
  const [mode, setMode] = useState("2d")
  const world = useMemo(() => worldCountries(), [])
  const max = Math.max(...sites.map((s) => s.launches), 1)
  const view = mode === "3d" ? { longitude: 60, latitude: 20, zoom: 1.4, pitch: 50, bearing: -10 } : { longitude: 40, latitude: 20, zoom: 0.9, pitch: 0, bearing: 0 }
  const layers = [
    new GeoJsonLayer({ id: "base", data: world as never, filled: true, stroked: true, getFillColor: [226, 230, 235, 255], getLineColor: [255, 255, 255, 255], lineWidthMinPixels: 0.5 }),
    mode === "2d"
      ? new ScatterplotLayer<Site>({ id: "sites", data: sites, getPosition: (d) => [d.lon, d.lat], radiusUnits: "pixels",
          getRadius: (d) => 3 + 28 * Math.sqrt(d.launches / max), getFillColor: [37, 125, 224, 150], getLineColor: [255, 255, 255, 255],
          stroked: true, lineWidthMinPixels: 1, pickable: true })
      : new ColumnLayer<Site>({ id: "cols", data: sites, getPosition: (d) => [d.lon, d.lat], diskResolution: 12, radius: 90000,
          extruded: true, elevationScale: 2500, getElevation: (d) => d.launches, getFillColor: [37, 125, 224, 220], pickable: true }),
  ]
  return (
    <div className="grid gap-3">
      <ToggleGroup type="single" size="sm" variant="outline" value={mode} onValueChange={(v) => v && setMode(v)}>
        <ToggleGroupItem value="2d">Bubble map</ToggleGroupItem>
        <ToggleGroupItem value="3d">3D columns</ToggleGroupItem>
      </ToggleGroup>
      <div className="relative h-[300px] w-full sm:h-[440px] overflow-hidden rounded-md border bg-[#f3f6fa]">
        <DeckGL key={mode} views={new MapView({ repeat: false })} initialViewState={{ ...view, minZoom: 0.5, maxZoom: 8 }} controller layers={layers}
          getTooltip={({ object }) => object ? { style: TIP_STYLE, text: `${(object as Site).site_key} (${(object as Site).country})\n${(object as Site).launches.toLocaleString()} launches, ${(object as Site).failures} failures (${(object as Site)["failure_rate_%"]}%)\n${(object as Site).first_year}–${(object as Site).last_year}` } : null} />
      </div>
      <div className="text-xs text-muted-foreground">Bubble area and column height are proportional to the number of launches (Kaggle, 1957 to August 2020). Drag to pan; in 3D, right-drag to tilt.</div>
    </div>
  )
}
