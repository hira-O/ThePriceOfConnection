"""
figures.py · every chart in the dashboard, built in Python with Plotly.

Each builder returns a plotly Figure. The frontend only draws it; it never decides colours,
order, axes or annotations. Two conventions let the React slicers work without re-plotting:
  trace.meta = {"type": "Debris"} or {"group": "Starlink"}  -> the slicer hides or shows that trace
  layout.meta = {"yearAxis": "x"}                             -> the year slicer sets that axis range
"""
from __future__ import annotations

import csv
import json
import math
from functools import lru_cache
from pathlib import Path

import numpy as np
import plotly.graph_objects as go

from . import theme as T

ROOT = Path(__file__).resolve().parents[1]
PROCESSED = ROOT / "data" / "processed"
REFERENCE = ROOT / "reference"

OWNER_NAMES = {"US": "United States", "PRC": "China", "CIS": "Russia (and USSR)", "UK": "United Kingdom", "JPN": "Japan",
               "TBD": "Unassigned", "FR": "France", "IND": "India", "IT": "Italy", "GER": "Germany", "ITSO": "Intelsat",
               "ESA": "ESA", "GLOB": "Globalstar", "SES": "SES", "ORB": "ORBCOMM", "CA": "Canada", "SKOR": "South Korea",
               "KOR": "South Korea", "SPN": "Spain", "ISRA": "Israel", "EUME": "EUMETSAT", "AB": "Arabsat", "AUS": "Australia",
               "BRAZ": "Brazil", "UAE": "UAE", "TURK": "Turkiye", "ARGN": "Argentina", "SAUD": "Saudi Arabia", "PAKI": "Pakistan",
               "FIN": "Finland", "NETH": "Netherlands", "SWTZ": "Switzerland", "LUXE": "Luxembourg", "IRAN": "Iran"}
PEERS = ["IND", "TUR", "ARE", "IDN", "IRN", "SAU", "EGY", "KAZ", "NGA", "BGD", "PAK"]


# ------------------------------------------------------------------------------------------------ data
@lru_cache(maxsize=1)
def data() -> dict:
    return json.loads((PROCESSED / "dash.json").read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def fleet() -> dict:
    return json.loads((PROCESSED / "fleet.json").read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def geo() -> dict:
    return json.loads((PROCESSED / "geo.json").read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def pakistan_reference() -> list[dict]:
    with open(REFERENCE / "pakistan_satellites.csv", encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def _meta(fig: go.Figure, **kw) -> go.Figure:
    fig.update_layout(meta=kw)
    return fig


def _fmt(n: float) -> str:
    return f"{n:,.0f}"


# ================================================================================================ PAGE 1
# How are satellites in space?

def space_globe() -> go.Figure:
    """Base of the live 3D globe: Earth, coastlines and Pakistan. The browser adds the moving satellites
    (SGP4 with satellite.js) using the colours in layout.meta, because 17,000 points must move every frame."""
    R = 6371.0
    lat = np.linspace(-np.pi / 2, np.pi / 2, 37)
    lon = np.linspace(0, 2 * np.pi, 73)
    LA, LO = np.meshgrid(lat, lon, indexing="ij")
    earth = go.Surface(x=R * np.cos(LA) * np.cos(LO), y=R * np.cos(LA) * np.sin(LO), z=R * np.sin(LA),
                       colorscale=[[0, "#0f2742"], [1, "#0f2742"]], showscale=False, hoverinfo="skip",
                       lighting=dict(ambient=0.95, diffuse=0.25, specular=0.02), name="Earth")

    def lines(lons, lats, r):
        x, y, z = [], [], []
        for lo, la in zip(lons, lats):
            if lo is None:
                x.append(None); y.append(None); z.append(None); continue
            a, b = math.radians(la), math.radians(lo)
            x.append(round(r * math.cos(a) * math.cos(b), 1)); y.append(round(r * math.cos(a) * math.sin(b), 1)); z.append(round(r * math.sin(a), 1))
        return x, y, z

    g = geo()
    cx, cy, cz = lines(g["coast"]["lon"], g["coast"]["lat"], 6378)
    px, py, pz = lines(g["pakistan"]["lon"], g["pakistan"]["lat"], 6390)
    coast = go.Scatter3d(x=cx, y=cy, z=cz, mode="lines", line=dict(color="#7d93ad", width=1.4), hoverinfo="skip", name="Coast")
    pak = go.Scatter3d(x=px, y=py, z=pz, mode="lines", line=dict(color="#3ddc84", width=5), hoverinfo="skip", name="Pakistan")
    ax = dict(visible=False, range=[-9500, 9500], showspikes=False)
    fig = go.Figure([earth, coast, pak])
    fig.update_layout(T.layout(margin=dict(l=0, r=0, t=0, b=0), uirevision="globe",
                               scene=dict(xaxis=ax, yaxis=ax, zaxis=ax, aspectmode="cube", bgcolor="rgba(0,0,0,0)",
                                          camera=dict(eye=dict(x=0.78, y=0.92, z=0.40)), uirevision="globe")))
    return _meta(fig, live="globe", groups=T.GROUPS, groupColors=T.GROUP_COLORS, ranges={"leo": 9500, "geo": 45000})


def space_composition() -> go.Figure:
    """What is in orbit today: sorted bars (length on a common baseline beats a donut's angles)."""
    last = data()["population"][-1]
    order = sorted(T.TYPES, key=lambda t: last[t])          # ascending so the largest sits on top
    total = sum(last[t] for t in T.TYPES)
    fig = go.Figure()
    for t in order:
        fig.add_bar(y=[t], x=[last[t]], orientation="h", name=t, marker=dict(color=T.TYPE_COLORS[t], cornerradius=4),
                    text=[f"{_fmt(last[t])}  ·  {last[t] / total * 100:.1f}%"], textposition="outside", cliponaxis=False,
                    textfont=dict(color=T.INK, size=12), meta={"type": t},
                    hovertemplate=f"{t}: %{{x:,}} objects ({last[t] / total * 100:.1f}%)<extra></extra>")
    fig.update_layout(T.layout(barmode="relative", bargap=0.38, margin=dict(l=8, r=110, t=4, b=8),
                               xaxis=dict(showgrid=False, showticklabels=False, range=[0, max(last[t] for t in T.TYPES) * 1.02]),
                               yaxis=dict(tickfont=dict(size=12, color=T.INK))))
    return fig


def space_growth() -> go.Figure:
    """Growth since 1957: stacked area, animated. Payload sits on the baseline because the page's finding
    is about working satellites; debris sits directly above it as the second story."""
    pop = data()["population"]
    years = [r["year"] for r in pop]
    stack = ["Payload", "Debris", "Rocket body", "Unknown"]

    def traces(upto):
        out = []
        for t in stack:
            rows = [r for r in pop if r["year"] <= upto]
            out.append(go.Scatter(x=[r["year"] for r in rows], y=[r[t] for r in rows], mode="lines", stackgroup="s", name=t,
                                  line=dict(color=T.TYPE_COLORS[t], width=1.2), fillcolor=T.TYPE_COLORS[t] + "CC", meta={"type": t},
                                  hovertemplate=f"{t}: %{{y:,}}<extra>%{{x}}</extra>"))
        return out

    fig = go.Figure(traces(years[-1]))
    fig.frames = [go.Frame(name=str(y), data=traces(y)) for y in years]
    shapes, anns = [], []
    for x, txt, y, side in [(2007, "ASAT test 2007", 1.0, "right"), (2009, "Collision 2009", 1.0, "left"), (2019, "Starlink 2019", 0.84, "right")]:
        s, a = T.year_marker(x, txt, y=y)
        a.update(xanchor=side, xshift=-3 if side == "right" else 3)
        shapes.append(s); anns.append(a)
    top = max(sum(r[t] for t in T.TYPES) for r in pop) * 1.06
    fig.update_layout(T.layout(showlegend=True, hovermode="x unified", margin=dict(l=8, r=12, t=26, b=58),
                               xaxis=dict(range=[1957, years[-1]], title=dict(text="")),
                               yaxis=dict(range=[0, top], title=dict(text="Objects in orbit")),
                               shapes=shapes, annotations=anns, **T.play_controls(years, "Year ", 60)))
    return _meta(fig, yearAxis="x", yearRange=[years[0], years[-1]])


def space_shells() -> go.Figure:
    """Where satellites sit: working satellites per 25 km altitude band, cumulative by launch year."""
    sb = data()["shells_by_year"]
    lab = {"China megaconstellations": "China mega"}
    groups = sb["groups"]
    mid = [b + sb["bin_km"] / 2 for b in sb["bins"]]

    def traces(fr):
        return [go.Bar(x=mid, y=fr["counts"][g], name=lab.get(g, g), marker=dict(color=T.GROUP_COLORS[lab.get(g, g)], line=dict(width=0)),
                       width=sb["bin_km"] * 0.86, meta={"group": lab.get(g, g)},
                       hovertemplate=f"{lab.get(g, g)}: %{{y:,}}<extra>%{{x:,.0f}} km ± 12.5</extra>") for g in groups]

    frames = sb["frames"]
    last = frames[-1]
    totals = [sum(last["counts"][g][i] for g in groups) for i in range(len(mid))]
    k = int(np.argmax(totals))
    fig = go.Figure(traces(last))
    fig.frames = [go.Frame(name=str(f["year"]), data=traces(f)) for f in frames]
    fig.update_layout(T.layout(barmode="stack", bargap=0, showlegend=True, margin=dict(l=8, r=12, t=26, b=58),
                               xaxis=dict(range=[250, 1300], title=dict(text="Mean altitude (km)")),
                               yaxis=dict(range=[0, max(totals) * 1.12], title=dict(text="Working satellites")),
                               annotations=[dict(x=mid[k], y=totals[k], text=f"{sb['bins'][k]}–{sb['bins'][k] + sb['bin_km']} km: {_fmt(totals[k])} (all groups)",
                                                 showarrow=True, arrowhead=0, ax=60, ay=-14, arrowcolor=T.INK3, font=dict(size=11, color=T.INK))],
                               **T.play_controls([f["year"] for f in frames], "Launched by ", 300)))
    return fig


def space_owners() -> go.Figure:
    """Who owns them: payloads in orbit for the ten largest owners. One measure, so one hue."""
    ow = data()["owners"][:10][::-1]
    names = [OWNER_NAMES.get(o["OWNER"], o["OWNER"]) for o in ow]
    fig = go.Figure(go.Bar(y=names, x=[o["payloads_in_orbit"] for o in ow], orientation="h", marker=dict(color=T.MEASURE, cornerradius=3),
                           text=[_fmt(o["payloads_in_orbit"]) for o in ow], textposition="outside", cliponaxis=False,
                           textfont=dict(size=11, color=T.INK),
                           customdata=[[o["payloads_ever"], o["OWNER"]] for o in ow],
                           hovertemplate="%{y} (%{customdata[1]})<br>%{x:,} in orbit · %{customdata[0]:,} ever launched<extra></extra>"))
    fig.update_layout(T.layout(bargap=0.32, margin=dict(l=8, r=52, t=4, b=8),
                               xaxis=dict(showgrid=False, showticklabels=False), yaxis=dict(tickfont=dict(size=11, color=T.INK))))
    return fig


# ================================================================================================ PAGE 2
# What is Pakistan's contribution?

def pk_live() -> go.Figure:
    """Base map for the live Pakistan view. The browser adds the current positions and ground tracks."""
    g = geo()
    fig = go.Figure(go.Scattergeo(lon=g["pakistan"]["lon"], lat=g["pakistan"]["lat"], mode="lines", fill="toself",
                                  fillcolor="rgba(11,122,59,.18)", line=dict(color=T.PAKISTAN, width=2), hoverinfo="skip", name="Pakistan"))
    fig.update_layout(T.layout(margin=dict(l=0, r=0, t=0, b=0), uirevision="pk",
                               geo=dict(projection=dict(type="natural earth"), showframe=False, bgcolor="rgba(0,0,0,0)",
                                        showland=True, landcolor="#eef0f3", showocean=True, oceancolor="#ffffff",
                                        showcoastlines=True, coastlinecolor="#c9ced6", showcountries=True, countrycolor="#dde1e6",
                                        lataxis=dict(range=[-72, 80]))))
    return _meta(fig, live="pakistan", color=T.PAKISTAN, context=T.CONTEXT)


def pk_timeline() -> go.Figure:
    """Every Pakistani satellite on a time axis. One row per satellite, oldest at the top (position = date);
    filled marker = working today, hollow = no longer working or not yet catalogued. One hue: they are all Pakistan's."""
    ref = sorted(pakistan_reference(), key=lambda r: r["launch_date"])
    names = [f"{r['name']}" for r in ref]

    def tr(rows, filled, name):
        return go.Scatter(
            x=[r["launch_date"] for r in rows], y=[r["name"] for r in rows], mode="markers", name=name,
            marker=dict(size=11, color=T.PAKISTAN if filled else "#ffffff", line=dict(color=T.PAKISTAN, width=2)),
            customdata=[[r["mission"], r["rocket"], r["launch_site"], r["status_2026"], r["built_by"], r["name"]] for r in rows],
            hovertemplate="<b>%{customdata[5]}</b> · %{x|%d %b %Y}<br>%{customdata[0]}<br>%{customdata[1]}, %{customdata[2]}"
                          "<br>Built by %{customdata[4]}<br>Status: %{customdata[3]}<extra></extra>")

    active = [r for r in ref if r["status_2026"] == "Active"]
    other = [r for r in ref if r["status_2026"] != "Active"]
    fig = go.Figure([tr(other, False, "No longer working, or not yet catalogued"), tr(active, True, "Working today")])
    shape = dict(type="rect", x0="2024-12-20", x1="2026-05-20", yref="paper", y0=0, y1=1, fillcolor="rgba(11,122,59,.08)", line=dict(width=0), layer="below")
    fig.update_layout(T.layout(showlegend=True, margin=dict(l=8, r=12, t=26, b=8), shapes=[shape],
                               annotations=[dict(x="2024-12-20", y=1, yref="paper", xanchor="right", yanchor="top", xshift=-6,
                                                 text=f"{sum(1 for r in ref if r['launch_date'] >= '2025-01-01')} launches since January 2025 ▸",
                                                 showarrow=False, font=dict(size=11, color=T.PAKISTAN))],
                               xaxis=dict(type="date", range=["1988-01-01", "2026-12-31"], dtick="M60", tickformat="%Y"),
                               yaxis=dict(categoryorder="array", categoryarray=names[::-1], tickmode="array", tickvals=names,
                                          ticktext=[f"{r['name']}  <span style='color:#8a8a8a;font-size:10px'>{r['role']}</span>" for r in ref],
                                          tickfont=dict(size=11, color=T.INK), showgrid=True)))
    return fig


def pk_hourly() -> go.Figure:
    """Satellites over Pakistan by hour of day (PKT), stacked by constellation, with the 24 hour average as a rule."""
    h = data()["pk_hours"]
    x = [r["hour_pkt"] for r in h]
    fig = go.Figure([go.Bar(x=x, y=[r[g] for r in h], name=g, marker=dict(color=T.GROUP_COLORS[g], line=dict(width=0)), meta={"group": g},
                            hovertemplate=f"{g}: %{{y:.1f}}<extra>%{{x}} PKT</extra>") for g in T.GROUPS])
    avg = sum(r["inside_avg"] for r in h) / len(h)
    fig.update_layout(T.layout(barmode="stack", bargap=0.18, showlegend=True, hovermode="x unified", margin=dict(l=8, r=12, t=26, b=8),
                               xaxis=dict(title=dict(text="Hour of day, Pakistan time (UTC+5)"), tickangle=0, tickmode="array",
                                          tickvals=[f"{h:02d}:00" for h in range(0, 24, 3)], ticktext=[f"{h:02d}" for h in range(0, 24, 3)]),
                               yaxis=dict(title=dict(text="Satellites inside the border")),
                               shapes=[dict(type="line", xref="paper", x0=0, x1=1, y0=avg, y1=avg, line=dict(color=T.INK, width=1.2, dash="dash"))],
                               annotations=[dict(xref="paper", x=0, xanchor="left", y=avg, yanchor="bottom", yshift=2, showarrow=False,
                                                 text=f"average, all constellations: {avg:.1f}", font=dict(size=10, color=T.INK),
                                                 bgcolor="rgba(255,255,255,.85)")]))
    return fig


def pk_peers() -> go.Figure:
    """Pakistan beside regional and income peers: payloads ever launched. Focus green, context grey."""
    c = {r["iso3"]: r for r in data()["countries"]}
    rows = sorted([c[i] for i in PEERS if i in c], key=lambda r: r["payloads_ever"])
    fig = go.Figure(go.Bar(y=[r["country"] for r in rows], x=[r["payloads_ever"] for r in rows], orientation="h",
                           marker=dict(color=[T.PAKISTAN if r["iso3"] == "PAK" else T.CONTEXT for r in rows], cornerradius=3),
                           text=[_fmt(r["payloads_ever"]) for r in rows], textposition="outside", cliponaxis=False,
                           textfont=dict(size=11, color=T.INK),
                           customdata=[[r["payloads_in_orbit"], r["internet_pct"]] for r in rows],
                           hovertemplate="%{y}: %{x} payloads ever launched<br>%{customdata[0]} in orbit · %{customdata[1]:.1f}% online<extra></extra>"))
    fig.update_layout(T.layout(bargap=0.3, margin=dict(l=8, r=40, t=4, b=8),
                               xaxis=dict(showgrid=False, showticklabels=False), yaxis=dict(tickfont=dict(size=11, color=T.INK))))
    return fig


# ================================================================================================ PAGE 3
# Is the world connected through satellites or cables?

def con_map() -> go.Figure:
    """Share of people online (sequential blue) with every submarine cable and landing point on top."""
    d = data()
    c = [r for r in d["countries"] if r["internet_pct"] is not None]
    lp = d["landing_points"]
    g = geo()
    fig = go.Figure()
    fig.add_choropleth(locationmode="ISO-3", locations=[r["iso3"] for r in c], z=[r["internet_pct"] for r in c], zmin=0, zmax=100,
                       colorscale=T.SEQ_BLUE, marker=dict(line=dict(color="#ffffff", width=0.4)),
                       colorbar=dict(title=dict(text="% online", side="top", font=dict(size=11, color=T.INK3)), orientation="h", thickness=8,
                                     len=0.26, x=0.01, xanchor="left", y=0.02, yanchor="bottom", tickfont=dict(size=10, color=T.INK2), outlinewidth=0),
                       text=[f"{r['country']}<br>{r['internet_pct']:.1f}% online ({r['year']})<br>{r['landing_points']} cable landing points" for r in c],
                       hovertemplate="%{text}<extra></extra>", name="Internet use")
    fig.add_scattergeo(lon=d["cables"]["lon"], lat=d["cables"]["lat"], mode="lines", line=dict(color="rgba(25,25,25,.42)", width=0.7),
                       hoverinfo="skip", name="Submarine cables", meta={"layer": "cables"})
    fig.add_scattergeo(lon=[p["lon"] for p in lp], lat=[p["lat"] for p in lp], mode="markers", marker=dict(size=3, color="#191919"),
                       text=[p["name"] for p in lp], hovertemplate="%{text}<extra>landing point</extra>", name="Landing points", meta={"layer": "landing"})
    fig.add_scattergeo(lon=g["pakistan"]["lon"], lat=g["pakistan"]["lat"], mode="lines", line=dict(color=T.PAKISTAN, width=2), hoverinfo="skip", name="Pakistan")
    fig.update_layout(T.layout(margin=dict(l=0, r=0, t=0, b=0), uirevision="map",
                               geo=dict(projection=dict(type="natural earth"), showframe=False, bgcolor="rgba(0,0,0,0)", showcoastlines=False,
                                        showland=True, landcolor="#f1f2f4", showocean=True, oceancolor="#ffffff", showcountries=False,
                                        lataxis=dict(range=[-56, 82]))))
    return fig


def con_traffic() -> go.Figure:
    """The direct answer: about 99% of international internet traffic travels through submarine cables (UN News, 2026)."""
    fig = go.Figure([
        go.Bar(y=["International<br>internet traffic"], x=[99], orientation="h", name="Submarine cables", marker=dict(color=T.MEASURE),
               text=["Submarine cables ≈ 99%"], textposition="inside", insidetextanchor="start", textfont=dict(color="#ffffff", size=15),
               hovertemplate="Submarine cables: about 99%<extra>UN News, 2026</extra>"),
        go.Bar(y=["International<br>internet traffic"], x=[1], orientation="h", name="Satellites and other", marker=dict(color=T.WARM),
               hovertemplate="Satellites and other links: about 1%<extra>UN News, 2026</extra>"),
    ])
    fig.update_layout(T.layout(barmode="stack", bargap=0.08, showlegend=False, margin=dict(l=8, r=12, t=4, b=4),
                               xaxis=dict(range=[0, 100], ticksuffix="%", showgrid=False, showticklabels=False), yaxis=dict(visible=False),
                               annotations=[dict(x=100, y=0, xanchor="right", yanchor="middle", xshift=-14, text="Satellites<br>≈ 1% ▸", showarrow=False,
                                                 align="right", font=dict(size=12, color="#ffffff"))]))
    return fig


def con_landing() -> go.Figure:
    """Internet use by number of cable landing points. Box = quartiles, each dot a country, Pakistan in green."""
    groups = data()["landing_groups"]
    fig = go.Figure()
    for g in groups:
        name = g["group"].replace(" (landlocked or unconnected)", "")
        pts = [p for p in g["points"] if p["iso3"] != "PAK"]
        fig.add_box(name=name, y=[p["v"] for p in pts], boxpoints="all", jitter=0.45, pointpos=0,
                    marker=dict(color="#9aa3ad", size=4, opacity=0.7), line=dict(color=T.MEASURE, width=1.6),
                    fillcolor="rgba(37,125,224,.10)", text=[p["country"] for p in pts], hovertemplate="%{text}: %{y:.1f}%<extra></extra>")
        for p in g["points"]:
            if p["iso3"] == "PAK":
                fig.add_scatter(x=[name], y=[p["v"]], mode="markers+text", text=["Pakistan"], textposition="middle right",
                                textfont=dict(color=T.PAKISTAN, size=11), marker=dict(color=T.PAKISTAN, size=11, line=dict(color="#fff", width=1.5)),
                                hovertemplate=f"Pakistan: {p['v']:.1f}%<extra></extra>")
    med = [g["median"] for g in groups]
    fig.update_layout(T.layout(margin=dict(l=8, r=12, t=8, b=8), yaxis=dict(range=[0, 104], title=dict(text="% of people online")),
                               xaxis=dict(title=dict(text="Cable landing points in the country"))))
    return _meta(fig, medians=med)


def con_scatter() -> go.Figure:
    """Satellites launched (log) against internet use. Position carries the relationship; lightness of blue
    carries income (ordered); Pakistan is the only green mark."""
    d = data()
    c = [r for r in d["countries"] if r["internet_pct"] is not None]
    fig = go.Figure()
    for inc in T.INCOME_ORDER:
        rows = [r for r in c if r["income"] == inc and r["iso3"] != "PAK"]
        fig.add_scatter(x=[r["payloads_ever"] + 1 for r in rows], y=[r["internet_pct"] for r in rows], mode="markers", name=inc.replace(" income", ""),
                        marker=dict(color=T.INCOME_COLORS[inc], size=8, line=dict(color="#ffffff", width=1)),
                        text=[f"{r['country']}<br>{r['internet_pct']:.1f}% online · {r['payloads_ever']} payloads launched" for r in rows],
                        hovertemplate="%{text}<extra></extra>")
    pk = next(r for r in c if r["iso3"] == "PAK")
    fig.add_scatter(x=[pk["payloads_ever"] + 1], y=[pk["internet_pct"]], mode="markers+text", name="Pakistan", text=["Pakistan"],
                    textposition="middle right", textfont=dict(color=T.PAKISTAN, size=12),
                    marker=dict(color=T.PAKISTAN, size=13, line=dict(color="#ffffff", width=1.5)),
                    hovertemplate=f"Pakistan<br>{pk['internet_pct']:.1f}% online · {pk['payloads_ever']} payloads launched<extra></extra>")
    k = d["corr"]
    fig.update_layout(T.layout(showlegend=True, margin=dict(l=8, r=12, t=26, b=8),
                               xaxis=dict(type="log", dtick=1, title=dict(text="Payloads ever launched + 1 (log scale)")),
                               yaxis=dict(range=[0, 104], title=dict(text="% of people online")),
                               annotations=[dict(xref="paper", yref="paper", x=0.99, y=0.04, xanchor="right", showarrow=False, align="right",
                                                 text=f"Pearson r = {k['pearson_r']:.2f} · Spearman ρ = {k['spearman_rho']:.2f} · n = {k['n']}",
                                                 font=dict(size=11, color=T.INK2), bgcolor="rgba(255,255,255,.85)")]))
    return fig


# ================================================================================================ PAGE 4
# What is their impact on the atmosphere?

def atm_reentries() -> go.Figure:
    """Re-entries per year by object type, built up year by year."""
    rows = [r for r in data()["reentries"] if r["year"] >= 1990]
    years = [r["year"] for r in rows]

    def traces(upto):
        sub = [r for r in rows if r["year"] <= upto]
        return [go.Bar(x=[r["year"] for r in sub], y=[r[t] for r in sub], name=t, marker=dict(color=T.TYPE_COLORS[t], line=dict(width=0)),
                       meta={"type": t}, hovertemplate=f"{t}: %{{y:,}}<extra>%{{x}}</extra>") for t in T.TYPES]

    fig = go.Figure(traces(years[-1]))
    fig.frames = [go.Frame(name=str(y), data=traces(y)) for y in years]
    top = max(sum(r[t] for t in T.TYPES) for r in rows) * 1.1
    s, a = T.year_marker(2019, "2019 · Starlink<br>begins")
    fig.update_layout(T.layout(barmode="stack", bargap=0.12, showlegend=True, hovermode="x unified", margin=dict(l=8, r=12, t=26, b=58),
                               xaxis=dict(range=[1989.4, years[-1] + 0.6], dtick=5), yaxis=dict(range=[0, top], title=dict(text="Objects re-entered")),
                               shapes=[s], annotations=[a, dict(x=years[-1], y=sum(rows[-1][t] for t in T.TYPES), text="2026<br>so far", showarrow=True,
                                                                ax=0, ay=-34, arrowhead=0, arrowcolor=T.INK3, font=dict(size=10, color=T.INK2), bgcolor="rgba(255,255,255,.9)")],
                               **T.play_controls(years, "Year ", 140)))
    return _meta(fig, yearAxis="x", yearRange=[years[0], years[-1]])


def atm_al2o3() -> go.Figure:
    """Alumina from payload re-entries per year: central estimate as a line, published low to high range as a band."""
    al = data()["al2o3"]
    x = [r["year"] for r in al]
    peak = max(al[:-1], key=lambda r: r["al2o3_mid_t"])
    fig = go.Figure([
        go.Scatter(x=x + x[::-1], y=[r["al2o3_high_t"] for r in al] + [r["al2o3_low_t"] for r in al][::-1], fill="toself",
                   fillcolor="rgba(244,114,48,.16)", line=dict(width=0), hoverinfo="skip", name="Low to high range"),
        go.Scatter(x=x, y=[r["al2o3_mid_t"] for r in al], mode="lines+markers", name="Central estimate", line=dict(color=T.WARM, width=2.4),
                   marker=dict(size=4), customdata=[[r["al2o3_low_t"], r["al2o3_high_t"], r["payload_reentries"]] for r in al],
                   hovertemplate="%{x}: %{y:.1f} t (range %{customdata[0]:.1f} to %{customdata[1]:.1f})<br>%{customdata[2]:,} payload re-entries<extra></extra>"),
    ])
    fig.update_layout(T.layout(showlegend=True, margin=dict(l=8, r=12, t=26, b=8), xaxis=dict(dtick=5),
                               yaxis=dict(title=dict(text="Aluminium oxide (tonnes)"), rangemode="tozero"),
                               annotations=[dict(x=peak["year"], y=peak["al2o3_mid_t"], text=f"{peak['year']}: ≈ {peak['al2o3_mid_t']:.0f} t", showarrow=True,
                                                 ax=-58, ay=-20, arrowhead=0, arrowcolor=T.INK3, font=dict(size=11, color=T.INK))]))
    return _meta(fig, yearAxis="x", yearRange=[x[0], x[-1]])


def atm_starlink_share() -> go.Figure:
    """Share of payload re-entries that are Starlink, 2019 onward. One series, Starlink's identity colour."""
    al = [r for r in data()["al2o3"] if r["year"] >= 2019]
    sh = [r["starlink_reentries"] / r["payload_reentries"] * 100 if r["payload_reentries"] else 0 for r in al]
    fig = go.Figure(go.Scatter(x=[r["year"] for r in al], y=sh, mode="lines+markers+text", line=dict(color=T.GROUP_COLORS["Starlink"], width=2.4),
                               marker=dict(size=7), text=[f"{v:.0f}%" for v in sh], textposition="top center", textfont=dict(size=11, color=T.INK),
                               customdata=[[r["starlink_reentries"], r["payload_reentries"]] for r in al],
                               hovertemplate="%{x}: %{customdata[0]:,} of %{customdata[1]:,} payload re-entries (%{y:.1f}%)<extra></extra>"))
    fig.update_layout(T.layout(margin=dict(l=8, r=12, t=14, b=8), xaxis=dict(dtick=1),
                               yaxis=dict(range=[0, 100], ticksuffix="%", title=dict(text="Starlink share"))))
    return fig


def atm_cumulative() -> go.Figure:
    """Running total of alumina since 2000, with the same low to high band."""
    al = [r for r in data()["al2o3"] if r["year"] >= 2000]
    x = [r["year"] for r in al]
    lo, mid, hi = (np.cumsum([r[k] for r in al]).tolist() for k in ("al2o3_low_t", "al2o3_mid_t", "al2o3_high_t"))
    fig = go.Figure([
        go.Scatter(x=x + x[::-1], y=hi + lo[::-1], fill="toself", fillcolor="rgba(244,114,48,.16)", line=dict(width=0), hoverinfo="skip", name="Range"),
        go.Scatter(x=x, y=mid, mode="lines", line=dict(color=T.WARM, width=2.4), name="Central estimate",
                   customdata=list(zip(lo, hi)), hovertemplate="By %{x}: %{y:,.0f} t (%{customdata[0]:,.0f} to %{customdata[1]:,.0f})<extra></extra>"),
    ])
    fig.update_layout(T.layout(margin=dict(l=8, r=12, t=14, b=8), xaxis=dict(dtick=5),
                               yaxis=dict(rangemode="tozero", title=dict(text="Tonnes since 2000")),
                               annotations=[dict(x=x[-1], y=mid[-1], text=f"≈ {mid[-1]:,.0f} t", showarrow=False, xanchor="right", yanchor="bottom",
                                                 font=dict(size=12, color=T.INK))]))
    return _meta(fig, yearAxis="x", yearRange=[x[0], x[-1]])


# ================================================================================================ PAGE 5
# How safely can we send more satellites in the future?

def fut_scenarios() -> go.Figure:
    """Three launch paths to 2041: lines drawn forward year by year, band = range of exit rates seen 2021 to 2025."""
    sc = data()["scenarios"]
    hist = [h for h in sc["history"] if h["year"] >= 1990]
    yrs = sc["years"]
    start = hist[-1]

    def traces(k):
        out = [go.Scatter(x=[h["year"] for h in hist], y=[h["in_orbit"] for h in hist], mode="lines", name="Observed",
                          line=dict(color=T.HISTORY, width=2.2), hovertemplate="%{x}: %{y:,}<extra>observed</extra>")]
        for s in sc["scenarios"]:
            col = T.SCENARIO_COLORS[s["key"]]
            x = [start["year"]] + yrs[:k]
            lo = [start["in_orbit"]] + s["low"][:k]
            hi = [start["in_orbit"]] + s["high"][:k]
            md = [start["in_orbit"]] + s["mid"][:k]
            out.append(go.Scatter(x=x + x[::-1], y=hi + lo[::-1], fill="toself", fillcolor=_rgba(col, 0.14), line=dict(width=0),
                                  hoverinfo="skip", showlegend=False))
            out.append(go.Scatter(x=x, y=md, mode="lines", name=s["key"].capitalize() + " launch pace", line=dict(color=col, width=2.4),
                                  hovertemplate=f"{s['label']}<br>%{{x}}: %{{y:,.0f}}<extra></extra>"))
        return out

    fig = go.Figure(traces(len(yrs)))
    fig.frames = [go.Frame(name=str(y), data=traces(i + 1)) for i, y in enumerate(yrs)]
    top = max(max(s["high"]) for s in sc["scenarios"]) * 1.06
    anns = [dict(x=yrs[-1], y=s["mid"][-1], text=f"{s['mid'][-1]:,.0f}", showarrow=False, xanchor="left", xshift=6,
                 font=dict(size=11, color=T.INK)) for s in sc["scenarios"]]
    fig.update_layout(T.layout(showlegend=True, hovermode="x unified", margin=dict(l=8, r=52, t=26, b=58),
                               xaxis=dict(range=[1990, yrs[-1] + 0.5]), yaxis=dict(range=[0, top], title=dict(text="Objects in orbit")),
                               annotations=anns, **T.play_controls(yrs, "Year ", 200)))
    return fig


def _rgba(hex_: str, a: float) -> str:
    h = hex_.lstrip("#")
    return f"rgba({int(h[0:2], 16)},{int(h[2:4], 16)},{int(h[4:6], 16)},{a})"


def fut_capacity() -> go.Figure:
    """Bullet chart: safe capacity in 2100 against today's 100%. Length on a common 0 to 100 scale."""
    cl = data()["climate"]["capacity_reduction_2100_%"]
    left_hi, left_lo = 100 - cl["low"], 100 - cl["high"]
    fig = go.Figure([
        go.Bar(y=["Today"], x=[100], orientation="h", marker=dict(color="#9aa3ad"), name="Today", hovertemplate="Today: 100%<extra></extra>"),
        go.Bar(y=["2100, high<br>emissions"], x=[left_lo], orientation="h", marker=dict(color=T.MEASURE), name="Left in the worst case",
               hovertemplate=f"At worst {left_lo}% of today's capacity<extra></extra>"),
        go.Bar(y=["2100, high<br>emissions"], x=[left_hi - left_lo], orientation="h", marker=dict(color="#84b9f3"), name="Uncertain range",
               hovertemplate=f"Between {left_lo}% and {left_hi}%<extra></extra>"),
    ])
    fig.update_layout(T.layout(barmode="stack", bargap=0.42, showlegend=True, margin=dict(l=8, r=12, t=26, b=8),
                               xaxis=dict(range=[0, 101], dtick=25, ticksuffix="%", title=dict(text="Safe capacity, 200 to 1,000 km")),
                               yaxis=dict(autorange="reversed", tickfont=dict(size=11, color=T.INK)),
                               annotations=[dict(x=left_hi, y=1, xanchor="left", xshift=6, text=f"{left_lo}–{left_hi}% left", showarrow=False,
                                                 font=dict(size=13, color=T.INK))]))
    return fig


def fut_flows() -> go.Figure:
    """Objects added and removed each year; the gap is what stays in orbit."""
    fl = [r for r in data()["flows"] if r["year"] >= 1990]
    fig = go.Figure([
        go.Bar(x=[r["year"] for r in fl], y=[r["added"] for r in fl], name="Added", marker=dict(color=T.MEASURE), hovertemplate="%{x}: +%{y:,} added<extra></extra>"),
        go.Bar(x=[r["year"] for r in fl], y=[r["removed"] for r in fl], name="Re-entered", marker=dict(color="#9aa3ad"), hovertemplate="%{x}: %{y:,} re-entered<extra></extra>"),
        go.Scatter(x=[r["year"] for r in fl], y=[r["net"] for r in fl], name="Net change", mode="lines", line=dict(color=T.INK, width=1.8),
                   hovertemplate="%{x}: net %{y:+,}<extra></extra>"),
    ])
    fig.update_layout(T.layout(barmode="relative", bargap=0.15, showlegend=True, hovermode="x unified", margin=dict(l=8, r=12, t=26, b=8),
                               xaxis=dict(dtick=5), yaxis=dict(title=dict(text="Objects per year"))))
    return _meta(fig, yearAxis="x", yearRange=[fl[0]["year"], fl[-1]["year"]])


def fut_debris3d() -> go.Figure:
    """3D only because orbits really have three dimensions here: perigee, apogee and inclination."""
    deb = data()["debris"]
    key = {"P": "Payload", "R": "Rocket body", "D": "Debris", "U": "Unknown"}
    fig = go.Figure()
    for code in ["D", "R", "P", "U"]:
        rows = [r for r in deb if r["t"] == code]
        t = key[code]
        fig.add_scatter3d(x=[r["p"] for r in rows], y=[r["a"] for r in rows], z=[r["i"] for r in rows], mode="markers", name=t,
                          marker=dict(size=1.8, color=T.TYPE_COLORS[t], opacity=0.75), meta={"type": t},
                          hovertemplate=f"{t}<br>perigee %{{x:,}} km<br>apogee %{{y:,}} km<br>inclination %{{z:.1f}}°<extra></extra>")
    ax = lambda title, log=False: dict(title=dict(text=title, font=dict(size=10, color=T.INK3)), type="log" if log else "linear",
                                       gridcolor=T.GRID, zerolinecolor=T.AXIS, showbackground=False, tickfont=dict(size=9, color=T.INK2))
    fig.update_layout(T.layout(showlegend=True, margin=dict(l=0, r=0, t=26, b=0), uirevision="debris",
                               scene=dict(xaxis=ax("Perigee km", True), yaxis=ax("Apogee km", True), zaxis=ax("Inclination °"),
                                          aspectmode="cube", camera=dict(eye=dict(x=1.25, y=1.1, z=0.55)))))
    return _meta(fig, rotate=True)


def fut_events() -> go.Figure:
    """The ten breakups that made the most debris: still in orbit (debris colour) and already re-entered (grey)."""
    ev = data()["top_debris"][::-1]
    fig = go.Figure([
        go.Bar(y=[e["parent_name"] for e in ev], x=[e["debris_in_orbit"] for e in ev], orientation="h", name="Still in orbit",
               marker=dict(color=T.TYPE_COLORS["Debris"]), customdata=[[e["launch_designator"], e["parent_owner"]] for e in ev],
               hovertemplate="%{y} (%{customdata[1]}, %{customdata[0]})<br>%{x:,} fragments still in orbit<extra></extra>"),
        go.Bar(y=[e["parent_name"] for e in ev], x=[e["debris_pieces"] - e["debris_in_orbit"] for e in ev], orientation="h", name="Re-entered",
               marker=dict(color="#d5d9de"), hovertemplate="%{y}: %{x:,} re-entered<extra></extra>"),
    ])
    fig.update_layout(T.layout(barmode="stack", bargap=0.3, showlegend=True, margin=dict(l=8, r=12, t=26, b=8),
                               xaxis=dict(title=dict(text="Catalogued fragments")), yaxis=dict(tickfont=dict(size=10, color=T.INK))))
    return fig


# ================================================================================================ PAGE 6
# Data reduction (DS 360 Lecture 5): how 70,000 catalogue rows became the patterns on pages 1 to 5.
# The numbers come from the stage 1 notebooks and are re-checked in clean_validate.py; these builders only draw them.

CLUSTER_COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#a3a3a3"]   # same fixed identity order as theme.py


def red_corr() -> go.Figure:
    """Pearson r between the numeric orbit fields. Diverging blue / grey / red, values written in every cell."""
    cm = data()["corr_matrix"]
    names = {"APOGEE": "Apogee", "PERIGEE": "Perigee", "PERIOD": "Period", "INCLINATION": "Inclination",
             "eccentricity": "Eccentricity", "mean_alt_km": "Mean altitude", "launch_year": "Launch year"}
    f = [names.get(x, x) for x in cm["features"]]
    r = cm["r"]
    text = [[f"{v:.2f}" for v in row] for row in r]
    fig = go.Figure(go.Heatmap(z=r, x=f, y=f, zmin=-1, zmax=1, colorscale=T.DIVERGING,
                               text=text, texttemplate="%{text}", textfont=dict(size=10), xgap=2, ygap=2,
                               colorbar=dict(thickness=8, len=0.8, outlinewidth=0, tickfont=dict(size=10, color=T.INK2), title=dict(text="r", side="top")),
                               hovertemplate="%{y} and %{x}<br>Pearson r = %{z:.3f}<extra></extra>"))
    fig.update_layout(T.layout(margin=dict(l=8, r=8, t=8, b=8), xaxis=dict(showgrid=False, tickangle=-35, side="bottom"),
                               yaxis=dict(showgrid=False, autorange="reversed")))
    return fig


def _expected(obs: dict, rows: list, cols: list) -> list:
    tot_r = [sum(obs[r][c] for c in cols) for r in rows]
    tot_c = [sum(obs[r][c] for r in rows) for c in cols]
    n = sum(tot_r)
    return [[tot_r[i] * tot_c[j] / n for j in range(len(cols))] for i in range(len(rows))]


def red_chi() -> go.Figure:
    """Chi-square, object type x orbit zone: cell colour = standardised residual (observed minus expected),
    cell text = observed count. Orange = more than independence predicts, blue = fewer."""
    ch = data()["chi"]
    obs = {k: v for k, v in ch["observed"].items() if sum(v.values()) >= 50}     # 'Unknown' has 7 rows: too few for the test cell
    rows = [t for t in ["Payload", "Rocket body", "Debris"] if t in obs]
    cols = ["LEO", "MEO", "HEO", "GEO"]
    exp = _expected(obs, rows, cols)
    res = [[(obs[r][c] - exp[i][j]) / math.sqrt(exp[i][j]) for j, c in enumerate(cols)] for i, r in enumerate(rows)]
    lim = max(abs(v) for row in res for v in row)
    fig = go.Figure(go.Heatmap(z=res, x=cols, y=rows, zmin=-lim, zmax=lim, colorscale=T.DIVERGING,
                               text=[[f"{obs[r][c]:,}" for c in cols] for r in rows], texttemplate="%{text}", textfont=dict(size=12), xgap=3, ygap=3,
                               customdata=[[round(e) for e in row] for row in exp],
                               colorbar=dict(thickness=8, len=0.8, outlinewidth=0, tickfont=dict(size=10, color=T.INK2),
                                             title=dict(text="residual", side="top", font=dict(size=10))),
                               hovertemplate="%{y} in %{x}<br>observed %{text}, expected %{customdata:,}<br>residual %{z:.1f}<extra></extra>"))
    fig.update_layout(T.layout(margin=dict(l=8, r=8, t=30, b=8), xaxis=dict(showgrid=False, side="top"), yaxis=dict(showgrid=False, autorange="reversed"),
                               annotations=[dict(x=0, y=-0.02, xref="paper", yref="paper", xanchor="left", yanchor="top", showarrow=False,
                                                 text=f"χ² = {ch['chi2']:,.0f} · dof {ch['dof']} · p < 0.001 · V = {ch['cramers_v']:.2f} · n = {ch['n']:,}",
                                                 font=dict(size=11, color=T.INK))]))
    fig.update_layout(margin=dict(b=34))
    return fig


def red_chi_launch() -> go.Figure:
    """Chi-square, mission outcome x launch era, shown as the failure share per era (one measure, one hue)."""
    ch = data()["chi_launch"]
    eras = list(ch["observed"])
    fail = [ch["observed"][e]["Failure"] / (ch["observed"][e]["Failure"] + ch["observed"][e]["Success"]) * 100 for e in eras]
    n = [ch["observed"][e]["Failure"] + ch["observed"][e]["Success"] for e in eras]
    fig = go.Figure(go.Bar(x=eras, y=fail, marker=dict(color=T.WARM, cornerradius=3), text=[f"{v:.1f}%" for v in fail], textposition="outside",
                           cliponaxis=False, customdata=n, hovertemplate="%{x}: %{y:.1f}% of %{customdata:,} launches failed<extra></extra>"))
    fig.update_layout(T.layout(margin=dict(l=8, r=8, t=8, b=34), bargap=0.4, yaxis=dict(title=dict(text="Launches that failed (%)"), rangemode="tozero"),
                               xaxis=dict(showgrid=False),
                               annotations=[dict(x=0, y=-0.1, xref="paper", yref="paper", xanchor="left", yanchor="top", showarrow=False,
                                                 text=f"χ² = {ch['chi2']:,.1f} · dof {ch['dof']} · p < 0.001 · V = {ch['cramers_v']:.2f} · n = {ch['n']:,}",
                                                 font=dict(size=11, color=T.INK))]))
    return fig


def red_hist() -> go.Figure:
    """Numerosity reduction: about 17,000 working satellites in low orbit summarised as 10 km altitude bins,
    stacked by constellation (identity hues in the fixed order)."""
    h = data()["leo_hist"]
    b = h["bins"]
    width = b[1] - b[0]
    mids = [x + width / 2 for x in b]
    tot = [sum(h["counts"][g][i] for g in T.GROUPS) for i in range(len(b))]
    peak = mids[tot.index(max(tot))]
    fig = go.Figure()
    for g in T.GROUPS:
        fig.add_bar(x=mids, y=h["counts"][g], width=width, name=g, marker=dict(color=T.GROUP_COLORS[g], line=dict(width=0)), meta={"group": g},
                    hovertemplate=f"{g}<br>%{{x:,.0f}} km ± {width / 2:.0f}: %{{y:,}} satellites<extra></extra>")
    fig.update_layout(T.layout(barmode="stack", bargap=0, showlegend=True, margin=dict(l=8, r=12, t=26, b=8),
                               xaxis=dict(title=dict(text="Altitude (km)"), showgrid=False, range=[150, 1400]), yaxis=dict(title=dict(text="Satellites per 10 km")),
                               annotations=[dict(x=peak, y=max(tot), text=f"peak at {peak - width / 2:,.0f} to {peak + width / 2:,.0f} km", showarrow=True,
                                                 arrowhead=0, ax=46, ay=-2, xanchor="left", font=dict(size=11, color=T.INK), arrowcolor=T.INK3)]))
    return fig


def red_kmeans() -> go.Figure:
    """Choosing k: elbow (inertia, left axis) and silhouette (right axis). Chosen k marked."""
    oc = data()["orbit_clusters"]
    ks, inertia, sil, k = oc["ks"], oc["inertia"], oc["silhouette"], oc["k"]
    fig = go.Figure()
    fig.add_scatter(x=ks, y=inertia, mode="lines+markers", name="Inertia (elbow)", line=dict(color=T.MEASURE, width=2), marker=dict(size=6),
                    hovertemplate="k = %{x}: inertia %{y:,.0f}<extra></extra>")
    fig.add_scatter(x=ks, y=sil, mode="lines+markers", name="Silhouette", yaxis="y2", line=dict(color=T.WARM, width=2, dash="dot"), marker=dict(size=6),
                    hovertemplate="k = %{x}: silhouette %{y:.3f}<extra></extra>")
    shape, ann = T.year_marker(k, f"chosen k = {k}")
    fig.update_layout(T.layout(showlegend=True, margin=dict(l=8, r=8, t=26, b=8), shapes=[shape], annotations=[ann],
                               xaxis=dict(title=dict(text="Number of clusters k"), dtick=1, showgrid=False),
                               yaxis=dict(title=dict(text="Inertia"), rangemode="tozero"),
                               yaxis2=dict(T.AXIS_STYLE, overlaying="y", side="right", showgrid=False, range=[0, 1], tickvals=[0, 0.25, 0.5, 0.75, 1],
                                           title=dict(text="Silhouette", font=dict(size=11, color=T.INK3)))))
    return fig


def red_pca() -> go.Figure:
    """Dimensionality reduction: six orbit fields projected on three principal components, coloured by K-means cluster.
    3D is justified: each axis is a real component and together they keep most of the variance."""
    p = data()["pca3"]
    ev = p["explained_variance"]
    def regime(alt):
        return "Low orbit" if alt < 2000 else ("Geostationary" if 34000 < alt < 37000 else "Medium and transfer orbits")
    names = {c["cluster"]: f"{regime(c['median_alt_km'])} ({c['n']:,}, median {c['median_alt_km']:,.0f} km)" for c in p["clusters"]}
    fig = go.Figure()
    for c in sorted(names):
        pts = [q for q in p["points"] if q["c"] == c]
        fig.add_scatter3d(x=[q["x"] for q in pts], y=[q["y"] for q in pts], z=[q["z"] for q in pts], mode="markers", name=names[c],
                          marker=dict(size=2, color=CLUSTER_COLORS[c], opacity=0.75),
                          hovertemplate=f"{names[c]}<br>PC1 %{{x:.2f}} · PC2 %{{y:.2f}} · PC3 %{{z:.2f}}<extra></extra>")
    ax = lambda t: dict(title=dict(text=t, font=dict(size=10, color=T.INK3)), gridcolor=T.GRID, zerolinecolor=T.AXIS, showbackground=False,
                        tickfont=dict(size=9, color=T.INK2))
    fig.update_layout(T.layout(showlegend=True, margin=dict(l=0, r=0, t=26, b=0), uirevision="pca",
                               scene=dict(xaxis=ax(f"PC1 ({ev[0] * 100:.0f}%)"), yaxis=ax(f"PC2 ({ev[1] * 100:.0f}%)"), zaxis=ax(f"PC3 ({ev[2] * 100:.0f}%)"),
                                          aspectmode="cube", camera=dict(eye=dict(x=1.4, y=1.2, z=0.6)))))
    return _meta(fig, rotate=True)


def red_dendro() -> go.Figure:
    """Hierarchical clustering of countries (Ward linkage), drawn from the truncated tree. The dashed line is the cut
    that gives the chosen number of groups; the leaf holding Pakistan is green."""
    cc = data()["country_clusters"]
    names = {p["cluster"]: p["name"] for p in cc["profiles"]}
    xs, ys, leaves = [], [], []

    def walk(node):
        """Returns (x, height) of the node and records the U-shaped links."""
        if "children" not in node:
            x = len(leaves) * 10 + 5
            leaves.append((x, node))
            return x, node["height"]
        pos = [walk(ch) for ch in node["children"]]
        h = node["height"]
        for (x, y) in pos:
            xs.extend([x, x, None]); ys.extend([y, h, None])
        xs.extend([pos[0][0], pos[-1][0], None]); ys.extend([h, h, None])
        return sum(p[0] for p in pos) / len(pos), h

    walk(cc["tree"])
    fig = go.Figure()
    fig.add_scatter(x=xs, y=ys, mode="lines", line=dict(color=T.INK3, width=1.2), hoverinfo="skip", name="links", showlegend=False)
    for c in sorted(names):
        lv = [(x, n) for x, n in leaves if n.get("cluster") == c]
        fig.add_scatter(x=[x for x, _ in lv], y=[0] * len(lv), mode="markers", name=names[c],
                        marker=dict(size=[6 + min(n.get("size", 1), 30) / 2 for _, n in lv], color=CLUSTER_COLORS[c], line=dict(color="#fff", width=1)),
                        text=[f"{n.get('label', '')}<br>e.g. {', '.join(n.get('examples', [])[:4])}" for _, n in lv],
                        hovertemplate=f"{names[c]}<br>%{{text}}<extra></extra>")
    pk = [(x, n) for x, n in leaves if n.get("has_pak")]
    if pk:
        fig.add_scatter(x=[pk[0][0]], y=[0], mode="markers+text", name="Pakistan", text=["Pakistan"], textposition="top center",
                        textfont=dict(color=T.PAKISTAN, size=11), marker=dict(size=12, color="rgba(0,0,0,0)", line=dict(color=T.PAKISTAN, width=2.5)),
                        hoverinfo="skip", showlegend=False)
    cut = cc["cut_height"]
    fig.update_layout(T.layout(showlegend=True, margin=dict(l=8, r=8, t=26, b=30),
                               xaxis=dict(visible=False, range=[-5, len(leaves) * 10 + 5]),
                               yaxis=dict(title=dict(text="Ward distance"), rangemode="tozero"),
                               shapes=[dict(type="line", xref="paper", x0=0, x1=1, y0=cut, y1=cut, line=dict(color=T.WARM, width=1.4, dash="dash"))],
                               annotations=[dict(xref="paper", x=1, y=cut, text=f"cut → {cc['k']} groups", showarrow=False, xanchor="right", yanchor="bottom",
                                                 font=dict(size=11, color=T.WARM))]))
    return fig


def red_parallel() -> go.Figure:
    """Parallel coordinates of countries (Lecture 12): one line per country, coloured by its hierarchical cluster.
    Plotly's parcoords supports brushing: drag along an axis to keep a range and fade the rest."""
    d = data()
    cc = d["country_clusters"]
    names = {int(p["cluster"]): p["name"] for p in cc["profiles"]}
    inc = {g: i + 1 for i, g in enumerate(T.INCOME_ORDER)}
    rows = [c for c in d["countries"] if c.get("cluster") is not None and c["internet_pct"] is not None and c["income"] in inc]
    k = len(names)
    scale = []
    for i in range(k):
        scale += [[i / k, CLUSTER_COLORS[i]], [(i + 1) / k, CLUSTER_COLORS[i]]]
    lg = lambda v: math.log10(v + 1)
    ticks = [0, 1, 10, 100, 1000, 10000]
    fig = go.Figure(go.Parcoords(
        line=dict(color=[int(c["cluster"]) for c in rows], colorscale=scale, cmin=-0.5, cmax=k - 0.5, showscale=False),
        labelfont=dict(size=12, color=T.INK), tickfont=dict(size=10, color=T.INK2), rangefont=dict(size=1, color="rgba(0,0,0,0)"),
        dimensions=[
            dict(label="Group", values=[int(c["cluster"]) for c in rows], tickvals=list(range(k)), ticktext=[names[i] for i in range(k)]),
            dict(label="% online", values=[c["internet_pct"] for c in rows], range=[0, 100]),
            dict(label="Income group", values=[inc[c["income"]] for c in rows], tickvals=[1, 2, 3, 4], ticktext=["Low", "Lower middle", "Upper middle", "High"]),
            dict(label="Cable landings", values=[lg(c["landing_points"]) for c in rows], tickvals=[lg(t) for t in ticks[:4]], ticktext=[str(t) for t in ticks[:4]]),
            dict(label="Payloads launched", values=[lg(c["payloads_ever"]) for c in rows], tickvals=[lg(t) for t in ticks], ticktext=[f"{t:,}" for t in ticks]),
        ]))
    pk = next((c for c in rows if c["iso3"] == "PAK"), None)
    note = (f"Pakistan: {pk['internet_pct']:.0f}% online, {pk['income'].lower()}, {pk['landing_points']} cable landing{'s' if pk['landing_points'] != 1 else ''}, "
            f"{pk['payloads_ever']} payloads → {names[int(pk['cluster'])].lower()}") if pk else ""
    fig.update_layout(T.layout(margin=dict(l=200, r=60, t=40, b=28),
                               annotations=[dict(x=0, y=-0.08, xref="paper", yref="paper", xanchor="left", yanchor="top", showarrow=False,
                                                 text=note, font=dict(size=11, color=T.PAKISTAN))]))
    return fig


def atm_sites() -> go.Figure:
    """Where rockets launch from: bubble area = launches, colour = failure rate (one warm hue, light to dark)."""
    s = sorted(data()["sites"], key=lambda r: -r["launches"])
    fig = go.Figure(go.Scattergeo(lon=[r["lon"] for r in s], lat=[r["lat"] for r in s], mode="markers",
                                  marker=dict(size=[max(5, math.sqrt(r["launches"]) * 1.1) for r in s], sizemode="diameter",
                                              color=[r["failure_rate_%"] for r in s], cmin=0, cmax=30,
                                              colorscale=[[0, "#fde3d3"], [0.5, "#f47230"], [1, "#8a3200"]], line=dict(color="#ffffff", width=0.8), opacity=0.9,
                                              colorbar=dict(title=dict(text="% failed", side="top", font=dict(size=10, color=T.INK3)), orientation="h", thickness=8,
                                                            len=0.3, x=0.01, xanchor="left", y=0.02, yanchor="bottom", tickfont=dict(size=10, color=T.INK2), outlinewidth=0)),
                                  text=[f"{r['site_key']} ({r['country']})<br>{r['launches']:,} launches, {r['failure_rate_%']}% failed<br>{r['first_year']} to {r['last_year']}" for r in s],
                                  hovertemplate="%{text}<extra></extra>"))
    fig.update_layout(T.layout(margin=dict(l=0, r=0, t=0, b=0), uirevision="sites",
                               geo=dict(projection=dict(type="natural earth"), showframe=False, bgcolor="rgba(0,0,0,0)", showcoastlines=True,
                                        coastlinecolor="#c2c2c2", coastlinewidth=0.5, showland=True, landcolor="#f1f2f4", showocean=True,
                                        oceancolor="#ffffff", showcountries=False, lataxis=dict(range=[-56, 82]))))
    return fig


# ------------------------------------------------------------------------------------------------ registry
FIGURES = {
    "space_globe": space_globe, "space_composition": space_composition, "space_growth": space_growth,
    "space_shells": space_shells, "space_owners": space_owners,
    "pk_live": pk_live, "pk_timeline": pk_timeline, "pk_hourly": pk_hourly, "pk_peers": pk_peers,
    "con_map": con_map, "con_traffic": con_traffic, "con_landing": con_landing, "con_scatter": con_scatter,
    "atm_reentries": atm_reentries, "atm_al2o3": atm_al2o3, "atm_starlink_share": atm_starlink_share, "atm_cumulative": atm_cumulative,
    "fut_scenarios": fut_scenarios, "fut_capacity": fut_capacity, "fut_flows": fut_flows, "fut_debris3d": fut_debris3d, "fut_events": fut_events,
    "atm_sites": atm_sites,
    "red_pca": red_pca, "red_corr": red_corr, "red_chi": red_chi, "red_chi_launch": red_chi_launch, "red_hist": red_hist,
    "red_kmeans": red_kmeans, "red_dendro": red_dendro, "red_parallel": red_parallel,
}


def _zero_baseline(fig: go.Figure) -> go.Figure:
    """Course rule (Lectures 2a and 7): length encodes magnitude only if the bar starts at zero, so every bar and area
    axis is forced to include zero. Log axes and axes that already start at zero are left alone."""
    lay = fig.layout
    axes = set()
    for t in fig.data:
        if t.type == "bar":
            horiz = t.orientation == "h"
            axes.add(("x" if horiz else "y") + ((t.xaxis or "x")[1:] if horiz else (t.yaxis or "y")[1:]))
        elif t.type == "scatter" and t.fill in ("tozeroy", "tonexty", "toself"):
            axes.add("y" + (t.yaxis or "y")[1:])
    for a in axes:
        name = ("xaxis" if a[0] == "x" else "yaxis") + a[1:]
        ax = lay[name]
        if ax.type == "log":
            continue
        if ax.range is not None and ax.range[0] is not None and ax.range[0] > 0:
            ax.range = [0, ax.range[1]]
        if ax.range is None:
            ax.rangemode = "tozero"
    return fig


def build(fid: str) -> go.Figure:
    return _zero_baseline(FIGURES[fid]())
