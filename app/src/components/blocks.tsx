import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export function PageHeader({ eyebrow, title, lead }: { eyebrow: string; title: string; lead: string }) {
  return (
    <div className="mb-6 max-w-3xl">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{eyebrow}</div>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{lead}</p>
    </div>
  )
}

export function ChartCard({ title, finding, source, children, className }:
  { title: string; finding?: string; source?: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={cn("gap-3 min-w-0", className)}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {finding && <CardDescription>{finding}</CardDescription>}
      </CardHeader>
      <CardContent>
        {children}
        {source && <div className="mt-3 text-xs text-muted-foreground">Source: {source}</div>}
      </CardContent>
    </Card>
  )
}

export function StatTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Card className="gap-1 py-4">
      <CardContent className="px-4">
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
