import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

type Chi = { test: string; chi2: number; dof: number; p_value: number; cramers_v: number; n: number; reject_h0: boolean }
export function ChiTable({ rows }: { rows: Chi[] }) {
  return (
    <Table>
      <TableHeader><TableRow>
        <TableHead>Test (H0: independent)</TableHead><TableHead className="text-right">χ²</TableHead><TableHead className="text-right">dof</TableHead>
        <TableHead className="text-right">p-value</TableHead><TableHead className="text-right">Cramér&apos;s V</TableHead><TableHead className="text-right">n</TableHead><TableHead>Result</TableHead>
      </TableRow></TableHeader>
      <TableBody>{rows.map((r) => (
        <TableRow key={r.test}>
          <TableCell className="whitespace-normal">{r.test}</TableCell>
          <TableCell className="text-right tabular-nums">{r.chi2.toLocaleString()}</TableCell>
          <TableCell className="text-right tabular-nums">{r.dof}</TableCell>
          <TableCell className="text-right tabular-nums">{r.p_value < 0.001 ? "< 0.001" : r.p_value.toFixed(3)}</TableCell>
          <TableCell className="text-right tabular-nums">{r.cramers_v.toFixed(3)}</TableCell>
          <TableCell className="text-right tabular-nums">{r.n.toLocaleString()}</TableCell>
          <TableCell>{r.reject_h0 ? "Related (reject H0)" : "No evidence of a relationship"}</TableCell>
        </TableRow>))}</TableBody>
    </Table>
  )
}
