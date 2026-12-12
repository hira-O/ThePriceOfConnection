"use client";
import { useState, type ReactNode } from "react";
import type { Visual } from "@/lib/types";

/** A Power BI style visual: finding as title, what is plotted as subtitle, source in the footer.
 *  "Why this chart" opens the What / Why / How rationale (Lecture 7) that Python attached to the visual. */
export default function VisualCard({ v, children, tools }: { v: Visual; children: ReactNode; tools?: ReactNode }) {
  const [why, setWhy] = useState(false);
  const d = v.design;
  return (
    <section className={`card area-${v.area}`} aria-labelledby={`t-${v.id}`}>
      <header className="card-h">
        <div>
          <h3 id={`t-${v.id}`}>{v.title}</h3>
          <p>{v.subtitle}</p>
        </div>
        {(tools || d) && (
          <div className="card-tools">
            {tools}
            {d && <button className="tb why-b" title="Why this chart: What, Why, How (Lecture 7)" aria-pressed={why} aria-controls={`why-${v.id}`} onClick={() => setWhy(!why)}>{why ? "× Close" : "ⓘ Why"}</button>}
          </div>
        )}
      </header>
      <div className="card-b">
        {children}
        {d && why && (
          <dl className="why" id={`why-${v.id}`}>
            <div><dt>Chart family</dt><dd>{d.category}</dd></div>
            <div><dt>What (data)</dt><dd>{d.what}</dd></div>
            <div><dt>Why (task)</dt><dd>{d.why}</dd></div>
            <div><dt>How (marks and channels)</dt><dd>{d.how}</dd></div>
          </dl>
        )}
      </div>
      <footer className="card-f">{d && <span className="fam">{d.category}</span>}Source: {v.source}</footer>
    </section>
  );
}
