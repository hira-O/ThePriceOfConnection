import type { Kpi } from "@/lib/types";

export default function KpiStrip({ kpis }: { kpis: Kpi[] }) {
  return (
    <div className="kpis">
      {kpis.map((k) => (
        <div key={k.label} className={`kpi${k.tone === "pakistan" ? " kpi-pk" : ""}`}>
          <span className="kpi-l">{k.label}</span>
          <b className="kpi-v">{k.value}</b>
          {k.note && <span className="kpi-n">{k.note}</span>}
        </div>
      ))}
    </div>
  );
}
