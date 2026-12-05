"use client"
import { useMemo, useState } from "react"
import { CartesianGrid, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from "recharts"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { hierarchy, cluster as d3cluster, type HierarchyPointNode } from "d3-hierarchy"
import { SERIES, GRAY } from "@/lib/colors"

type Country = { iso3: string; country: string; internet_pct: number | null; year: number | null; payloads_ever: number; payloads_in_orbit: number; landing_points: number; region: string }

/** Satellites ever launched (log x) vs % online. Pick a region to emphasise it; Pakistan always marked. */
export function SatInternetScatter({ data }: { data: Country[] }) {
  const [region, setRegion] = useState("all")
  const regions = useMemo(() => [...new Set(data.map((d) => d.region).filter(Boolean))].sort(), [data])
  const pts = data.filter((d) => d.internet_pct != null).map((d) => ({ ...d, x: d.payloads_ever + 1, y: d.internet_pct as number }))
  const inR = (d: Country) => region === "all" || d.region === region
  const pak = pts.filter((d) => d.iso3 === "PAK")
  const focus = pts.filter((d) => d.iso3 !== "PAK" && inR(d)), rest = pts.filter((d) => d.iso3 !== "PAK" && !inR(d))
  const cfg = { focus: { label: "Countries", color: SERIES[0] }, pak: { label: "Pakistan", color: SERIES[1] } } satisfies ChartConfig
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <Select value={region} onValueChange={setRegion}>
          <SelectTrigger size="sm" className="w-64"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All regions</SelectItem>
            {regions.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: SERIES[0] }} />{region === "all" ? "Country" : region}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: SERIES[1] }} />Pakistan</span>
      </div>
      <ChartContainer config={cfg} className="aspect-auto h-80 w-full">
        <ScatterChart margin={{ left: 4, right: 16, top: 8, bottom: 16 }}>
          <CartesianGrid />
          <XAxis type="number" dataKey="x" scale="log" domain={[1, "auto"]} tickLine={false} axisLine={false}
            ticks={[1, 2, 11, 101, 1001, 10001]} tickFormatter={(v) => `${v - 1}`}
            label={{ value: "Satellites ever launched (log scale)", position: "insideBottom", offset: -8, className: "fill-muted-foreground text-xs" }} />
          <YAxis type="number" dataKey="y" domain={[0, 100]} unit="%" tickLine={false} axisLine={false} width={44} />
          <ZAxis range={[48, 48]} />
          <ChartTooltip cursor={false} content={({ active, payload }) => {
            const p = active && payload?.[0]?.payload as (Country & { y: number }) | undefined
            if (!p) return null
            return <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
              <div className="font-medium">{p.country}</div>
              <div>{p.y.toFixed(1)}% online ({p.year})</div>
              <div className="text-muted-foreground">{p.payloads_ever.toLocaleString()} satellites ever · {p.landing_points} cable landings</div></div>
          }} />
          <Scatter data={rest} fill={GRAY} fillOpacity={0.35} />
          <Scatter data={focus} fill={SERIES[0]} fillOpacity={0.8} />
          <Scatter data={pak} fill={SERIES[1]} stroke="#ffffff" strokeWidth={2} />
        </ScatterChart>
      </ChartContainer>
    </div>
  )
}

const PRETTY: Record<string, string> = { APOGEE: "Apogee", PERIGEE: "Perigee", PERIOD: "Period", INCLINATION: "Inclination",
  eccentricity: "Eccentricity", mean_alt_km: "Mean altitude", launch_year: "Launch year" }
/** Pearson correlation matrix: diverging red–gray–blue; hover a cell to read the pair. */
export function CorrelationHeatmap({ features, r }: { features: string[]; r: number[][] }) {
  const [hv, setHv] = useState<[number, number] | null>(null)
  const color = (v: number) => {
    const a = Math.min(1, Math.abs(v)), [r1, g1, b1] = v >= 0 ? [37, 125, 224] : [236, 70, 71], [r0, g0, b0] = [239, 239, 239]
    return `rgb(${Math.round(r0 + (r1 - r0) * a)},${Math.round(g0 + (g1 - g0) * a)},${Math.round(b0 + (b1 - b0) * a)})`
  }
  const name = (f: string) => PRETTY[f] ?? f
  const desc = hv ? (() => { const v = r[hv[0]][hv[1]], a = Math.abs(v)
    const s = a >= 0.8 ? "very strong" : a >= 0.5 ? "strong" : a >= 0.3 ? "moderate" : a >= 0.1 ? "weak" : "no"
    return `${name(features[hv[0]])} × ${name(features[hv[1]])}: r = ${v.toFixed(2)}, ${s} ${a >= 0.1 ? (v > 0 ? "positive" : "negative") + " " : ""}relationship` })() : "Hover a cell to read the pair."
  return (
    <div className="grid gap-2">
      <div className="overflow-x-auto">
        <table className="text-xs tabular-nums border-separate" style={{ borderSpacing: 2 }} onMouseLeave={() => setHv(null)}>
          <thead><tr><th />{features.map((f, j) => <th key={f} className={`px-1 pb-1 align-bottom font-normal ${hv?.[1] === j ? "text-foreground" : "text-muted-foreground"}`}>{name(f)}</th>)}</tr></thead>
          <tbody>{features.map((f, i) => (
            <tr key={f}><th className={`pr-2 text-right font-normal whitespace-nowrap ${hv?.[0] === i ? "text-foreground" : "text-muted-foreground"}`}>{name(f)}</th>
              {r[i].map((v, j) => {
                const dim = hv && hv[0] !== i && hv[1] !== j
                return <td key={j} onMouseEnter={() => setHv([i, j])}
                  className="h-10 w-14 cursor-default rounded text-center transition-opacity"
                  style={{ background: color(v), color: Math.abs(v) > 0.55 ? "#fff" : "#191919", opacity: dim ? 0.35 : 1 }}>{v.toFixed(2)}</td>
              })}
            </tr>))}</tbody>
        </table>
      </div>
      <div className="text-xs text-muted-foreground min-h-4">{desc}</div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>−1</span><span className="h-2 w-40 rounded" style={{ background: "linear-gradient(90deg,#ec4647,#efefef,#257de0)" }} /><span>+1</span>
      </div>
    </div>
  )
}

type TreeNode = { name?: string; height: number; children?: TreeNode[] }
/** Dendrogram (agglomerative clustering). Hover a country to see its numbers and highlight its cluster. */
export function Dendrogram({ tree, cut, k, countries }: { tree: TreeNode; cut: number; k: number; countries?: Country[] }) {
  const [hover, setHover] = useState<string | null>(null)
  const byName = useMemo(() => new Map((countries ?? []).map((c) => [c.country, c])), [countries])
  const { links, leaves, maxH, W, clusterOf } = useMemo(() => {
    const root = hierarchy(tree)
    const W = Math.max(640, root.leaves().length * 14)
    d3cluster<TreeNode>().size([W, 1]).separation(() => 1)(root)
    const pts = root.descendants() as HierarchyPointNode<TreeNode>[]
    const clusterOf = new Map<HierarchyPointNode<TreeNode>, number>()
    let ci = 0
    pts.forEach((nd) => { if (nd.data.height <= cut && (!nd.parent || nd.parent.data.height > cut)) { nd.descendants().forEach((d) => clusterOf.set(d as HierarchyPointNode<TreeNode>, ci)); ci++ } })
    return { links: root.links() as { source: HierarchyPointNode<TreeNode>; target: HierarchyPointNode<TreeNode> }[],
      leaves: pts.filter((p) => !p.children), maxH: root.data.height || 1, W, clusterOf }
  }, [tree, cut])
  const H = 280, top = 12, bottom = 110
  const y = (h: number) => top + (1 - h / maxH) * (H - top - bottom)
  const hoverCluster = hover ? clusterOf.get(leaves.find((l) => l.data.name === hover)!) : undefined
  const col = (nd: HierarchyPointNode<TreeNode>) => {
    const c = clusterOf.get(nd)
    if (c === undefined) return GRAY
    return hoverCluster !== undefined && c !== hoverCluster ? "#d5d9de" : SERIES[c % SERIES.length]
  }
  const hc = hover ? byName.get(hover) : undefined
  return (
    <div className="grid gap-2">
      <div className="min-h-5 text-xs text-muted-foreground">
        {hover ? <span><span className="font-medium text-foreground">{hover}</span>{hc ? ` · ${hc.payloads_ever.toLocaleString()} satellites ever · ${hc.internet_pct?.toFixed(0) ?? "?"}% online · ${hc.landing_points} cable landings` : ""} · cluster {(hoverCluster ?? 0) + 1}</span>
          : `Hover a country. The dashed line cuts the tree at its largest gap, giving ${k} clusters.`}
      </div>
      <div className="overflow-x-auto">
        <svg width={W + 40} height={H} className="text-xs">
          <g transform="translate(30,0)">
            {links.map((l, i) => (
              <path key={i} fill="none" stroke={col(l.target)} strokeWidth={1.5}
                d={`M${l.target.x},${y(l.target.data.height)}V${y(l.source.data.height)}H${l.source.x}`} />
            ))}
            <line x1={0} x2={W} y1={y(cut)} y2={y(cut)} stroke="#ec4647" strokeDasharray="4 4" />
            {leaves.map((lf) => (
              <g key={lf.data.name} transform={`translate(${lf.x},${H - bottom + 6})`} className="cursor-default"
                onMouseEnter={() => setHover(lf.data.name ?? null)} onMouseLeave={() => setHover(null)}>
                <rect x={-6} y={-6} width={12} height={100} fill="transparent" />
                <text transform="rotate(60)" fontSize={10} className={hover === lf.data.name ? "fill-foreground font-medium" : "fill-muted-foreground"}>{lf.data.name}</text>
              </g>
            ))}
          </g>
        </svg>
      </div>
    </div>
  )
}
