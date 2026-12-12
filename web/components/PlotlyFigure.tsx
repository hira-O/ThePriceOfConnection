"use client";
import { useEffect, useRef, useState } from "react";
import { getJSON } from "@/lib/api";
import { useFilters } from "@/lib/filters";
import { applyFilters, loadPlotly, PLOT_CONFIG } from "@/lib/plotly";

type Props = { id: string; layers?: Record<string, boolean>; rotate?: boolean };

/** Draws one figure exactly as Python built it, with the page slicers applied. */
export default function PlotlyFigure({ id, layers, rotate }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const f = useFilters();
  const [err, setErr] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const drawn = useRef(false);

  useEffect(() => {
    let alive = true;
    Promise.all([loadPlotly(), getJSON<any>(`figures/${id}`)])
      .then(([Plotly, fig]) => {
        if (!alive || !el.current) return;
        const { data, layout } = applyFilters(fig, f, layers);
        // soft transition when a slicer changes an existing 2D chart (Animation lecture: data update transitions)
        const flat = !fig.frames?.length && !layout.scene && !layout.geo;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (flat && drawn.current && !reduce) layout.transition = { duration: 450, easing: "cubic-in-out" };
        return Plotly.react(el.current, { data, layout, frames: fig.frames, config: PLOT_CONFIG }).then(() => { drawn.current = true; if (alive) setReady(true); });
      })
      .catch((e) => alive && setErr(String(e.message || e)));
    return () => { alive = false; };
  }, [id, f.y0, f.y1, f.types, f.groups, layers]); // eslint-disable-line react-hooks/exhaustive-deps

  // slow camera orbit for 3D charts that Python marks with layout.meta.rotate
  useEffect(() => {
    if (!rotate || !ready) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let a = 0.6;
    const t = setInterval(async () => {
      if (!el.current || document.hidden) return;
      const Plotly = await loadPlotly();
      a += 0.025;
      Plotly.relayout(el.current, { "scene.camera.eye": { x: 1.65 * Math.cos(a), y: 1.65 * Math.sin(a), z: 0.55 } });
    }, 120);
    return () => clearInterval(t);
  }, [rotate, ready]);

  useEffect(() => () => { const node = el.current; if (node) loadPlotly().then((P) => P.purge(node)); }, []);

  return (
    <>
      <div ref={el} className="plot" role="img" aria-label={id} />
      {!ready && !err && <div className="plot-wait">Loading chart</div>}
      {err && <div className="plot-wait err">Could not load this chart: {err}</div>}
    </>
  );
}
