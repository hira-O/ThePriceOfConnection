"use client"
import { useMemo, useState } from "react"
import { CartesianGrid, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from "recharts"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { hierarchy, cluster as d3cluster, type HierarchyPointNode } from "d3-hierarchy"
import { SERIES, GRAY } from "@/lib/colors"

type Country = { iso3: string; country: string; internet_pct: number | null; year: number | null; payloads_ever: number; payloads_in_orbit: number; landing_points: number; region: string }

/** Satellites ever launched (log x) vs % online. Pakistan emphasised; everyone else in one hue. */
export function SatInternetScatter({ data }: { data: Country[] }) {
  const pts = data.filter((d) => d.internet_pct != null).map((d) => ({ ...d, x: d.payloads_ever + 1, y: d.internet_pct }))
  const pak = pts.filter((d) => d.iso3 === "PAK"), rest = pts.filter((d) => d.iso3 !== "PAK")
  const cfg = { rest: { label: "Countries", color: SERIES[0] }, pak: { label: "Pakistan", color: SERIES[1] } } satisfies ChartConfig
  return (
    <ChartContainer config={cfg} className="aspect-auto h-80 w-full">
      <ScatterChart margin={{ left: 4, right: 16, top: 8, bottom: 16 }}>
        <CartesianGrid strokeOpacity={0.15} />
        <XAxis type="number" dataKey="x" scale="log" domain={[1, "auto"]} tickLine={false} axisLine={false}
          ticks={[1, 2, 11, 101, 1001, 10001]} tickFormatter={(v) => `${v - 1}`}
          label={{ value: "Satellites ever launched (log scale)", position: "insideBottom", offset: -8, className: "fill-muted-foreground text-xs" }} />
        <YAxis type="number" dataKey="y" domain={[0, 100]} unit="%" tickLine={false} axisLine={false} width={44} />
        <ZAxis range={[40, 40]} />
        <ChartTooltip cursor={false} content={({ active, payload }) => {
          const p = active && payload?.[0]?.payload as (Country & { y: number }) | undefined
          if (!p) return null
          return <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow">
            <div className="font-medium">{p.country}</div>
            <div>{p.y.toFixed(1)}% online ({p.year})</div>
            <div>{p.payloads_ever.toLocaleString()} satellites ever, {p.payloads_in_orbit.toLocaleString()} in orbit</div>
            <div>{p.landing_points} cable landing points</div></div>
        }} />
        <Scatter data={rest} fill={SERIES[0]} fillOpacity={0.7} />
        <Scatter data={pak} fill={SERIES[1]} stroke="var(--card)" strokeWidth={2} shape="circle" />
      </ScatterChart>
    </ChartContainer>
  )
}

/** Pearson correlation matrix: diverging blue-gray-red, values printed in cells. */
export function CorrelationHeatmap({ features, r }: { features: string[]; r: number[][] }) {
  const pretty: Record<string, string> = { APOGEE: "Apogee", PERIGEE: "Perigee", PERIOD: "Period", INCLINATION: "Inclination",
    eccentricity: "Eccentricity", mean_alt_km: "Mean altitude", launch_year: "Launch year" }
  const color = (v: number) => {
    const a = Math.min(1, Math.abs(v))
    const [r1, g1, b1] = v >= 0 ? [51, 140, 237] : [235, 98, 99]
    const [r0, g0, b0] = [56, 56, 56]
    return `rgb(${Math.round(r0 + (r1 - r0) * a)},${Math.round(g0 + (g1 - g0) * a)},${Math.round(b0 + (b1 - b0) * a)})`
  }
  return (
    <div className="overflow-x-auto">
      <table className="text-xs tabular-nums border-separate" style={{ borderSpacing: 2 }}>
        <thead><tr><th />{features.map((f) => <th key={f} className="px-1 pb-1 font-normal text-muted-foreground align-bottom">{pretty[f] ?? f}</th>)}</tr></thead>
        <tbody>{features.map((f, i) => (
          <tr key={f}><th className="pr-2 text-right font-normal text-muted-foreground whitespace-nowrap">{pretty[f] ?? f}</th>
            {r[i].map((v, j) => (
              <td key={j} title={`${pretty[f] ?? f} × ${pretty[features[j]] ?? features[j]}: r = ${v.toFixed(3)}`}
                className="h-10 w-14 rounded text-center text-white" style={{ background: color(v) }}>{v.toFixed(2)}</td>))}
          </tr>))}</tbody>
      </table>
      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span>r = −1</span><span className="h-2 w-40 rounded" style={{ background: "linear-gradient(90deg,#eb6263,#383838,#338ced)" }} /><span>+1</span>
      </div>
    </div>
  )
}

type TreeNode = { name?: string; height: number; children?: TreeNode[] }
/** Dendrogram from agglomerative clustering; dashed line marks the cut. */
export function Dendrogram({ tree, cut, k }: { tree: TreeNode; cut: number; k: number }) {
  const [hover, setHover] = useState<string | null>(null)
  const { nodes, links, leaves, maxH } = useMemo(() => {
    const root = hierarchy(tree)
    const n = root.leaves().length
    const W = Math.max(600, n * 14)
    d3cluster<TreeNode>().size([W, 1]).separation(() => 1)(root)
    const pts = root.descendants() as HierarchyPointNode<TreeNode>[]
    return { nodes: pts, links: root.links() as { source: HierarchyPointNode<TreeNode>; target: HierarchyPointNode<TreeNode> }[],
      leaves: pts.filter((p) => !p.children), maxH: root.data.height || 1, W }
  }, [tree])
  const W = Math.max(600, leaves.length * 14), H = 260, top = 10, bottom = 110
  const y = (h: number) => top + (1 - h / maxH) * (H - top - bottom)
  // colour each cluster below the cut; above the cut stays gray
  const clusterOf = new Map<HierarchyPointNode<TreeNode>, number>()
  let ci = 0
  nodes.forEach((nd) => { if (nd.data.height <= cut && (!nd.parent || nd.parent.data.height > cut)) { nd.descendants().forEach((d) => clusterOf.set(d as HierarchyPointNode<TreeNode>, ci)); ci++ } })
  const col = (nd: HierarchyPointNode<TreeNode>) => clusterOf.has(nd) ? SERIES[clusterOf.get(nd)! % SERIES.length] : GRAY
  return (
    <div className="overflow-x-auto">
      <svg width={W + 40} height={H} className="text-xs">
        <g transform="translate(30,0)">
          {links.map((l, i) => (
            <path key={i} fill="none" stroke={col(l.target)} strokeWidth={1.5}
              d={`M${l.target.x},${y(l.target.data.height)}V${y(l.source.data.height)}H${l.source.x}`} />
          ))}
          <line x1={0} x2={W} y1={y(cut)} y2={y(cut)} stroke="#eb6263" strokeDasharray="4 4" />
          <text x={W} y={y(cut) - 4} textAnchor="end" className="fill-muted-foreground">cut at {cut.toFixed(2)} → {k} clusters</text>
          {leaves.map((lf) => (
            <text key={lf.data.name} transform={`translate(${lf.x},${H - bottom + 6}) rotate(60)`} fontSize={10}
              className={hover === lf.data.name ? "fill-foreground" : "fill-muted-foreground"}
              onMouseEnter={() => setHover(lf.data.name ?? null)} onMouseLeave={() => setHover(null)}>{lf.data.name}</text>
          ))}
        </g>
      </svg>
    </div>
  )
}
