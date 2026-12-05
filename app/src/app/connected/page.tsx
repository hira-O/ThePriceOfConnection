import { loadData } from "@/lib/data"
import { PageHeader, ChartCard, MissingData, StatTile, KpiRow, fmt } from "@/components/blocks"
import { SatelliteGlobe, ConnectivityMap } from "@/components/lazy"
import { ViewTabs } from "@/components/view-tabs"
import { SatInternetScatter } from "@/components/charts/analysis-charts"
import { RankedBars } from "@/components/charts/bar-charts"
import { OverheadArea } from "@/components/charts/time-charts"
import { SERIES } from "@/lib/colors"

type Country = { iso3: string; country: string; region: string; internet_pct: number | null; year: number | null; payloads_ever: number; payloads_in_orbit: number; landing_points: number }
type Stats = { pearson_r_log_sats_vs_internet: number; p_value: number; spearman_rho: number; n_countries: number }
type Const = { constellation: string; operator: string; purpose: string; satellites: number; median_alt_km: number }
type Hourly = { hour_pkt: string; overhead: number; Starlink: number; OneWeb: number; Other: number }

export default async function Connected() {
  const [countries, stats, consts, pk] = await Promise.all([loadData<Country[]>("countries_connectivity.json"),
    loadData<Stats>("internet_vs_satellites_stats.json"), loadData<Const[]>("constellations.json"), loadData<Hourly[]>("pakistan_overhead_hourly.json")])
  const pak = countries?.find((c) => c.iso3 === "PAK")
  const total = consts?.reduce((s, c) => s + c.satellites, 0) ?? 0
  const starlink = consts?.find((c) => c.constellation === "Starlink")?.satellites ?? 0
  const avgOver = pk ? pk.reduce((s, r) => s + r.overhead, 0) / pk.length : null
  const bars = consts?.filter((c) => c.constellation !== "Other").slice(0, 8)
    .map((r) => ({ ...r, detail: `${r.operator} · ${r.purpose} · ~${Number(r.median_alt_km).toLocaleString()} km up` }))
  return (
    <>
      <PageHeader eyebrow="Research question A · Hira Naseer" title="How are we connected through satellites?"
        lead="Satellites reach places cables cannot, but undersea fibre still carries about 99% of international internet traffic." />
      <KpiRow>
        <StatTile label="Active satellites tracked" value={total ? fmt(total) : "—"} note="CelesTrak, current orbital elements" />
        <StatTile label="Operated by Starlink" value={total ? `${Math.round((100 * starlink) / total)}%` : "—"} note={`${fmt(starlink)} satellites`} accent={SERIES[0]} />
        <StatTile label="Satellites above Pakistan at any moment" value={avgOver != null ? avgOver.toFixed(0) : "—"} note="24-hour average" accent={SERIES[1]} />
        <StatTile label="Pakistanis online" value={pak?.internet_pct != null ? `${pak.internet_pct.toFixed(0)}%` : "—"} note={pak ? `World Bank ${pak.year} · ${pak.landing_points} cable landing point` : undefined} accent={SERIES[2]} />
      </KpiRow>
      <div className="grid gap-6">
        <ChartCard title="What is overhead, and how the internet really travels" source="CelesTrak GP elements (SGP4); World Bank IT.NET.USER.ZS; TeleGeography submarine cable map">
          <ViewTabs tabs={[
            { value: "globe", label: "Live satellites (3D)", insight: "Starlink's shells wrap the planet at about 450–550 km. Zoom out to find GPS and geostationary satellites much further away.", content: <SatelliteGlobe /> },
            { value: "map", label: "Internet use and undersea cables", insight: "Darker countries have more people online. Hover a country or cable for details.",
              content: countries ? <ConnectivityMap countries={countries} /> : <MissingData notebook="notebook 02" /> },
            { value: "pk", label: "Over Pakistan, by hour", insight: "Average number of satellites whose ground point is inside Pakistan, hour by hour (Pakistan time).",
              content: pk ? <OverheadArea data={pk} /> : <MissingData notebook="notebook 02" /> },
          ]} />
        </ChartCard>
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard title="More satellites, more people online?"
            finding={stats ? `A moderate link (r = ${stats.pearson_r_log_sats_vs_internet} across ${stats.n_countries} countries). Wealth drives both, so this is correlation, not cause.` : undefined}
            source="World Bank; SATCAT owners mapped to countries">
            {countries ? <SatInternetScatter data={countries} /> : <MissingData notebook="notebook 02" />}
          </ChartCard>
          <ChartCard title="Who runs the constellations" finding="Starlink alone outnumbers every other constellation combined." source="CelesTrak GP elements, grouped by name">
            {bars ? <RankedBars data={bars} label="constellation" value="satellites" valueLabel="Satellites" detail="detail" height={330} /> : <MissingData notebook="notebook 02" />}
          </ChartCard>
        </div>
      </div>
    </>
  )
}
