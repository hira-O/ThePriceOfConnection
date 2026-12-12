"use client";
import { useState } from "react";
import type { Page, Visual } from "@/lib/types";
import KpiStrip from "./KpiStrip";
import LiveGlobe from "./LiveGlobe";
import PakistanLive from "./PakistanLive";
import PakistanTable from "./PakistanTable";
import PlotlyFigure from "./PlotlyFigure";
import VisualCard from "./VisualCard";

function MapCard({ v }: { v: Visual }) {
  const [layers, setLayers] = useState({ cables: true, landing: true });
  const t = (k: keyof typeof layers) => setLayers({ ...layers, [k]: !layers[k] });
  return (
    <VisualCard v={v} tools={<>
      <button className="tb" aria-pressed={layers.cables} onClick={() => t("cables")}>Cables</button>
      <button className="tb" aria-pressed={layers.landing} onClick={() => t("landing")}>Landing points</button>
    </>}>
      <PlotlyFigure id={v.id} layers={layers} />
    </VisualCard>
  );
}

function RotateCard({ v }: { v: Visual }) {
  const [on, setOn] = useState(true);
  return (
    <VisualCard v={v} tools={<button className="tb" aria-pressed={on} onClick={() => setOn(!on)}>{on ? "Stop rotating" : "Rotate"}</button>}>
      <PlotlyFigure id={v.id} rotate={on} />
    </VisualCard>
  );
}

function Visualize({ v }: { v: Visual }) {
  if (v.id === "space_globe") return <VisualCard v={v}><LiveGlobe /></VisualCard>;
  if (v.id === "pk_live") return <VisualCard v={v}><PakistanLive /></VisualCard>;
  if (v.id === "pk_table") return <VisualCard v={v}><PakistanTable /></VisualCard>;
  if (v.id === "con_map") return <MapCard v={v} />;
  if (v.id === "fut_debris3d" || v.id === "red_pca") return <RotateCard v={v} />;
  return <VisualCard v={v}><PlotlyFigure id={v.id} /></VisualCard>;
}

export default function StoryPage({ page }: { page: Page }) {
  return (
    <div className={`page page-${page.id}`}>
      <div className="headline">
        <span className="qnum">{page.label ?? `Question ${page.n} of 5`}</span>
        <div>
          <p className="question">{page.question}</p>
          <h2>{page.headline}</h2>
        </div>
      </div>
      <KpiStrip kpis={page.kpis} />
      <div className="grid grid-story">
        {page.visuals.map((v) => <Visualize key={v.id} v={v} />)}
        {page.actions && (
          <section className="card area-e actions" aria-labelledby="t-actions">
            <header className="card-h"><div><h3 id="t-actions">What safer launching needs</h3><p>Measures named in the ESA and MIT reports</p></div></header>
            <ol className="card-b list">
              {page.actions.map((a) => <li key={a.title}><b>{a.title}</b><span>{a.text}</span></li>)}
            </ol>
            <footer className="card-f">Source: ESA Space Environment Report 2026, Parker and Linares (2025)</footer>
          </section>
        )}
      </div>
      {page.takeaway && <div className="takeaway"><b>So what</b><span>{page.takeaway}</span></div>}
    </div>
  );
}
