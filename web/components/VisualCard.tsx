import type { ReactNode } from "react";
import type { Visual } from "@/lib/types";

/** A Power BI style visual: finding as title, what is plotted as subtitle, source in the footer. */
export default function VisualCard({ v, children, tools }: { v: Visual; children: ReactNode; tools?: ReactNode }) {
  return (
    <section className={`card area-${v.area}`} aria-labelledby={`t-${v.id}`}>
      <header className="card-h">
        <div>
          <h3 id={`t-${v.id}`}>{v.title}</h3>
          <p>{v.subtitle}</p>
        </div>
        {tools && <div className="card-tools">{tools}</div>}
      </header>
      <div className="card-b">{children}</div>
      <footer className="card-f">Source: {v.source}</footer>
    </section>
  );
}
