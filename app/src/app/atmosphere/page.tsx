import { loadData } from "@/lib/data"
import { PageHeader, ChartCard, MissingData, StatTile, fmt } from "@/components/blocks"
import { LaunchSitesMap } from "@/components/lazy"
import { ReentriesColumns, Al2o3Chart, LaunchOutcomeColumns } from "@/components/charts/time-charts"

type Al = { year: number; payload_reentries: number; starlink_reentries: number; al2o3_low_t: number; al2o3_mid_t: number; al2o3_high_t: number }
type Climate = { source: string; "capacity_reduction_2100_%": { low: number; high: number }; altitude_band_km: number[] }

export default async function Atmosphere() {
  const [re, al, sites, outcomes, climate] = await Promise.all([loadData<never[]>("reentries_by_year.json"), loadData<Al[]>("reentries_al2o3.json"),
    loadData<never[]>("launch_sites.json"), loadData<never[]>("launches_by_year_outcome.json"), loadData<Climate>("climate_capacity.json")])
  const kpis = await loadData<{ as_of: string }>("kpis.json")
  const thisYear = Number(kpis?.as_of.slice(0, 4) ?? 9999)
  const last = al?.filter((r) => r.year < thisYear).at(-1)
  return (
    <>
      <PageHeader eyebrow="Research question C · Malaika Salam" title="What do satellites cost the atmosphere?"
        lead="Low satellites are designed to burn up at the end of their lives. As constellations retire thousands of satellites, the aluminium they leave in the upper atmosphere adds up, while a warming climate makes orbit less able to clean itself." />
      <div className="grid gap-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <StatTile label={`Payloads re-entered in ${last?.year ?? "—"}`} value={last ? fmt(last.payload_reentries) : "—"} note={last ? `${fmt(last.starlink_reentries)} of them Starlink` : undefined} />
          <StatTile label={`Aluminium oxide released in ${last?.year ?? "—"} (estimate)`} value={last ? `~${last.al2o3_mid_t.toFixed(0)} t` : "—"} note={last ? `range ${last.al2o3_low_t.toFixed(0)}–${last.al2o3_high_t.toFixed(0)} t; 30 kg per 250 kg satellite (AGU)` : undefined} />
          <StatTile label="Safe orbital capacity lost by 2100" value={climate ? `${climate["capacity_reduction_2100_%"].low}–${climate["capacity_reduction_2100_%"].high}%` : "50–66%"} note="200–1,000 km, high-emission scenarios (MIT, 2025)" />
        </div>
        <ChartCard title="Objects re-entering the atmosphere each year" finding="Re-entries have climbed steeply as the first generations of Starlink satellites are retired."
          source="CelesTrak SATCAT decay dates (notebook 01)">
          {re ? <ReentriesColumns data={re} /> : <MissingData notebook="notebook 01" />}
        </ChartCard>
        <ChartCard title="Aluminium oxide released by burning satellites (estimate)" finding="An order-of-magnitude estimate: the line is the mid estimate, whiskers show the low and high mass assumptions."
          source="Re-entered payloads from SATCAT × assumed mass × 0.12 kg Al₂O₃ per kg (AGU; Ferreira et al. 2024)">
          {al ? <Al2o3Chart data={al} /> : <MissingData notebook="notebook 03" />}
        </ChartCard>
        <ChartCard title="Where rockets launch from" finding="A handful of sites in the US, Russia/Kazakhstan, China and French Guiana account for most launches." source="Kaggle, All Space Missions from 1957 (to Aug 2020), sites geocoded in notebook 03">
          {sites ? <LaunchSitesMap sites={sites} /> : <MissingData notebook="notebook 03" />}
        </ChartCard>
        <ChartCard title="Launches per year by outcome" finding="Failures were common in the early space age and are now rare." source="Kaggle, All Space Missions from 1957">
          {outcomes ? <LaunchOutcomeColumns data={outcomes} /> : <MissingData notebook="notebook 03" />}
        </ChartCard>
      </div>
    </>
  )
}
