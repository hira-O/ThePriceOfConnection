import { loadData } from "@/lib/data"
import { PageHeader, ChartCard, MissingData } from "@/components/blocks"
import { DebrisCloud } from "@/components/lazy"
import { PopulationArea } from "@/components/charts/time-charts"
import { RankedBars, ShellPanel } from "@/components/charts/bar-charts"
import { OWNER_NAME } from "@/lib/owners"
import { SERIES } from "@/lib/colors"

type Event = { launch_designator: string; debris_pieces: number; parent_name: string | null; parent_owner: string | null; debris_in_orbit: number }
type Owner = { OWNER: string; payloads_in_orbit: number; payloads_ever: number }

export default async function Crowded() {
  const [pop, shells, events, owners] = await Promise.all([loadData<never[]>("population_by_year.json"), loadData<never[]>("altitude_shells.json"),
    loadData<Event[]>("top_debris_events.json"), loadData<Owner[]>("owners_payloads.json")])
  const ev = events?.map((e) => ({ ...e, label: `${e.parent_name ?? e.launch_designator}`,
    detail: `${e.launch_designator} · owner ${OWNER_NAME[String(e.parent_owner)] ?? e.parent_owner} · ${e.debris_in_orbit.toLocaleString()} still in orbit` }))
  const ow = owners?.slice(0, 10).map((o) => ({ ...o, name: OWNER_NAME[o.OWNER] ?? o.OWNER, detail: `${o.payloads_ever.toLocaleString()} launched in total` }))
  return (
    <>
      <PageHeader eyebrow="Research question B · Malaika Noor" title="How crowded is Earth's orbit?"
        lead="Most of what orbits Earth is not a working satellite. Debris from collisions and weapons tests shares the same altitudes as the constellations that connect us." />
      <div className="grid gap-6">
        <ChartCard title="What is in orbit, 1957 to today" finding="Debris outnumbered working satellites for decades. Payloads overtook debris in 2024, as Starlink launches outpaced everything else."
          source="CelesTrak SATCAT; an object counts for a year if launched by then and not yet re-entered">
          {pop ? <PopulationArea data={pop} /> : <MissingData notebook="notebook 01" />}
        </ChartCard>
        <ChartCard title="The debris cloud (3D)" finding="Toggle object types to see how debris fills the same low orbits as working satellites." source="Stratified sample of in-orbit objects (notebook 01)">
          <DebrisCloud />
        </ChartCard>
        <ChartCard title="Which altitudes are most crowded?" finding="The 450–500 km shell is by far the most crowded, almost entirely Starlink. Older debris concentrates around 750–850 km."
          source="In-orbit objects binned into 50 km shells by mean altitude (histogram reduction, notebook 01)">
          {shells ? <ShellPanel data={shells} /> : <MissingData notebook="notebook 01" />}
        </ChartCard>
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard title="Events that created the most debris" finding="Weapons tests and collisions, not normal operations, made the largest clouds." source="SATCAT debris grouped by launch of origin">
            {ev ? <RankedBars data={ev} label="label" value="debris_pieces" valueLabel="Debris pieces catalogued" color={SERIES[2]}
              detail="detail" /> : <MissingData notebook="notebook 01" />}
          </ChartCard>
          <ChartCard title="Who owns the payloads in orbit" finding="The United States owns most payloads in orbit, largely because of Starlink." source="SATCAT owner codes">
            {ow ? <RankedBars data={ow} label="name" value="payloads_in_orbit" valueLabel="Payloads in orbit" detail="detail" /> : <MissingData notebook="notebook 01" />}
          </ChartCard>
        </div>
      </div>
    </>
  )
}
