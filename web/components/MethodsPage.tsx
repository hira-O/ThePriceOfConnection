"use client";
import { useEffect, useState } from "react";
import { getJSON } from "@/lib/api";
import type { Methods, Quality } from "@/lib/types";

const STATUS = { pass: ["✓", "Passed"], fixed: ["↻", "Fixed"], warn: ["!", "Warning"] } as const;

export default function MethodsPage({ m }: { m: Methods }) {
  const [q, setQ] = useState<Quality | null>(null);
  const [show, setShow] = useState<"" | "pass" | "fixed" | "warn">("");
  useEffect(() => { getJSON<Quality>("quality").then(setQ); }, []);
  const order = { fixed: 0, warn: 1, pass: 2 };
  return (
    <div className="page page-methods">
      <div className="headline">
        <span className="qnum">Methods</span>
        <div><p className="question">{m.question}</p><h2>{m.headline}</h2></div>
      </div>
      <div className="flow">
        {m.pipeline.map((s, i) => (
          <div key={s.step} className="flow-step">
            <span className="flow-n">{i + 1}</span>
            <div><b>{s.step}</b><p>{s.text}</p><code>{s.where}</code></div>
          </div>
        ))}
      </div>
      <div className="grid grid-methods">
        <section className="card area-a">
          <header className="card-h">
            <div><h3>{q ? `${q.checks.length} checks: ${q.summary.pass} passed, ${q.summary.fixed} fixed, ${q.summary.warn} warnings` : "Quality checks"}</h3>
              <p>Every check the validation stage ran, what it found and what was done</p></div>
            <div className="card-tools">
              <select className="tb" value={show} onChange={(e) => setShow(e.target.value as typeof show)} aria-label="Filter checks">
                <option value="">All checks</option><option value="fixed">Fixed</option><option value="warn">Warnings</option><option value="pass">Passed</option>
              </select>
            </div>
          </header>
          <div className="card-b tbl">
            {q && <table>
              <thead><tr><th>Status</th><th>Area</th><th>Check</th><th>Found</th><th>Action</th></tr></thead>
              <tbody>{q.checks.filter((c) => !show || c.status === show).sort((a, b) => order[a.status] - order[b.status]).map((c, i) => (
                <tr key={i}><td><span className={`st st-${c.status}`}><i>{STATUS[c.status][0]}</i>{STATUS[c.status][1]}</span></td>
                  <td>{c.area}</td><td>{c.check}</td><td>{c.found}</td><td>{c.action}</td></tr>))}</tbody>
            </table>}
          </div>
          <footer className="card-f">Source: backend/pipeline/clean_validate.py · docs/pipeline_log.txt</footer>
        </section>
        <section className="card area-b">
          <header className="card-h"><div><h3>Data sources</h3><p>What each source answers</p></div></header>
          <div className="card-b tbl"><table><tbody>{m.sources.map((s) => <tr key={s.name}><td><b>{s.name}</b><small>{s.use}</small></td></tr>)}</tbody></table></div>
        </section>
        {m.lectures && (
          <section className="card area-d">
            <header className="card-h"><div><h3>How the course shaped the dashboard</h3><p>Where each DS 360 lecture is applied</p></div></header>
            <div className="card-b tbl"><table><tbody>{m.lectures.map((l) => <tr key={l.lecture}><td className="lec">{l.lecture}</td><td>{l.use}</td></tr>)}</tbody></table></div>
          </section>
        )}
        <section className="card area-c">
          <header className="card-h"><div><h3>Limits to keep in mind</h3><p>What the numbers cannot tell you</p></div></header>
          <ul className="card-b list">{m.limits.map((l) => <li key={l}><span>{l}</span></li>)}</ul>
        </section>
      </div>
      <div className="takeaway"><b>How it fits together</b><span>{m.takeaway}</span></div>
    </div>
  );
}
