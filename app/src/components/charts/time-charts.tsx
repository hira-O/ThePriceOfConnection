"use client"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ComposedChart, ErrorBar, Line, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { TYPE_COLOR, TYPE_ORDER, SERIES, GRAY } from "@/lib/colors"

const typeConfig = Object.fromEntries(TYPE_ORDER.map((t) => [t, { label: t, color: TYPE_COLOR[t] }])) satisfies ChartConfig
const nf = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : `${v}`)

type ByType = { year: number; Payload: number; "Rocket body": number; Debris: number; Unknown: number; total: number }

/** In-orbit population by object type, stacked (parts of a whole over time). */
export function PopulationArea({ data }: { data: ByType[] }) {
  return (
    <ChartContainer config={typeConfig} className="aspect-auto h-80 w-full">
      <AreaChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
        <CartesianGrid vertical={false} strokeOpacity={0.15} />
        <XAxis dataKey="year" tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis tickLine={false} axisLine={false} tickFormatter={nf} width={40} />
        <ChartTooltip content={<ChartTooltipContent indicator="line" labelFormatter={(_, p) => `Year ${p?.[0]?.payload?.year}`} />} />
        {TYPE_ORDER.map((t) => (
          <Area key={t} dataKey={t} type="monotone" stackId="a" stroke={TYPE_COLOR[t]} fill={TYPE_COLOR[t]} fillOpacity={0.55} strokeWidth={2} />
        ))}
        <ChartLegend content={<ChartLegendContent />} />
      </AreaChart>
    </ChartContainer>
  )
}

/** Re-entries per year by type, stacked columns. */
export function ReentriesColumns({ data, from = 1990 }: { data: ByType[]; from?: number }) {
  const d = data.filter((r) => r.year >= from)
  return (
    <ChartContainer config={typeConfig} className="aspect-auto h-72 w-full">
      <BarChart data={d} margin={{ left: 4, right: 12, top: 8 }}>
        <CartesianGrid vertical={false} strokeOpacity={0.15} />
        <XAxis dataKey="year" tickLine={false} axisLine={false} minTickGap={16} />
        <YAxis tickLine={false} axisLine={false} tickFormatter={nf} width={40} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => `Year ${p?.[0]?.payload?.year}`} />} />
        {TYPE_ORDER.map((t, i) => (
          <Bar key={t} dataKey={t} stackId="a" fill={TYPE_COLOR[t]} stroke="var(--card)" strokeWidth={1}
            radius={i === TYPE_ORDER.length - 1 ? [4, 4, 0, 0] : 0} />
        ))}
        <ChartLegend content={<ChartLegendContent />} />
      </BarChart>
    </ChartContainer>
  )
}

type Al = { year: number; payload_reentries: number; al2o3_low_t: number; al2o3_mid_t: number; al2o3_high_t: number }
/** Aluminium oxide estimate: mid line with low-high whiskers. */
export function Al2o3Chart({ data }: { data: Al[] }) {
  const d = data.map((r) => ({ ...r, err: [r.al2o3_mid_t - r.al2o3_low_t, r.al2o3_high_t - r.al2o3_mid_t] }))
  const cfg = { al2o3_mid_t: { label: "Aluminium oxide (t, mid estimate)", color: SERIES[1] } } satisfies ChartConfig
  return (
    <ChartContainer config={cfg} className="aspect-auto h-72 w-full">
      <ComposedChart data={d} margin={{ left: 4, right: 12, top: 8 }}>
        <CartesianGrid vertical={false} strokeOpacity={0.15} />
        <XAxis dataKey="year" tickLine={false} axisLine={false} minTickGap={16} />
        <YAxis tickLine={false} axisLine={false} width={40} unit=" t" />
        <ChartTooltip content={<ChartTooltipContent formatter={(_, __, item) => {
          const p = item.payload as Al
          return <div className="grid gap-0.5"><span>{p.payload_reentries.toLocaleString()} payloads re-entered</span>
            <span className="font-mono">{p.al2o3_mid_t.toFixed(1)} t (range {p.al2o3_low_t.toFixed(1)}–{p.al2o3_high_t.toFixed(1)} t)</span></div>
        }} labelFormatter={(_, p) => `Year ${p?.[0]?.payload?.year}`} />} />
        <Line dataKey="al2o3_mid_t" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 3 }}>
          <ErrorBar dataKey="err" width={4} stroke={GRAY} strokeWidth={1.5} direction="y" />
        </Line>
      </ComposedChart>
    </ChartContainer>
  )
}

type Hourly = { hour_pkt: string; overhead: number; Starlink: number; OneWeb: number; Other: number }
export function OverheadArea({ data }: { data: Hourly[] }) {
  const cfg = { Starlink: { label: "Starlink", color: SERIES[0] }, OneWeb: { label: "OneWeb", color: SERIES[1] },
    Other: { label: "All other satellites", color: GRAY } } satisfies ChartConfig
  return (
    <ChartContainer config={cfg} className="aspect-auto h-64 w-full">
      <AreaChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
        <CartesianGrid vertical={false} strokeOpacity={0.15} />
        <XAxis dataKey="hour_pkt" tickLine={false} axisLine={false} minTickGap={20} />
        <YAxis tickLine={false} axisLine={false} width={36} />
        <ChartTooltip content={<ChartTooltipContent indicator="line" labelFormatter={(l) => `${l} Pakistan time`} />} />
        {(["Starlink", "OneWeb", "Other"] as const).map((k) => (
          <Area key={k} dataKey={k} stackId="a" type="monotone" stroke={cfg[k].color} fill={cfg[k].color} fillOpacity={0.5} strokeWidth={2} />
        ))}
        <ChartLegend content={<ChartLegendContent />} />
      </AreaChart>
    </ChartContainer>
  )
}

type Outcome = { year: number; Success?: number; Failure?: number; "Partial Failure"?: number; "Prelaunch Failure"?: number }
export function LaunchOutcomeColumns({ data }: { data: Outcome[] }) {
  const d = data.map((r) => ({ year: r.year, Success: r.Success ?? 0,
    Failure: (r.Failure ?? 0) + (r["Partial Failure"] ?? 0) + (r["Prelaunch Failure"] ?? 0) }))
  const cfg = { Success: { label: "Success", color: SERIES[0] }, Failure: { label: "Failure (any kind)", color: SERIES[1] } } satisfies ChartConfig
  return (
    <ChartContainer config={cfg} className="aspect-auto h-64 w-full">
      <BarChart data={d} margin={{ left: 4, right: 12, top: 8 }}>
        <CartesianGrid vertical={false} strokeOpacity={0.15} />
        <XAxis dataKey="year" tickLine={false} axisLine={false} minTickGap={16} />
        <YAxis tickLine={false} axisLine={false} width={32} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => `Year ${p?.[0]?.payload?.year}`} />} />
        <Bar dataKey="Success" stackId="a" fill={SERIES[0]} stroke="var(--card)" />
        <Bar dataKey="Failure" stackId="a" fill={SERIES[1]} stroke="var(--card)" radius={[4, 4, 0, 0]} />
        <ChartLegend content={<ChartLegendContent />} />
      </BarChart>
    </ChartContainer>
  )
}
