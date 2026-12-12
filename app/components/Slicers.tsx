"use client";
import { useEffect, useRef, useState } from "react";
import { GROUPS, TYPES, YEAR_MAX, YEAR_MIN, useFilters } from "@/lib/filters";

const SWATCH: Record<string, string> = {
  Payload: "#257de0", "Rocket body": "#f47230", Debris: "#00b894", Unknown: "#a3a3a3",
  Starlink: "#257de0", OneWeb: "#f47230", Kuiper: "#00b894", "China mega": "#f2a600", Other: "#a3a3a3",
};

function Dropdown({ label, kind, items, disabled }: { label: string; kind: "types" | "groups"; items: readonly string[]; disabled: boolean }) {
  const f = useFilters();
  const sel = kind === "types" ? f.types : f.groups;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const summary = sel.size === items.length ? "All" : sel.size === 1 ? [...sel][0] : `${sel.size} selected`;
  return (
    <div className="slicer" ref={ref}>
      <span className="slicer-l">{label}</span>
      <button className="slicer-b" disabled={disabled} aria-expanded={open} onClick={() => setOpen(!open)}
        title={disabled ? "Not used on this page" : undefined}>{summary}<i aria-hidden>▾</i></button>
      {open && !disabled && (
        <div className="slicer-menu" role="group" aria-label={label}>
          <label className="opt all"><input type="checkbox" checked={sel.size === items.length} onChange={(e) => f.setAll(kind, e.target.checked)} />Select all</label>
          {items.map((it) => (
            <label key={it} className="opt">
              <input type="checkbox" checked={sel.has(it)} onChange={() => f.toggle(kind, it)} />
              <i className="sw" style={{ background: SWATCH[it] }} />{it}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export const USES: Record<string, { years?: boolean; types?: boolean; groups?: boolean }> = {
  space: { years: true, types: true, groups: true },
  pakistan: { groups: true },
  connected: {},
  atmosphere: { years: true, types: true },
  future: { years: true, types: true },
  reduction: {},
  home: { groups: true },
  methods: {},
};

export default function Slicers({ page }: { page: string }) {
  const f = useFilters();
  const use = USES[page] || {};
  const [a, setA] = useState(String(f.y0));
  const [b, setB] = useState(String(f.y1));
  useEffect(() => { setA(String(f.y0)); setB(String(f.y1)); }, [f.y0, f.y1]);
  const commit = () => f.setYears(parseInt(a) || YEAR_MIN, parseInt(b) || YEAR_MAX);
  return (
    <div className="slicers">
      <div className="slicer">
        <span className="slicer-l">Years</span>
        <div className="years">
          <input type="number" min={YEAR_MIN} max={YEAR_MAX} value={a} disabled={!use.years} aria-label="From year"
            onChange={(e) => setA(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} />
          <span>to</span>
          <input type="number" min={YEAR_MIN} max={YEAR_MAX} value={b} disabled={!use.years} aria-label="To year"
            onChange={(e) => setB(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} />
        </div>
      </div>
      <Dropdown label="Object type" kind="types" items={TYPES} disabled={!use.types} />
      <Dropdown label="Constellation" kind="groups" items={GROUPS} disabled={!use.groups} />
      <button className="reset" onClick={f.reset} title="Clear all filters">Reset</button>
    </div>
  );
}
