import { feature } from "topojson-client"
import type { Topology, GeometryCollection } from "topojson-specification"
import type { FeatureCollection, Geometry, Position } from "geojson"
import world from "world-atlas/countries-110m.json"
import countries from "i18n-iso-countries"

/** Rings that cross the antimeridian (Russia, Fiji) get their western longitudes shifted by +360 so they draw as one shape. */
function fixRing(ring: Position[]): Position[] {
  const lons = ring.map((p) => p[0])
  if (Math.max(...lons) - Math.min(...lons) > 180) return ring.map(([x, y]) => [x < 0 ? x + 360 : x, y])
  return ring
}
function fixGeometry(g: Geometry): Geometry {
  if (g.type === "Polygon") return { ...g, coordinates: g.coordinates.map(fixRing) }
  if (g.type === "MultiPolygon") return { ...g, coordinates: g.coordinates.map((poly) => poly.map(fixRing)) }
  return g
}

/** Natural Earth 110m countries (Antarctica removed) with an iso3 property added (ISO numeric -> alpha-3). */
export function worldCountries(): FeatureCollection<Geometry, { name: string; iso3?: string }> {
  const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
  const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry, { name: string; iso3?: string }>
  fc.features = fc.features.filter((f) => String(f.id) !== "010")
  fc.features.forEach((f) => {
    f.geometry = fixGeometry(f.geometry)
    f.properties.iso3 = countries.numericToAlpha3(String(f.id ?? "")) ?? undefined
  })
  return fc
}

export const TIP_STYLE = { backgroundColor: "#ffffff", color: "#191919", border: "1px solid #e4e7ec", borderRadius: "8px",
  fontSize: "12px", padding: "8px 10px", boxShadow: "0 4px 12px rgba(0,0,0,.08)", whiteSpace: "pre-line" }
