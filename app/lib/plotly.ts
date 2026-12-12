// Loads plotly.js once, in the browser only (it touches window).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type PlotlyLib = any;
let lib: Promise<PlotlyLib> | null = null;

export function loadPlotly(): Promise<PlotlyLib> {
  if (!lib) lib = import("plotly.js-dist-min").then((m) => m.default ?? m);
  return lib;
}

export const PLOT_CONFIG = {
  responsive: true,
  displaylogo: false,
  displayModeBar: "hover",
  modeBarButtonsToRemove: ["lasso2d", "select2d", "autoScale2d", "toggleSpikelines", "sendDataToCloud"],
  topojsonURL: "topo/",
};

// Applies the slicers to a figure that Python built. Python tags traces with meta.type / meta.group
// and time charts with layout.meta.yearAxis, so the browser never re-decides colours or order.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyFilters(fig: any, f: { y0: number; y1: number; types: Set<string>; groups: Set<string> }, layers?: Record<string, boolean>) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = fig.data.map((t: any) => {
    const m = t.meta || {};
    let visible: boolean | undefined = undefined;
    if (m.type) visible = f.types.has(m.type);
    if (m.group) visible = f.groups.has(m.group);
    if (m.layer && layers && m.layer in layers) visible = layers[m.layer];
    return visible === undefined ? t : { ...t, visible };
  });
  const layout = { ...fig.layout };
  const ax = layout.meta?.yearAxis;
  if (ax) {
    const key = ax === "x" ? "xaxis" : ax.replace("x", "xaxis");
    // never widen a chart past its own data: a chart that starts in 1990 stays starting in 1990
    const [lo, hi] = layout.meta?.yearRange || [f.y0, f.y1];
    const a = Math.max(f.y0, lo), b = Math.min(f.y1, hi);
    layout[key] = { ...(layout[key] || {}), range: a <= b ? [a - 0.5, b + 0.5] : [lo - 0.5, hi + 0.5], autorange: false };
  }
  return { data, layout };
}
