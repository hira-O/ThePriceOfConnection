import { loadData } from "@/lib/data"
import { PageHeader, ChartCard, MissingData, StatTile, KpiRow, fmt } from "@/components/blocks"
import { DebrisCloud } from "@/components/lazy"
import { ViewTabs } from "@/components/view-tabs"
import { PopulationArea } from "@/components/charts/time-charts"
import { RankedBars, ShellPanel } from "@/components/charts/bar-charts"
import { OWNER_NAME } from "@/lib/owners"
import { SERIES } from "@/lib/colors"

type Kpis = { objects_in_orbit: number; debris_in_orbit: number; payloads_in_orbit: number }
type Shell = { shell_low_km: number; count: number; density: number }
type Event = { launch_designator: string; debris_pieces: number; parent_name: string | null; parent_owner: string | null; debris_in_orbit: number }
type Owner = { OWNER: string; payloads_in_orbit: number; payloads_ever: number }

export default async function Crowded() {
  const [k, pop, shells, events, owners] = await Promise.all([loadData<Kpis>("kpis.json"), loadData<never[]>("population_by_year.json"),
    loadData<Shell[]>("altitude_shells.json"), loadData<Event[]>("top_debris_events.json"), loadData<Owner[]>("owners_payloads.json")])
  const peak = shells?.reduce((a, b) => (b.density > a.density ? b : a))
  const top = events?.[0]
  const ev = events?.map((e) => ({ ...e, label: e.parent_name ?? e.launch_designator,
    detail: `Launch ${e.launch_designator} · ${OWNER_NAME[String(e.parent_owner)] ?? e.parent_owner} · ${e.debris_in_orbit.toLocaleString()} pieces still in orbit` }))
  const ow = owners?.slice(0, 10).map((o) => ({ ...o, name: OWNER_NAME[o.OWNER] ?? o.OWNER, detail: `${o.payloads_ever.toLocaleString()} launched in total` }))
  return (
    <>
      <PageHeader eyebrow="Research question B · Malaika Noor" title="How crowded is Earth's orbit?"
        lead="Debris from collisions and weapons tests shares the same altitudes as the satellites that connect us." />
      <KpiRow>
        <StatTile label="Objects in orbit" value={k ? fmt(k.objects_in_orbit) : "—"} note="satellites, rocket bodies and debris" />
        <StatTile label="Tracked debris pieces" value={k ? fmt(k.debris_in_orbit) : "—"} note={k ? `${Math.round((100 * k.debris_in_orbit) / k.objects_in_orbit)}% of everything in orbit` : undefined} accent={SERIES[2]} />
        <StatTile label="Most crowded altitude" value={peak ? `${peak.shell_low_km}–${peak.shell_low_km + 50} km` : "—"} note={peak ? `${fmt(peak.count)} objects in one 50 km shell` : undefined} accent={SERIES[0]} />
        <StatTile label="Largest debris event" value={top ? fmt(top.debris_pieces) : "—"} note={top ? `pieces from ${top.parent_name}${/FENGYUN 1C/.test(top.parent_name ?? "") ? " (2007 anti-satellite test)" : ""}` : undefined} accent={SERIES[1]} />
      </KpiRow>
      <div className="grid gap-6">
        <ChartCard title="Orbit is filling up" source="CelesTrak SATCAT; stratified sample of in-orbit objects (notebook 01)">
          <ViewTabs tabs={[
            { value: "growth", label: "Growth since 1957", insight: "Debris outnumbered working satellites for decades; satellites overtook it in 2024. Toggle types or drag the slider to zoom.",
              content: pop ? <PopulationArea data={pop} /> : <MissingData notebook="notebook 01" /> },
            { value: "cloud", label: "The debris cloud (3D)", insight: "Every dot is a real tracked object's orbit. Hover a dot, toggle types, drag to rotate.", content: <DebrisCloud /> },
          ]} />
        </ChartCard>
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard title="Which altitudes are most crowded" finding="One shell at 450–500 km, almost all Starlink, is several times denser than any other. Older debris sits higher, around 750–850 km."
            source="In-orbit objects in 50 km shells">
            {shells ? <ShellPanel data={shells as never} /> : <MissingData notebook="notebook 01" />}
          </ChartCard>
          <ChartCard title="Who created the debris, who owns the satellites" source="SATCAT debris by launch of origin; payload owners">
            <ViewTabs tabs={[
              { value: "events", label: "Top debris events", insight: "Weapons tests and collisions made the largest clouds.",
                content: ev ? <RankedBars data={ev} label="label" value="debris_pieces" valueLabel="Debris pieces" color={SERIES[2]} detail="detail" height={300} /> : <MissingData notebook="notebook 01" /> },
              { value: "owners", label: "Satellite owners", insight: "The United States owns most payloads in orbit, largely through Starlink.",
                content: ow ? <RankedBars data={ow} label="name" value="payloads_in_orbit" valueLabel="Payloads in orbit" detail="detail" height={300} /> : <MissingData notebook="notebook 01" /> },
            ]} />
          </ChartCard>
        </div>
      </div>
    </>
  )
}
