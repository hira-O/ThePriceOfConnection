import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export function PageHeader({ eyebrow, title, lead }: { eyebrow: string; title: string; lead: string }) {
  return (
    <div className="mb-6 max-w-3xl">
      <div className="text-xs font-medium uppercase tracking-wider text-primary">{eyebrow}</div>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{lead}</p>
    </div>
  )
}

export function ChartCard({ title, finding, source, children, className }:
  { title: string; finding?: string; source?: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={cn("gap-4 min-w-0 shadow-sm", className)}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {finding && <CardDescription>{finding}</CardDescription>}
      </CardHeader>
      <CardContent className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
        {children}
        {source && <div className="border-t pt-2 text-[11px] text-muted-foreground">Source: {source}</div>}
      </CardContent>
    </Card>
  )
}

export function KpiRow({ children }: { children: React.ReactNode }) {
  return <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
}

export function StatTile({ label, value, note, accent = "#257de0" }: { label: string; value: string; note?: string; accent?: string }) {
  return (
    <Card className="relative gap-1 overflow-hidden py-4 shadow-sm">
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: accent }} />
      <CardContent className="px-5">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="mt-1 text-3xl font-semibold tabular-nums tracking-tight">{value}</div>
        {note && <div className="mt-1 text-xs text-muted-foreground">{note}</div>}
      </CardContent>
    </Card>
  )
}

export function MissingData({ notebook }: { notebook: string }) {
  return (
    <div className="flex h-48 items-center justify-center rounded-md border border-dashed text-center text-sm text-muted-foreground">
      Data not generated yet: run {notebook} in Colab and add its zip to <code className="mx-1">app/public/data</code>.
    </div>
  )
}

export { Legend } from "@/components/legend"

export const fmt = (n: number, d = 0) => n.toLocaleString("en-US", { maximumFractionDigits: d })
