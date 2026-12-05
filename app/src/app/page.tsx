import Link from "next/link"
import { loadData } from "@/lib/data"
import { PageHeader, StatTile, ChartCard, MissingData, fmt } from "@/components/blocks"
import { PopulationArea } from "@/components/charts/time-charts"

type Kpis = { as_of: string; objects_catalogued: number; objects_in_orbit: number; payloads_in_orbit: number; debris_in_orbit: number;
  rocket_bodies_in_orbit: number; starlink_in_orbit: number; reentries_last_year: number; "starlink_share_of_payloads_%": number }
type Al = { year: number; al2o3_mid_t: number; al2o3_low_t: number; al2o3_high_t: number }
type Climate = { "capacity_reduction_2100_%": { low: number; high: number } }

export default async function Overview() {
  const [k, pop, al, climate] = await Promise.all([loadData<Kpis>("kpis.json"), loadData<never[]>("population_by_year.json"),
    loadData<Al[]>("reentries_al2o3.json"), loadData<Climate>("climate_capacity.json")])
  const lastAl = al?.filter((r) => r.year < Number(k?.as_of.slice(0, 4) ?? 9999)).at(-1)
  return (
    <>
      <PageHeader eyebrow={`Data as of ${k?.as_of ?? "—"}`} title="Satellites connect us. That connection has a price."
        lead="We follow every catalogued object since Sputnik in 1957: what satellites do for people on the ground, how crowded orbit has become, and what burning satellites cost the upper atmosphere." />
      {k ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <StatTile label="Objects in orbit" value={fmt(k.objects_in_orbit)} note={`of ${fmt(k.objects_catalogued)} ever catalogued`} />
          <StatTile label="Working satellites and payloads" value={fmt(k.payloads_in_orbit)} />
          <StatTile label="Starlink share of payloads" value={`${k["starlink_share_of_payloads_%"]}%`} note={`${fmt(k.starlink_in_orbit)} Starlink satellites`} />
          <StatTile label="Debris pieces in orbit" value={fmt(k.debris_in_orbit)} note={`plus ${fmt(k.rocket_bodies_in_orbit)} rocket bodies`} />
          <StatTile label={`Objects re-entered in ${Number(k.as_of.slice(0, 4)) - 1}`} value={fmt(k.reentries_last_year)} />
          <StatTile label="Safe capacity lost by 2100" value={climate ? `${climate["capacity_reduction_2100_%"].low}–${climate["capacity_reduction_2100_%"].high}%` : "50–66%"} note="200–1,000 km, high emissions (MIT)" />
        </div>
      ) : <MissingData notebook="notebook 01" />}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Objects in orbit, 1957 to today"
          finding="Growth was slow and steady for 60 years, with jumps from debris events such as the 2007 Fengyun-1C test. Since 2019, mega-constellations have added more objects than any period before." source="CelesTrak SATCAT; notebook 01 aggregation">
          {pop ? <PopulationArea data={pop} /> : <MissingData notebook="notebook 01" />}
        </ChartCard>
        <div className="grid gap-3">
          {[
            { href: "/connected", t: "A · How are we connected?", d: "A live 3D globe of every active satellite, internet use by country, and the undersea cables that carry most traffic." },
            { href: "/crowded", t: "B · How crowded is orbit?", d: "Growth since 1957, the most crowded altitudes, the debris cloud and the events that made it." },
            { href: "/atmosphere", t: "C · What does it cost the atmosphere?", d: lastAl ? `Re-entries and the aluminium oxide they release: about ${lastAl.al2o3_mid_t.toFixed(0)} t in ${lastAl.year} (range ${lastAl.al2o3_low_t.toFixed(0)}–${lastAl.al2o3_high_t.toFixed(0)} t).` : "Re-entries, aluminium oxide, launch sites and climate effects on orbital capacity." },
            { href: "/methods", t: "Methods · Data reduction", d: "Correlation, chi-square, K-means, PCA in 3D and hierarchical clustering from Lecture 5." },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="rounded-xl border bg-card p-4 hover:bg-accent">
              <div className="text-sm font-medium">{c.t}</div>
              <div className="mt-1 text-xs text-muted-foreground">{c.d}</div>
            </Link>
          ))}
        </div>
      </div>
    </>
  )
}
