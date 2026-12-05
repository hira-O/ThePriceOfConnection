import { loadData } from "@/lib/data"
import { PageHeader, ChartCard, MissingData, StatTile } from "@/components/blocks"
import { SatelliteGlobe, ConnectivityMap } from "@/components/lazy"
import { SatInternetScatter } from "@/components/charts/analysis-charts"
import { RankedBars } from "@/components/charts/bar-charts"
import { OverheadArea } from "@/components/charts/time-charts"

type Country = { iso3: string; country: string; region: string; internet_pct: number | null; year: number | null; payloads_ever: number; payloads_in_orbit: number; landing_points: number }
type Stats = { pearson_r_log_sats_vs_internet: number; p_value: number; spearman_rho: number; pearson_r_log_landing_points_vs_internet: number; n_countries: number }
type Const = { constellation: string; operator: string; purpose: string; satellites: number; median_alt_km: number }
type Hourly = { hour_pkt: string; overhead: number; Starlink: number; OneWeb: number; Other: number }

export default async function Connected() {
  const [countries, stats, consts, pk] = await Promise.all([loadData<Country[]>("countries_connectivity.json"),
    loadData<Stats>("internet_vs_satellites_stats.json"), loadData<Const[]>("constellations.json"), loadData<Hourly[]>("pakistan_overhead_hourly.json")])
  const pak = countries?.find((c) => c.iso3 === "PAK")
  const avgOver = pk ? pk.reduce((s, r) => s + r.overhead, 0) / pk.length : null
  return (
    <>
      <PageHeader eyebrow="Research question A · Hira Naseer" title="How are we connected through satellites?"
        lead="Satellites reach places cables cannot, but most of the world's internet traffic still runs through undersea fibre. This chapter shows what is overhead right now, who owns it, and whether owning satellites goes with being online." />
      <div className="grid gap-6">
        <ChartCard title="Every active satellite, right now (3D)" finding="Starlink's shells wrap the planet; navigation and GEO satellites sit much further out. Zoom out to see them."
          source="CelesTrak GP elements, propagated live with SGP4 (satellite.js)">
          <SatelliteGlobe />
        </ChartCard>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatTile label="Satellites over Pakistan at any moment (avg.)" value={avgOver != null ? avgOver.toFixed(0) : "—"} note="sub-satellite point inside Pakistan's bounding box" />
          <StatTile label="Pakistan: people online" value={pak?.internet_pct != null ? `${pak.internet_pct.toFixed(0)}%` : "—"} note={pak?.year ? `World Bank, ${pak.year}` : undefined} />
          <StatTile label="Pakistan: satellites ever launched" value={pak ? `${pak.payloads_ever}` : "—"} note={pak ? `${pak.landing_points} submarine cable landing points` : undefined} />
        </div>
        <ChartCard title="Internet users by country, with the submarine cables that carry most traffic" finding="About 99% of international internet traffic travels through undersea cables (UN News). Satellites matter most where cables and towers do not reach."
          source="World Bank IT.NET.USER.ZS (latest year per country); TeleGeography submarine cable map">
          {countries ? <ConnectivityMap countries={countries} /> : <MissingData notebook="notebook 02" />}
        </ChartCard>
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard title="Do countries with more satellites have more people online?"
            finding={stats ? `Weak to moderate link: Pearson r = ${stats.pearson_r_log_sats_vs_internet} on log satellites (Spearman ρ = ${stats.spearman_rho}, ${stats.n_countries} countries). Wealth drives both, so this is correlation, not causation.` : undefined}
            source="World Bank; CelesTrak SATCAT owners mapped to ISO-3">
            {countries ? <SatInternetScatter data={countries} /> : <MissingData notebook="notebook 02" />}
          </ChartCard>
          <ChartCard title="Who owns the constellations in orbit" finding="One company operates most active satellites." source="CelesTrak GP elements, grouped by name">
            {consts ? <RankedBars data={consts.filter((c) => c.constellation !== "Other").slice(0, 10).map((r) => ({ ...r, detail: `${r.operator} · ${r.purpose} · ~${Number(r.median_alt_km).toLocaleString()} km` }))}
              label="constellation" value="satellites" valueLabel="Satellites" detail="detail" /> : <MissingData notebook="notebook 02" />}
          </ChartCard>
        </div>
        <ChartCard title="Satellites over Pakistan through the day" finding="Average number of satellites whose ground point is inside Pakistan, by hour (Pakistan time)."
          source="SGP4 propagation of all active satellites at 10-minute steps for 24 hours (notebook 02)">
          {pk ? <OverheadArea data={pk} /> : <MissingData notebook="notebook 02" />}
        </ChartCard>
      </div>
    </>
  )
}
