"use client";
import { useEffect, useRef, useState } from "react";
import { getJSON } from "@/lib/api";
import { loadPlotly, PLOT_CONFIG } from "@/lib/plotly";
import type { Fleet, PkSat } from "@/lib/types";
import { buildSatrecs, geodetic, tick } from "./orbit";

/** 2D animated map: Pakistan's working satellites and their next 100 minutes of ground track. */
export default function PakistanLive() {
  const el = useRef<HTMLDivElement>(null);
  const [others, setOthers] = useState(false);
  const opt = useRef(others); opt.current = others;
  const [stamp, setStamp] = useState("");

  useEffect(() => {
    let alive = true, timer: ReturnType<typeof setInterval> | undefined;
    Promise.all([loadPlotly(), getJSON<any>("figures/pk_live"), getJSON<Fleet>("fleet"), getJSON<PkSat[]>("pakistan")]).then(([Plotly, base, F, pk]) => {
      if (!alive) return;
      const recs = buildSatrecs(F);
      const idx = pk.map((s) => ({ s, i: F.norad.indexOf(s.norad) })).filter((o) => o.i >= 0);
      const sample: number[] = [];
      for (let i = 0; i < F.name.length && sample.length < 400; i += 41) if (F.g[i] === 0) sample.push(i);
      const { color, context } = base.layout.meta;
      const draw = () => {
        if (!el.current || document.hidden) return;
        const now = tick();
        const tr: any[] = [...base.data];
        if (opt.current) {
          const lon: number[] = [], lat: number[] = [];
          sample.forEach((i) => { const p = recs[i] && geodetic(recs[i]!, now); if (p) { lon.push(p.lon); lat.push(p.lat); } });
          tr.push({ type: "scattergeo", mode: "markers", lon, lat, marker: { size: 3, color: context }, name: "Starlink sample", hoverinfo: "skip" });
        }
        idx.forEach(({ s, i }, k) => {
          const r = recs[i]; if (!r) return;
          const lon: (number | null)[] = [], lat: (number | null)[] = [];
          const steps = s.regime === "GEO" ? 0 : 100;
          for (let m = 0; m <= steps; m++) {
            const p = geodetic(r, new Date(now.getTime() + m * 60000)); if (!p) continue;
            const prev = lon[lon.length - 1];
            if (typeof prev === "number" && Math.abs(p.lon - prev) > 180) { lon.push(null); lat.push(null); }
            lon.push(p.lon); lat.push(p.lat);
          }
          const cur = geodetic(r, now);
          tr.push({ type: "scattergeo", mode: "lines", lon, lat, line: { color, width: 1.3, dash: "dot" }, hoverinfo: "skip", showlegend: false });
          if (cur) tr.push({
            type: "scattergeo", mode: "markers+text", lon: [cur.lon], lat: [cur.lat], text: [s.display],
            textposition: k % 2 ? "bottom center" : "top center", textfont: { size: 11, color: "#191919" },
            marker: { size: 10, color, line: { color: "#ffffff", width: 1.5 } },
            hovertemplate: `<b>${s.display}</b><br>${s.mission}<br>%{lat:.2f}°, %{lon:.2f}° · ${Math.round(cur.h).toLocaleString()} km<extra></extra>`,
          });
        });
        Plotly.react(el.current, tr, base.layout, PLOT_CONFIG);
        setStamp(`${now.toISOString().slice(0, 19).replace("T", " ")} UTC · shared clock with page 1`);
      };
      draw();
      timer = setInterval(draw, 1500);
    });
    return () => { alive = false; if (timer) clearInterval(timer); };
  }, []);

  return (
    <>
      <div className="overlay-tools">
        <button className="tb" aria-pressed={others} onClick={() => setOthers(!others)}>Show Starlink sample</button>
      </div>
      <div ref={el} className="plot" />
      <div className="overlay-status"><span className="live-dot" />{stamp}</div>
    </>
  );
}
