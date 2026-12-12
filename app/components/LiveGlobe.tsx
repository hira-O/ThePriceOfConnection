"use client";
import { useEffect, useRef, useState } from "react";
import { getJSON } from "@/lib/api";
import { useFilters } from "@/lib/filters";
import { loadPlotly, PLOT_CONFIG } from "@/lib/plotly";
import type { Fleet } from "@/lib/types";
import { buildSatrecs, clock, ecef, satellite, tick } from "./orbit";

/** 3D animated globe: the Earth and coastlines come from Python (space_globe); the satellites move here with SGP4. */
export default function LiveGlobe() {
  const el = useRef<HTMLDivElement>(null);
  const f = useFilters();
  const fref = useRef(f); fref.current = f;
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(60);
  const [far, setFar] = useState(false);
  const [pkOnly, setPkOnly] = useState(false);
  const opts = useRef({ far, pkOnly }); opts.current = { far, pkOnly };
  const [status, setStatus] = useState("Loading 3 MB of element sets");
  const [stamp, setStamp] = useState("");

  useEffect(() => { clock.playing = playing; clock.speed = speed; }, [playing, speed]);

  useEffect(() => {
    let alive = true, timer: ReturnType<typeof setInterval> | undefined;
    Promise.all([loadPlotly(), getJSON<any>("figures/space_globe"), getJSON<Fleet>("fleet")]).then(([Plotly, base, F]) => {
      if (!alive || !el.current) return;
      const recs = buildSatrecs(F);
      const meta = base.layout.meta;
      const draw = () => {
        if (!el.current || document.hidden) return;
        const date = tick(), gmst = satellite.gstime(date);
        const { groups } = fref.current, { far, pkOnly } = opts.current;
        const pts: Record<string, { x: number[]; y: number[]; z: number[]; text: string[] }> = {};
        meta.groups.forEach((g: string) => (pts[g] = { x: [], y: [], z: [], text: [] }));
        for (let i = 0; i < recs.length; i++) {
          const r = recs[i], g = meta.groups[F.g[i]];
          if (!r || !groups.has(g) || (pkOnly && !F.pk[i])) continue;
          const p = ecef(r, date, gmst);
          if (!p) continue;
          const o = pts[g]; o.x.push(p.x); o.y.push(p.y); o.z.push(p.z); o.text.push(`${F.name[i]}<br>${F.c[i]} · ${F.reg[i]} · ${F.alt[i].toLocaleString()} km`);
        }
        const sats = meta.groups.map((g: string) => ({
          type: "scatter3d", mode: "markers", name: g, x: pts[g].x, y: pts[g].y, z: pts[g].z, text: pts[g].text,
          marker: { size: g === "Other" ? 1.9 : 1.7, color: meta.groupColors[g], opacity: 0.95 }, hovertemplate: "%{text}<extra></extra>",
        }));
        const r = far ? meta.ranges.geo : meta.ranges.leo;
        const layout = { ...base.layout, scene: { ...base.layout.scene, xaxis: { ...base.layout.scene.xaxis, range: [-r, r] },
          yaxis: { ...base.layout.scene.yaxis, range: [-r, r] }, zaxis: { ...base.layout.scene.zaxis, range: [-r, r] } } };
        Plotly.react(el.current, [...base.data, ...sats], layout, PLOT_CONFIG);
        const n = sats.reduce((s: number, t: any) => s + t.x.length, 0);
        setStamp(`${date.toISOString().slice(0, 19).replace("T", " ")} UTC`);
        setStatus(`${n.toLocaleString()} satellites${pkOnly ? " that cross Pakistan" : ""}`);
      };
      clock.last = performance.now();
      draw();
      timer = setInterval(draw, 600);
    }).catch((e) => setStatus(`Could not load: ${e.message}`));
    return () => { alive = false; if (timer) clearInterval(timer); };
  }, []);

  return (
    <>
      <div className="overlay-tools">
        <button className="tb" aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>
        <select className="tb" value={speed} onChange={(e) => setSpeed(+e.target.value)} aria-label="Time speed">
          <option value={1}>Real time</option><option value={60}>60×</option><option value={600}>600×</option>
        </select>
        <button className="tb" aria-pressed={far} onClick={() => setFar(!far)}>{far ? "Low orbit view" : "Out to GEO"}</button>
        <button className="tb" aria-pressed={pkOnly} onClick={() => setPkOnly(!pkOnly)}>Crosses Pakistan</button>
      </div>
      <div ref={el} className="plot" />
      <div className="overlay-status"><span className="live-dot" />{stamp} · {status}</div>
    </>
  );
}
