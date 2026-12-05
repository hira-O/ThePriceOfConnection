import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { loadData } from "@/lib/data"
import { PageHeader, StatTile, ChartCard, MissingData, KpiRow, fmt } from "@/components/blocks"
import { PopulationArea } from "@/components/charts/time-charts"
import { SERIES } from "@/lib/colors"

type Kpis = { as_of: string; objects_catalogued: number; objects_in_orbit: number; payloads_in_orbit: number; debris_in_orbit: number;
  rocket_bodies_in_orbit: number; starlink_in_orbit: number; reentries_last_year: number; "starlink_share_of_payloads_%": number }
type Al = { year: number; al2o3_mid_t: number; al2o3_low_t: number; al2o3_high_t: number }
type Stats = { pearson_r_log_sats_vs_internet: number }

export default async function Overview() {
  const [k, pop, al, stats] = await Promise.all([loadData<Kpis>("kpis.json"), loadData<never[]>("population_by_year.json"),
    loadData<Al[]>("reentries_al2o3.json"), loadData<Stats>("internet_vs_satellites_stats.json")])
  const year = Number(k?.as_of.slice(0, 4) ?? 9999)
  const lastAl = al?.filter((r) => r.year < year).at(-1)
  const findings = [
    { href: "/connected", t: "Connectivity", n: k ? `${k["starlink_share_of_payloads_%"]}%` : "—", d: "of working satellites are Starlink. One company now runs most of what is overhead." },
    { href: "/crowded", t: "Orbital crowding", n: k ? fmt(k.debris_in_orbit) : "—", d: "pieces of tracked debris share orbit with the satellites we depend on." },
    { href: "/atmosphere", t: "Atmosphere", n: lastAl ? `~${lastAl.al2o3_mid_t.toFixed(0)} t` : "—", d: `of aluminium oxide from satellites burning up in ${lastAl?.year ?? ""} (estimate).` },
  ]
  return (
    <>
      <PageHeader eyebrow={`Executive summary · data as of ${k?.as_of ?? "—"}`} title="Satellites connect us. That connection has a price."
        lead="Every object humans have put in orbit since 1957: what satellites do for people on the ground, how crowded orbit has become, and what burning satellites cost the upper atmosphere." />
      {k ? (
        <KpiRow>
          <StatTile label="Objects in orbit today" value={fmt(k.objects_in_orbit)} note={`of ${fmt(k.objects_catalogued)} ever catalogued`} />
          <StatTile label="Working satellites" value={fmt(k.payloads_in_orbit)} note={`${fmt(k.starlink_in_orbit)} are Starlink`} accent={SERIES[0]} />
          <StatTile label="Debris pieces in orbit" value={fmt(k.debris_in_orbit)} note={`plus ${fmt(k.rocket_bodies_in_orbit)} spent rocket bodies`} accent={SERIES[2]} />
          <StatTile label={`Objects that re-entered in ${year - 1}`} value={fmt(k.reentries_last_year)} note="burned up in the atmosphere" accent={SERIES[1]} />
        </KpiRow>
      ) : <MissingData notebook="notebook 01" />}
      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Objects in orbit, 1957 to today"
          finding="Working satellites overtook debris in 2024 as mega-constellations launched. Drag the slider to zoom into any period."
          source="CelesTrak SATCAT (notebook 01)">
          {pop ? <PopulationArea data={pop} height={300} /> : <MissingData notebook="notebook 01" />}
        </ChartCard>
        <div className="grid content-start gap-3">
          <div className="text-sm font-medium">Key findings</div>
          {findings.map((c) => (
            <Link key={c.href} href={c.href} className="group rounded-xl border bg-card p-4 shadow-sm transition hover:border-primary/40 hover:shadow-md">
              <div className="flex items-center justify-between text-xs font-medium text-primary">{c.t}<ArrowRight className="size-3.5 opacity-0 transition group-hover:opacity-100" /></div>
              <div className="mt-1 text-2xl font-semibold tabular-nums">{c.n}</div>
              <div className="text-xs text-muted-foreground">{c.d}</div>
            </Link>
          ))}
          {stats && <div className="rounded-xl border border-dashed p-4 text-xs text-muted-foreground">
            Countries that launch more satellites tend to have more people online (r = {stats.pearson_r_log_sats_vs_internet}), but wealth drives both.
          </div>}
        </div>
      </div>
    </>
  )
}
