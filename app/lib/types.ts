export type Kpi = { label: string; value: string; note?: string; tone?: "pakistan" };
export type Design = { category: string; what: string; why: string; how: string };
export type Visual = { id: string; area: string; title: string; subtitle: string; source: string; design?: Design };
export type Action = { title: string; text: string };
export type Page = {
  id: string; n: number; tab: string; label?: string; question: string; headline: string; takeaway?: string;
  kpis: Kpi[]; visuals: Visual[]; actions?: Action[];
};
export type Methods = {
  id: string; n: number; tab: string; question: string; headline: string; takeaway: string;
  pipeline: { step: string; text: string; where: string }[];
  sources: { name: string; use: string }[];
  limits: string[];
  lectures?: { lecture: string; use: string }[];
};
export type Story = { title: string; team: string; course: string; as_of: string; pages: Page[]; methods: Methods };
export type Fleet = {
  as_of: string; groups: string[]; name: string[]; id: string[]; norad: number[]; epoch: string[];
  n: number[]; e: number[]; i: number[]; raan: number[]; argp: number[]; m: number[];
  bstar: number[]; ndot: number[]; nddot: number[]; rev: number[]; elset: number[];
  g: number[]; c: string[]; reg: string[]; alt: number[]; pk: number[]; vis: number[]; ly: number[];
};
export type PkSat = {
  name: string; display: string; norad: number; intl: string; year: number; perigee: number; apogee: number; incl: number;
  period: number; regime: string; track: boolean; visible: boolean; max_el: number; role: string; mission: string; built_by: string;
};
export type QualityCheck = { area: string; check: string; status: "pass" | "fixed" | "warn"; found: string; action: string };
export type Quality = { as_of: string; summary: Record<string, number>; checks: QualityCheck[]; rules: string[] };
