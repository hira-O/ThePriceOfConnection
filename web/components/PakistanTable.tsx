"use client";
import { useEffect, useState } from "react";
import { getJSON } from "@/lib/api";
import type { PkSat } from "@/lib/types";

export default function PakistanTable() {
  const [rows, setRows] = useState<PkSat[] | null>(null);
  useEffect(() => { getJSON<PkSat[]>("pakistan").then(setRows); }, []);
  if (!rows) return <div className="plot-wait">Loading</div>;
  return (
    <div className="tbl">
      <table>
        <thead><tr><th>Satellite</th><th>Role</th><th className="n">Altitude</th><th className="n">Incl.</th><th>Over Pakistan</th></tr></thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.norad}>
              <td><b>{s.display}</b><small>{s.year} · {s.built_by}</small></td>
              <td>{s.role}<small>{s.mission}</small></td>
              <td className="n">{s.perigee === s.apogee ? s.perigee.toLocaleString() : `${s.perigee.toLocaleString()}–${s.apogee.toLocaleString()}`} km<small>{s.regime} · {s.period} min</small></td>
              <td className="n">{s.incl.toFixed(1)}°</td>
              <td>{s.track ? "Crosses daily" : "Never overhead"}<small>peak {s.max_el}° above Islamabad</small></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
