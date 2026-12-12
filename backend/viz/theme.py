"""
theme.py · one place for every visual decision in the dashboard.

Encoding rules used by every figure (Cleveland & McGill, Munzner):
  1. The comparison that answers the page's question goes on POSITION on a common scale.
  2. LENGTH (bars) for magnitudes, never angle or area.
  3. HUE only for identity (which type, which constellation), in a FIXED order that never changes between charts.
  4. LIGHTNESS of one hue for ordered amounts (sequential), blue and orange around grey for signed amounts (diverging; red is kept for alerts).
  5. Focus and context: the series the finding is about keeps its colour, everything else turns CONTEXT grey.
  6. Pakistan is always the same green, and nothing else is ever green.

Palette checked with the dataviz validator on a white surface: adjacent CVD separation >= 11.8,
normal vision >= 23.8. Orange, aqua and yellow fall below 3:1 contrast, so every chart that uses them
carries a legend and direct labels or hover text.
"""
from __future__ import annotations

import copy

FONT = "Segoe UI, 'Segoe UI Web', Inter, system-ui, -apple-system, sans-serif"

INK = "#191919"        # titles, values
INK2 = "#5c5c5c"       # axis labels, legends
INK3 = "#8a8a8a"       # notes
GRID = "#ececec"       # hairline grid
AXIS = "#c2c2c2"       # baseline
SURFACE = "#ffffff"    # visual card
CONTEXT = "#c9ced6"    # everything that is not the focus
HISTORY = "#191919"    # observed history in forecasts

# identity: object types (fixed order)
TYPES = ["Payload", "Rocket body", "Debris", "Unknown"]
TYPE_COLORS = {"Payload": "#257de0", "Rocket body": "#f47230", "Debris": "#00b894", "Unknown": "#a3a3a3"}

# identity: constellation groups (fixed order, same slots as types so blue always leads)
GROUPS = ["Starlink", "OneWeb", "Kuiper", "China mega", "Other"]
GROUP_COLORS = {"Starlink": "#257de0", "OneWeb": "#f47230", "Kuiper": "#00b894", "China mega": "#f2a600", "Other": "#a3a3a3"}

PAKISTAN = "#0b7a3b"

# launch scenarios: slow / current / fast
SCENARIO_COLORS = {"slow": "#00b894", "current": "#257de0", "fast": "#f47230"}

# single-series measures
MEASURE = "#257de0"
WARM = "#f47230"       # atmospheric burden (alumina) is the one warm single series

# sequential blue, light to dark (magnitude)
SEQ_BLUE = [[0.0, "#cce3fd"], [0.25, "#84b9f3"], [0.5, "#338ced"], [0.75, "#1b64be"], [1.0, "#0e3d7e"]]
# ordinal blue for income groups (lightest step still clears 2:1 on white)
INCOME_ORDER = ["Low income", "Lower middle income", "Upper middle income", "High income"]
INCOME_COLORS = {"Low income": "#84b9f3", "Lower middle income": "#519ced", "Upper middle income": "#2370cd", "High income": "#0f4a96"}
# diverging blue / grey / orange (residuals, correlations). Not red: Lecture 2a reserves red for errors and alerts,
# and blue against orange stays apart for the common red-green colour blindness.
DIVERGING = [[0.0, "#1b64be"], [0.5, "#efefef"], [1.0, "#c4561a"]]

AXIS_STYLE = dict(gridcolor=GRID, zerolinecolor=AXIS, linecolor=AXIS, showline=False, ticks="",
                  tickfont=dict(size=11, color=INK2), title=dict(font=dict(size=11, color=INK3), standoff=6),
                  automargin=True)


def layout(**overrides) -> dict:
    """Base layout for a visual card. Titles live in the card header (React), not inside the figure."""
    base = dict(
        template="none",
        font=dict(family=FONT, size=12, color=INK2),
        paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)",
        margin=dict(l=8, r=12, t=8, b=8),
        xaxis=copy.deepcopy(AXIS_STYLE), yaxis=copy.deepcopy(AXIS_STYLE),
        showlegend=False,
        legend=dict(orientation="h", x=0, y=1.0, xanchor="left", yanchor="bottom", font=dict(size=11, color=INK2),
                    bgcolor="rgba(0,0,0,0)", itemsizing="constant", traceorder="normal"),
        hoverlabel=dict(bgcolor="#ffffff", bordercolor="#d0d0d0", font=dict(family=FONT, size=12, color=INK)),
        hovermode="closest",
        separators=".,",
    )
    return _merge(base, overrides)


def _merge(a: dict, b: dict) -> dict:
    out = copy.deepcopy(a)
    for k, v in b.items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = _merge(out[k], v)
        else:
            out[k] = v
    return out


def play_controls(labels: list, prefix: str, frame_ms: int = 120) -> dict:
    """Play/pause buttons and a year slider, placed under the plot so they never cover data."""
    buttons = dict(
        type="buttons", showactive=False, x=0, y=-0.12, xanchor="left", yanchor="top", direction="left",
        pad=dict(t=4, r=6), bgcolor="#ffffff", bordercolor="#d0d0d0", font=dict(size=11, color=INK),
        buttons=[
            dict(label="▶ Play", method="animate",
                 args=[None, dict(frame=dict(duration=frame_ms, redraw=True), transition=dict(duration=0), fromcurrent=True, mode="immediate")]),
            dict(label="❚❚", method="animate",
                 args=[[None], dict(frame=dict(duration=0, redraw=False), transition=dict(duration=0), mode="immediate")]),
        ],
    )
    slider = dict(
        active=len(labels) - 1, x=0.2, len=0.8, y=-0.12, yanchor="top", pad=dict(t=8, b=0),
        bgcolor="#e7e7e7", activebgcolor=MEASURE, bordercolor="#d0d0d0", tickcolor="rgba(0,0,0,0)", ticklen=0, minorticklen=0,
        # step labels hidden (dozens of years would collide); the current value names the frame instead
        font=dict(size=1, color="rgba(0,0,0,0)"),
        currentvalue=dict(prefix=prefix, font=dict(size=12, color=INK), xanchor="right", offset=8),
        steps=[dict(label=str(l), method="animate",
                    args=[[str(l)], dict(mode="immediate", frame=dict(duration=0, redraw=True), transition=dict(duration=0))]) for l in labels],
    )
    return dict(updatemenus=[buttons], sliders=[slider])


def year_marker(x: float, text: str, y: float = 1.0, color: str = INK3) -> tuple[dict, dict]:
    """A dotted vertical rule with a short label: the 'event' annotation used across time charts."""
    shape = dict(type="line", x0=x, x1=x, yref="paper", y0=0, y1=y, line=dict(color=color, width=1, dash="dot"))
    ann = dict(x=x, y=y, yref="paper", text=text, showarrow=False, xanchor="left", yanchor="top", xshift=3,
               font=dict(size=10, color=INK2), align="left", bgcolor="rgba(255,255,255,.85)")
    return shape, ann
