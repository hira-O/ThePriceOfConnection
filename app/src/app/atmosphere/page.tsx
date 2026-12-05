import { loadData } from "@/lib/data"
import { PageHeader, ChartCard, MissingData, StatTile, KpiRow, fmt } from "@/components/blocks"
import { LaunchSitesMap } from "@/components/lazy"
import { ViewTabs } from "@/components/view-tabs"
import { ReentriesColumns, Al2o3Chart, LaunchOutcomeColumns } from "@/components/charts/time-charts"
import { SERIES } from "@/lib/colors"

type Al = { year: number; payload_reentries: number; starlink_reentries: number; al2o3_low_t: number; al2o3_mid_t: number; al2o3_high_t: number }
type Climate = { "capacity_reduction_2100_%": { low: number; high: number } }
type Site = { launches: number; failures: number }

export default async function Atmosphere() {
  const [k, re, al, sites, outcomes, climate] = await Promise.all([loadData<{ as_of: string }>("kpis.json"), loadData<never[]>("reentries_by_year.json"),
    loadData<Al[]>("reentries_al2o3.json"), loadData<Site[]>("launch_sites.json"), loadData<never[]>("launches_by_year_outcome.json"), loadData<Climate>("climate_capacity.json")])
  const year = Number(k?.as_of.slice(0, 4) ?? 9999)
  const last = al?.filter((r) => r.year < year).at(-1)
  const c = climate?.["capacity_reduction_2100_%"]
  return (
    <>
      <PageHeader eyebrow="Research question C · Malaika Salam" title="What do satellites cost the atmosphere?"
        lead="Low satellites burn up at the end of their lives. As constellations retire thousands of them, the aluminium they leave in the upper atmosphere adds up." />
      <KpiRow>
        <StatTile label={`Satellites burned up in ${last?.year ?? "—"}`} value={last ? fmt(last.payload_reentries) : "—"} note={last ? `${fmt(last.starlink_reentries)} of them Starlink` : undefined} accent={SERIES[0]} />
        <StatTile label={`Aluminium oxide released in ${last?.year ?? "—"}`} value={last ? `~${last.al2o3_mid_t.toFixed(0)} t` : "—"} note={last ? `estimate, range ${last.al2o3_low_t.toFixed(0)}–${last.al2o3_high_t.toFixed(0)} t` : undefined} accent={SERIES[1]} />
        <StatTile label="Safe orbit capacity lost by 2100" value={c ? `${c.low}–${c.high}%` : "—"} note="200–1,000 km, high emissions (MIT)" accent={SERIES[2]} />
        <StatTile label="Launches 1957 to 2020" value={sites ? fmt(sites.reduce((s, x) => s + x.launches, 0)) : "—"} note="at mapped launch sites (Kaggle)" />
      </KpiRow>
      <div className="grid gap-6">
        <ChartCard title="Re-entries and their chemical footprint" source="SATCAT decay dates; 0.12 kg Al₂O₃ per kg of satellite (AGU; Ferreira et al. 2024) × assumed mass ranges">
          <ViewTabs tabs={[
            { value: "re", label: "Re-entries per year", insight: "Re-entries have climbed steeply as early Starlink satellites are retired. Toggle types or drag the slider.",
              content: re ? <ReentriesColumns data={re} /> : <MissingData notebook="notebook 01" /> },
            { value: "al", label: "Aluminium oxide", insight: "An order-of-magnitude estimate: the line is the mid estimate, whiskers show low and high mass assumptions.",
              content: al ? <Al2o3Chart data={al} /> : <MissingData notebook="notebook 03" /> },
          ]} />
        </ChartCard>
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard title="Where rockets launch from" finding="A few sites in Russia, Kazakhstan, the US, China and French Guiana host most launches. Switch to 3D columns and tilt the map." source="Kaggle, All Space Missions from 1957 (to Aug 2020)">
            {sites ? <LaunchSitesMap sites={sites as never} /> : <MissingData notebook="notebook 03" />}
          </ChartCard>
          <ChartCard title="Launch success over time" finding="Failures were common in the early space age and are now rare." source="Kaggle, All Space Missions from 1957">
            {outcomes ? <LaunchOutcomeColumns data={outcomes} /> : <MissingData notebook="notebook 03" />}
          </ChartCard>
        </div>
      </div>
    </>
  )
}
