"use client"
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { SERIES, TYPE_COLOR, TYPE_ORDER } from "@/lib/colors"
import { useState } from "react"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Legend } from "@/components/legend"

/** Ranked horizontal bars, one hue, largest first. */
export function RankedBars({ data, label, value, valueLabel, color = SERIES[0], height = 320, detail }:
  { data: Record<string, unknown>[]; label: string; value: string; valueLabel: string; color?: string; height?: number; detail?: string }) {
  const cfg = { [value]: { label: valueLabel, color } } satisfies ChartConfig
  return (
    <ChartContainer config={cfg} className="aspect-auto w-full" style={{ height }}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 48 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey={label} tickLine={false} axisLine={false} width={150} interval={0} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={(v, _n, item) => (
          <div className="grid gap-0.5"><span className="font-mono">{Number(v).toLocaleString()} {valueLabel.toLowerCase()}</span>
            {detail && <span className="text-muted-foreground">{String(item.payload[detail] ?? "")}</span>}</div>)} />} />
        <Bar dataKey={value} fill={color} radius={[0, 4, 4, 0]} barSize={16}>
          <LabelList dataKey={value} position="right" className="fill-foreground" fontSize={11}
            formatter={(v: unknown) => Number(v).toLocaleString()} />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}

type Shell = { shell_low_km: number; count: number; density: number } & Record<string, number>
/** Altitude histogram: objects per 50 km shell, stacked by type. */
export function ShellHistogram({ data, measure }: { data: Shell[]; measure: "count" | "density" }) {
  const cfg = Object.fromEntries(TYPE_ORDER.map((t) => [t, { label: t, color: TYPE_COLOR[t] }])) satisfies ChartConfig
  const d = data.map((r) => {
    const scale = measure === "density" && r.count ? r.density / r.count : 1
    return { shell: `${r.shell_low_km}`, ...Object.fromEntries(TYPE_ORDER.map((t) => [t, +((r[t] ?? 0) * scale).toFixed(2)])) }
  })
  return (
    <ChartContainer config={cfg} className="aspect-auto h-72 w-full">
      <BarChart data={d} margin={{ left: 4, right: 12, top: 8 }} barCategoryGap={1}>
        <CartesianGrid vertical={false} strokeOpacity={0.15} />
        <XAxis dataKey="shell" tickLine={false} axisLine={false} interval={3} tickFormatter={(v) => `${v} km`} />
        <YAxis tickLine={false} axisLine={false} width={40} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(l) => `${l}–${Number(l) + 50} km`}
          formatter={(v, n) => <span className="flex w-full justify-between gap-4"><span>{String(n)}</span><span className="font-mono">{Number(v).toLocaleString()}</span></span>} />} />
        {TYPE_ORDER.map((t, i) => (
          <Bar key={t} dataKey={t} stackId="a" fill={TYPE_COLOR[t]} radius={i === TYPE_ORDER.length - 1 ? [3, 3, 0, 0] : 0} />
        ))}
      </BarChart>
    </ChartContainer>
  )
}

export function ShellPanel({ data }: { data: Shell[] }) {
  const [m, setM] = useState<"density" | "count">("density")
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ToggleGroup type="single" size="sm" variant="outline" value={m} onValueChange={(v) => v && setM(v as typeof m)}>
          <ToggleGroupItem value="density">Objects per billion km³</ToggleGroupItem>
          <ToggleGroupItem value="count">Number of objects</ToggleGroupItem>
        </ToggleGroup>
        <Legend items={TYPE_ORDER.map((t) => ({ label: t, color: TYPE_COLOR[t] }))} />
      </div>
      <ShellHistogram data={data} measure={m} />
    </div>
  )
}
