"use client";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export const TYPES = ["Payload", "Rocket body", "Debris", "Unknown"] as const;
export const GROUPS = ["Starlink", "OneWeb", "Kuiper", "China mega", "Other"] as const;
export const YEAR_MIN = 1957;
export const YEAR_MAX = 2026;

export type Filters = { y0: number; y1: number; types: Set<string>; groups: Set<string> };
type Ctx = Filters & {
  setYears: (a: number, b: number) => void;
  toggle: (kind: "types" | "groups", key: string) => void;
  setAll: (kind: "types" | "groups", on: boolean) => void;
  reset: () => void;
};

const FilterContext = createContext<Ctx | null>(null);

export function FilterProvider({ children }: { children: ReactNode }) {
  const [y0, setY0] = useState(YEAR_MIN);
  const [y1, setY1] = useState(YEAR_MAX);
  const [types, setTypes] = useState<Set<string>>(new Set(TYPES));
  const [groups, setGroups] = useState<Set<string>>(new Set(GROUPS));
  const value = useMemo<Ctx>(() => ({
    y0, y1, types, groups,
    setYears: (a, b) => { const lo = Math.max(YEAR_MIN, Math.min(a, b)); const hi = Math.min(YEAR_MAX, Math.max(a, b)); setY0(lo); setY1(hi); },
    toggle: (kind, key) => {
      const [cur, set] = kind === "types" ? [types, setTypes] : [groups, setGroups];
      const next = new Set(cur);
      if (next.has(key)) { if (next.size > 1) next.delete(key); } else next.add(key);
      set(next);
    },
    setAll: (kind, on) => {
      const all = kind === "types" ? TYPES : GROUPS;
      (kind === "types" ? setTypes : setGroups)(new Set(on ? all : [all[0]]));
    },
    reset: () => { setY0(YEAR_MIN); setY1(YEAR_MAX); setTypes(new Set(TYPES)); setGroups(new Set(GROUPS)); },
  }), [y0, y1, types, groups]);
  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>;
}

export function useFilters(): Ctx {
  const c = useContext(FilterContext);
  if (!c) throw new Error("useFilters outside FilterProvider");
  return c;
}
