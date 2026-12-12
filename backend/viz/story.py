"""
story.py · the narrative layer. One page per research question, in the order of the story:

  1 How are satellites in space?          what is up there, how fast it grew, where it sits, who owns it
  2 What is Pakistan's contribution?      Pakistan's own fleet, and the foreign fleet over Pakistan
  3 Satellites or cables?                 how the world is actually connected
  4 Impact on the atmosphere              what burns up on the way down
  5 Can we safely send more?              where the numbers are heading, and the limits

Every number in a headline, KPI or takeaway is computed here from the processed data,
so text and charts can never disagree.
"""
from __future__ import annotations

from .design import design_for
from .figures import data, fleet, pakistan_reference


def _n(x: float, d: int = 0) -> str:
    return f"{x:,.{d}f}"


FOCUS = {
    "space": {"kpis": ["Objects in orbit", "Working satellites", "Launched since 2020"],
              "visuals": ["space_globe", "space_growth", "space_shells"],
              "subtitles": {"space_globe": "Positions computed in real time · drag to rotate",
                            "space_growth": "Objects in orbit each year · press Play",
                            "space_shells": "Working satellites per 25 km of altitude · press Play"}},
    "pakistan": {"kpis": ["Working Pakistani satellites", "Launched since 2025", "Overhead at any moment"],
                 "visuals": ["pk_live", "pk_timeline", "pk_peers"],
                 "subtitles": {"pk_live": "Where Pakistan's satellites are now, and their next orbit",
                               "pk_timeline": "Every Pakistani satellite by launch date · filled = working today",
                               "pk_peers": "Payloads ever launched"}},
    "connected": {"kpis": ["Traffic through cables", "Submarine cables", "Pakistan online"],
                  "visuals": ["con_map", "con_landing", "con_scatter"],
                  "subtitles": {"con_map": "Share of people online, with every submarine cable",
                                "con_landing": "% online, by number of cable landing points",
                                "con_scatter": "Each dot is a country · colour = income group"}},
    "atmosphere": {"kpis": ["Re-entries in 2025", "Alumina in 2025", "Starlink re-entries 2025"],
                   "visuals": ["atm_reentries", "atm_al2o3", "atm_starlink_share"],
                   "subtitles": {"atm_reentries": "Objects burning up each year, by type · press Play",
                                 "atm_al2o3": "Aluminium oxide per year · band = low to high estimate",
                                 "atm_starlink_share": "Starlink share of payload re-entries"}},
    "future": {"kpis": ["2041, current pace", "Safe capacity lost by 2100", "Added vs removed, 2025"],
               "visuals": ["fut_scenarios", "fut_capacity", "fut_events"],
               "subtitles": {"fut_scenarios": "Objects in orbit under three launch paces · press Play",
                             "fut_capacity": "Safe capacity left in 2100 under high emissions",
                             "fut_events": "Fragments from the ten worst breakups"},
               "takeaway": "To launch more safely: de-orbit satellites within five years, remove the worst debris, and keep constellations out of each other's shells."},
    "reduction": {"kpis": ["Variance kept by 3 PCs", "Redundant field pairs", "Chi-square, type × zone"],
                  "visuals": ["red_pca", "red_corr", "red_chi"],
                  "subtitles": {"red_pca": "Six orbit fields reduced to three components · colour = K-means cluster · drag to rotate",
                                "red_corr": "Pearson r between orbit fields",
                                "red_chi": "Observed counts · colour = more (orange) or fewer (blue) than expected"}},
}


def build_story() -> dict:
    d, f = data(), fleet()
    k = d["kpis"]
    pop = d["population"][-1]
    fs = d["fleet_summary"]
    working = fs["active"]
    since_2020 = sum(1 for y in f["ly"] if y >= 2020) / len(f["ly"]) * 100
    sb = d["shells_by_year"]
    last = sb["frames"][-1]
    tot = [sum(last["counts"][g][i] for g in sb["groups"]) for i in range(len(sb["bins"]))]
    busiest = sb["bins"][tot.index(max(tot))]

    ref = pakistan_reference()
    pk_active = len(d["pk_sats"])
    foreign_over = fs["over_pk_track"] - sum(1 for s in d["pk_sats"] if s["track"])
    al20 = next(r for r in d["al2o3"] if r["year"] == 2020)
    top10_share = sum(e["debris_in_orbit"] for e in d["top_debris"]) / pop["Debris"] * 100
    us = next(o for o in d["owners"] if o["OWNER"] == "US")
    us_share = us["payloads_in_orbit"] / pop["Payload"] * 100
    pk_hours = d["pk_hours"]
    pk_avg = sum(h["inside_avg"] for h in pk_hours) / len(pk_hours)
    pk_vis = sum(h["visible_avg"] for h in pk_hours) / len(pk_hours)
    recent = [r for r in ref if r["launch_date"] >= "2025-01-01"]
    pkc = next(c for c in d["countries"] if c["iso3"] == "PAK")
    india = next(c for c in d["countries"] if c["iso3"] == "IND")

    lp_countries = sum(1 for c in d["countries"] if c["landing_points"] > 0)
    no_lp = len(d["countries"]) - lp_countries
    lg = {g["group"]: g for g in d["landing_groups"]}
    lg_none = next(g for name, g in lg.items() if name.startswith("None"))
    lg_top = d["landing_groups"][-1]

    re25 = next(r for r in d["reentries"] if r["year"] == 2025)
    al = {r["year"]: r for r in d["al2o3"]}
    al25 = al[2025]
    cum_mid = sum(r["al2o3_mid_t"] for r in d["al2o3"] if r["year"] >= 2000)
    cum_lo = sum(r["al2o3_low_t"] for r in d["al2o3"] if r["year"] >= 2000)
    cum_hi = sum(r["al2o3_high_t"] for r in d["al2o3"] if r["year"] >= 2000)
    sl_share = al25["starlink_reentries"] / al25["payload_reentries"] * 100

    top_site = max(d["sites"], key=lambda r: r["launches"])

    cm = d["corr_matrix"]
    redundant = [(cm["features"][i], cm["features"][j], cm["r"][i][j]) for i in range(len(cm["r"])) for j in range(i + 1, len(cm["r"]))
                 if abs(cm["r"][i][j]) >= 0.9]
    pca_ev = sum(d["pca3"]["explained_variance"]) * 100
    oc, ccl, chi = d["orbit_clusters"], d["country_clusters"], d["chi"]
    pk_group = next(p["name"] for p in ccl["profiles"] if str(p["cluster"]) == str(ccl["pakistan_cluster"]))
    big = max(oc["profiles"], key=lambda p: p["n"])

    sc = {s["key"]: s for s in d["scenarios"]["scenarios"]}
    cap = d["climate"]["capacity_reduction_2100_%"]
    fl25 = next(r for r in d["flows"] if r["year"] == 2025)
    fy = d["top_debris"][0]

    pages = [
        {
            "id": "space", "n": 1, "tab": "Satellites in space",
            "question": "How are satellites in space?",
            "headline": f"{_n(pop['total'])} objects circle Earth, and {since_2020:.0f}% of today's working satellites went up after 2020",
            "takeaway": f"Orbit used to fill slowly and mostly with junk. Since 2019 megaconstellations have changed the shape of the curve: "
                        f"payloads are now {pop['Payload'] / pop['total'] * 100:.0f}% of everything up there, packed into a few narrow altitude bands.",
            "kpis": [
                {"label": "Objects in orbit", "value": _n(pop["total"]), "note": f"SATCAT, {k['as_of']}"},
                {"label": "Working satellites", "value": _n(working), "note": "cleaned GP element sets"},
                {"label": "Launched since 2020", "value": f"{since_2020:.0f}%", "note": "of working satellites"},
                {"label": "Debris pieces", "value": _n(pop["Debris"]), "note": f"{pop['Debris'] / pop['total'] * 100:.1f}% of all objects"},
                {"label": "Starlink", "value": _n(k["starlink_in_orbit"]), "note": f"{k['starlink_share_of_payloads_%']}% of payloads"},
            ],
            "visuals": [
                {"id": "space_globe", "area": "hero", "title": "Every working satellite, live",
                 "subtitle": "Positions computed every moment with SGP4 from the cleaned element sets · drag to rotate", "source": "CelesTrak GP"},
                {"id": "space_composition", "area": "a", "title": f"Payloads are {pop['Payload'] / pop['total'] * 100:.0f}% of what is up there; debris is {pop['Debris'] / pop['total'] * 100:.0f}%",
                 "subtitle": "Objects in orbit by type, today", "source": "CelesTrak SATCAT"},
                {"id": "space_growth", "area": "b", "title": "Growth was slow for 60 years, then turned sharply after 2019",
                 "subtitle": "Objects in orbit at the end of each year · press Play", "source": "CelesTrak SATCAT"},
                {"id": "space_shells", "area": "c", "title": f"The {busiest} to {busiest + 25} km band is the most crowded",
                 "subtitle": "Working satellites per 25 km of altitude, by launch year · press Play", "source": "CelesTrak SATCAT and GP"},
                {"id": "space_owners", "area": "d", "title": f"The United States owns {us_share:.0f}% of payloads in orbit",
                 "subtitle": "Payloads in orbit, ten largest owners", "source": "CelesTrak SATCAT"},
            ],
        },
        {
            "id": "pakistan", "n": 2, "tab": "Pakistan",
            "question": "What is Pakistan's contribution?",
            "headline": f"Pakistan runs {pk_active} working satellites, while {_n(foreign_over)} foreign ones cross its sky every day",
            "takeaway": f"Pakistan's own fleet is small but growing fast: {len(recent)} launches since January 2025, including PAUSAT-1, built at Air University. "
                        f"Above the country, though, about {pk_avg:.0f} foreign satellites are overhead at any moment, most of them Starlink.",
            "kpis": [
                {"label": "Working Pakistani satellites", "value": str(pk_active), "note": "in the active element sets", "tone": "pakistan"},
                {"label": "Launched since 1990", "value": str(len(ref)), "note": f"{pkc['payloads_ever']} under Pakistan's catalogue owner code", "tone": "pakistan"},
                {"label": "Launched since 2025", "value": str(len(recent)), "note": "in 16 months", "tone": "pakistan"},
                {"label": "Foreign satellites crossing", "value": _n(foreign_over), "note": f"per day, {fs['over_pk_track'] / working * 100:.0f}% of the working fleet crosses"},
                {"label": "Overhead at any moment", "value": f"{pk_avg:.1f}", "note": f"{pk_vis:.0f} above 10° from Islamabad"},
            ],
            "visuals": [
                {"id": "pk_live", "area": "hero", "title": "Pakistan's satellites, live",
                 "subtitle": "Current positions and the next 100 minutes of each ground track (SGP4)", "source": "CelesTrak GP"},
                {"id": "pk_timeline", "area": "a", "title": "From one satellite in 1990 to a burst of launches since 2025",
                 "subtitle": "Every Pakistani satellite by launch date and role · filled = working today", "source": "KeepTrack, SUPARCO, nanosats.eu"},
                {"id": "pk_peers", "area": "b", "title": f"Pakistan has launched {pkc['payloads_ever']}; India has launched {india['payloads_ever']}",
                 "subtitle": "Payloads ever launched, counted the same way for every country (SATCAT owner code)", "source": "CelesTrak SATCAT"},
                {"id": "pk_hourly", "area": "c", "title": f"About {pk_avg:.0f} satellites are over Pakistan at any hour",
                 "subtitle": "Average count with the ground point inside the border, 24 h SGP4 run at 20 s steps", "source": "CelesTrak GP, Natural Earth"},
                {"id": "pk_table", "area": "d", "title": "The working fleet",
                 "subtitle": "Orbit from the cleaned element sets · over Pakistan = crossed the border in 24 h", "source": "CelesTrak GP"},
            ],
        },
        {
            "id": "connected", "n": 3, "tab": "Satellites or cables",
            "question": "Is the world connected through satellites or cables?",
            "headline": "Cables carry about 99% of international internet traffic; satellites reach the places cables cannot",
            "takeaway": f"{_n(d['cables']['n'])} submarine cables land in {lp_countries} countries. Countries with more landings are more online "
                        f"(median {lg_top['median']:.0f}% against {lg_none['median']:.0f}% with none), while launching satellites tracks internet use "
                        f"only loosely (r = {d['corr']['pearson_r']:.2f}). Satellites matter most for the {no_lp} places without a cable.",
            "kpis": [
                {"label": "Submarine cables", "value": _n(d["cables"]["n"]), "note": "TeleGeography"},
                {"label": "Landing points", "value": _n(len(d["landing_points"])), "note": f"in {lp_countries} countries"},
                {"label": "Traffic through cables", "value": "≈ 99%", "note": "of international traffic, UN News 2026"},
                {"label": "Without a cable landing", "value": str(no_lp), "note": "countries and territories"},
                {"label": "Pakistan online", "value": f"{pkc['internet_pct']:.1f}%", "note": f"{pkc['landing_points']} landing points, Karachi", "tone": "pakistan"},
            ],
            "visuals": [
                {"id": "con_map", "area": "hero", "title": "The internet runs along the sea floor",
                 "subtitle": "Share of people online, with every submarine cable route and landing point", "source": "World Bank, TeleGeography"},
                {"id": "con_traffic", "area": "a", "title": "Cables, not satellites, carry the world's traffic",
                 "subtitle": "Share of international internet traffic", "source": "UN News (2026)"},
                {"id": "con_landing", "area": "b", "title": "More cable landings, more people online",
                 "subtitle": "Internet use by number of landing points · box = middle half of countries", "source": "World Bank, TeleGeography"},
                {"id": "con_scatter", "area": "c", "title": "Launching satellites tracks internet use only loosely",
                 "subtitle": "Each dot is a country · colour = income group", "source": "World Bank, CelesTrak SATCAT"},
            ],
        },
        {
            "id": "atmosphere", "n": 4, "tab": "Atmosphere",
            "question": "What is their impact on the atmosphere?",
            "headline": f"Re-entries reached {_n(re25['total'])} in 2025, leaving roughly {al25['al2o3_mid_t']:.0f} tonnes of alumina in the upper air",
            "takeaway": f"Satellites burn up on the way down, and aluminium in their bodies turns to aluminium oxide that can stay high in the atmosphere. "
                        f"Starlink alone was {sl_share:.0f}% of payload re-entries in 2025. The amounts are estimates with wide ranges: SATCAT has no mass, "
                        f"so each satellite type gets a published mass range.",
            "kpis": [
                {"label": "Re-entries in 2025", "value": _n(re25["total"]), "note": f"{_n(re25['Payload'])} of them payloads"},
                {"label": "Starlink re-entries 2025", "value": _n(al25["starlink_reentries"]), "note": f"{sl_share:.0f}% of payload re-entries"},
                {"label": "Alumina in 2025", "value": f"≈ {al25['al2o3_mid_t']:.0f} t", "note": f"range {al25['al2o3_low_t']:.0f} to {al25['al2o3_high_t']:.0f} t"},
                {"label": "Alumina since 2000", "value": f"≈ {_n(cum_mid)} t", "note": f"range {_n(cum_lo)} to {_n(cum_hi)} t"},
                {"label": "Factor used", "value": "0.12 kg/kg", "note": "30 kg per 250 kg satellite, Ferreira et al. 2024"},
            ],
            "visuals": [
                {"id": "atm_reentries", "area": "hero", "title": "What goes up now comes down in record numbers",
                 "subtitle": "Objects re-entering each year, by type · press Play", "source": "CelesTrak SATCAT decay dates"},
                {"id": "atm_al2o3", "area": "a", "title": f"Alumina from re-entries rose about {al25['al2o3_mid_t'] / al20['al2o3_mid_t']:.0f} times in five years",
                 "subtitle": "Aluminium oxide per year · band = published low to high range", "source": "SATCAT, Ferreira et al. 2024"},
                {"id": "atm_starlink_share", "area": "b", "title": "Starlink is now most of what burns up",
                 "subtitle": "Starlink share of payload re-entries", "source": "CelesTrak SATCAT"},
                {"id": "atm_cumulative", "area": "c", "title": "The total keeps adding up",
                 "subtitle": "Aluminium oxide since 2000, running total", "source": "SATCAT, Ferreira et al. 2024"},
                {"id": "atm_sites", "area": "d", "title": f"{top_site['site_key']} launched the most rockets; failure rates differ by site",
                 "subtitle": "Every launch site to 2020 · bubble = launches · colour = share that failed", "source": "Kaggle, All Space Missions from 1957"},
            ],
        },
        {
            "id": "future", "n": 5, "tab": "The future",
            "question": "How safely can we send more satellites in the future?",
            "headline": f"At today's pace orbit holds about {_n(sc['current']['mid'][-1])} objects by 2041, while warming could cut safe space by {cap['low']} to {cap['high']}%",
            "takeaway": f"Every year now adds far more than it removes (+{_n(fl25['added'])} against {_n(-fl25['removed'])} in 2025). "
                        f"Old breakups such as the {fy['parent_name'].title()} test still leave {_n(fy['debris_in_orbit'])} fragments up there, and a warming "
                        f"climate thins the upper air that drags debris down. Launching more safely needs disposal at end of life, debris removal and shell limits.",
            "kpis": [
                {"label": "2041, slow pace", "value": _n(sc["slow"]["mid"][-1]), "note": f"range {_n(sc['slow']['low'][-1])} to {_n(sc['slow']['high'][-1])}"},
                {"label": "2041, current pace", "value": _n(sc["current"]["mid"][-1]), "note": f"range {_n(sc['current']['low'][-1])} to {_n(sc['current']['high'][-1])}"},
                {"label": "2041, fast pace", "value": _n(sc["fast"]["mid"][-1]), "note": f"range {_n(sc['fast']['low'][-1])} to {_n(sc['fast']['high'][-1])}"},
                {"label": "Safe capacity lost by 2100", "value": f"{cap['low']}–{cap['high']}%", "note": "200 to 1,000 km, MIT 2025"},
                {"label": "Added vs removed, 2025", "value": f"+{_n(fl25['net'])}", "note": f"{_n(fl25['added'])} in, {_n(-fl25['removed'])} out"},
            ],
            "visuals": [
                {"id": "fut_scenarios", "area": "hero", "title": "Three launch paths to 2041",
                 "subtitle": "Stock and flow model · band = lowest to highest yearly exit rate seen 2021 to 2025 · press Play", "source": "CelesTrak SATCAT, own model"},
                {"id": "fut_capacity", "area": "a", "title": "Warming could shrink safe capacity to a third or a half",
                 "subtitle": "Share of today's safe capacity left in 2100 under high emissions", "source": "Parker and Linares (2025), MIT"},
                {"id": "fut_flows", "area": "b", "title": "Launches now outrun re-entries by thousands a year",
                 "subtitle": "Objects added and re-entered each year", "source": "CelesTrak SATCAT"},
                {"id": "fut_debris3d", "area": "c", "title": "Debris already fills the busiest orbits",
                 "subtitle": "10,000 objects sampled by type · perigee, apogee, inclination · drag to rotate", "source": "CelesTrak SATCAT"},
                {"id": "fut_events", "area": "d", "title": f"Ten breakups left {top10_share:.0f}% of today's debris",
                 "subtitle": "Catalogued fragments from each event", "source": "CelesTrak SATCAT"},
            ],
            "actions": [
                {"title": "Dispose at end of life", "text": "De-orbit within five years of mission end, not 25."},
                {"title": "Remove the worst debris", "text": "A few large dead objects drive most collision risk."},
                {"title": "Coordinate the shells", "text": "Share orbit data so constellations avoid the same bands."},
                {"title": "Count the air too", "text": "Plan capacity for a thinner, re-entry polluted upper air."},
            ],
        },
    ]
    pages.append({
        "id": "reduction", "n": 6, "tab": "Data reduction", "label": "Analysis · Lecture 5",
        "question": "How did we reduce 70,000 records to patterns we can see?",
        "headline": f"Three components keep {pca_ev:.0f}% of what six orbit fields say, so the charts can show less without losing meaning",
        "takeaway": f"Following Lecture 5: correlation found redundant fields ({len(redundant)} pairs with |r| ≥ 0.9, so one of each pair was dropped), "
                    f"chi-square showed object type and orbit zone are related (V = {chi['cramers_v']:.2f}), histograms and aggregation turned rows into "
                    f"yearly and per-band counts, and clustering grouped orbits and countries. Pakistan falls in the \"{pk_group}\" country group.",
        "kpis": [
            {"label": "Variance kept by 3 PCs", "value": f"{pca_ev:.0f}%", "note": "dimensionality reduction (PCA)"},
            {"label": "Redundant field pairs", "value": str(len(redundant)), "note": "Pearson |r| ≥ 0.9"},
            {"label": "Chi-square, type × zone", "value": f"{chi['chi2']:,.0f}", "note": f"dof {chi['dof']}, p < 0.001, V = {chi['cramers_v']:.2f}"},
            {"label": "Orbit-shape clusters (K-means)", "value": str(oc["k"]), "note": f"largest: {big['name'].lower()}, {big['share'] * 100:.0f}%"},
            {"label": "Country groups (Ward)", "value": str(ccl["k"]), "note": f"Pakistan: {pk_group.lower()}", "tone": "pakistan"},
        ],
        "visuals": [
            {"id": "red_pca", "area": "hero", "title": f"Three components keep {pca_ev:.0f}% of what six orbit fields say",
             "subtitle": f"Lecture 5 · dimensionality reduction: PCA on {d['pca3']['clusters'][0]['n'] + d['pca3']['clusters'][1]['n'] + d['pca3']['clusters'][2]['n']:,} objects in orbit, 5,000 shown · colour = K-means (k = 3) · drag to rotate",
             "source": "CelesTrak SATCAT, scikit-learn"},
            {"id": "red_corr", "area": "a", "title": "Apogee, period and mean altitude carry the same information",
             "subtitle": "Lecture 5 · redundancy: Pearson r between numeric fields", "source": "CelesTrak SATCAT, pandas"},
            {"id": "red_chi", "area": "e", "title": "Debris and rocket bodies sit in different zones than payloads",
             "subtitle": "Lecture 5 · chi-square test: cell = observed count, colour = observed minus expected", "source": "CelesTrak SATCAT, SciPy"},
            {"id": "red_kmeans", "area": "b", "title": f"On orbit shape alone, the elbow bends at k = {oc['k']}",
             "subtitle": f"Lecture 5 · K-means on altitude, inclination, eccentricity ({oc['n']:,} sampled): inertia and silhouette for k = 2 to 10", "source": "CelesTrak SATCAT, scikit-learn"},
            {"id": "red_dendro", "area": "c", "title": f"Countries fall into {ccl['k']} connection groups",
             "subtitle": "Lecture 5 · hierarchical clustering: Ward linkage on internet use, income, cables and satellites", "source": "World Bank, TeleGeography, SATCAT, SciPy"},
            {"id": "red_hist", "area": "d", "title": "A histogram turns thousands of orbits into one shape",
             "subtitle": "Lecture 5 · numerosity reduction: low orbit objects in 10 km altitude bins", "source": "CelesTrak SATCAT"},
            {"id": "red_chi_launch", "area": "f", "title": "Launches fail far less often than they used to",
             "subtitle": "Lecture 5 · chi-square test: mission outcome by launch era", "source": "Kaggle, All Space Missions from 1957, SciPy"},
            {"id": "red_parallel", "area": "g", "title": "Internet use, income and cables move together; satellites set a few countries apart",
             "subtitle": "Lecture 12 · parallel coordinates: one line per country, coloured by its group · drag along an axis to brush",
             "source": "World Bank, TeleGeography, CelesTrak SATCAT"},
        ],
    })
    methods = {
        "id": "methods", "n": 7, "tab": "Methods",
        "question": "How we know",
        "headline": "Every number comes from a Python pipeline that checks itself",
        "takeaway": "Stage 1 notebooks download and clean the raw sources. Stage 2 audits every table and re-derives orbits with SGP4. "
                    "Stage 3 builds every chart in Python; this dashboard only draws them.",
        "pipeline": [
            {"step": "Collect", "text": "CelesTrak SATCAT and GP, TeleGeography cables, World Bank internet use, Kaggle launches", "where": "notebooks 01 to 03"},
            {"step": "Clean", "text": "Types, duplicates, physical range rules, name standardisation, missing internet years set to missing, not zero", "where": "notebooks 01 to 05"},
            {"step": "Validate", "text": "49 checks: SGP4 propagation, Kepler cross-check, stock and flow identities, chi-square recomputed", "where": "backend/pipeline/clean_validate.py"},
            {"step": "Visualise", "text": "Every chart built with Plotly in Python, colours and order fixed in one theme", "where": "backend/viz/figures.py"},
            {"step": "Serve", "text": "FastAPI returns figures, KPIs and story text as JSON; Next.js and React lay them out", "where": "backend/api, app/"},
        ],
        "sources": [
            {"name": "CelesTrak SATCAT", "use": "every catalogued object: type, owner, launch, decay, orbit"},
            {"name": "CelesTrak GP element sets", "use": "working satellites, live positions with SGP4"},
            {"name": "TeleGeography Submarine Cable Map", "use": "cable routes and landing points"},
            {"name": "World Bank IT.NET.USER.ZS", "use": "share of people using the internet"},
            {"name": "Kaggle, All Space Missions from 1957", "use": "launch outcomes and sites, to August 2020"},
            {"name": "Ferreira et al. (2024), AGU", "use": "aluminium oxide per kilogram re-entering"},
            {"name": "Parker and Linares (2025), MIT", "use": "safe capacity loss under climate change"},
            {"name": "UN News (2026)", "use": "share of international traffic carried by cables"},
            {"name": "KeepTrack, SUPARCO, nanosats.eu", "use": "Pakistani satellite launch details"},
        ],
        "limits": [
            "Satellites against internet use is a correlation across countries, not a cause.",
            "SATCAT has no mass column, so alumina is an estimate with a range, not a measurement.",
            "2026 is a partial year in every time series (data to 5 December 2026).",
            "The scenario model is a simple stock and flow projection, not a collision simulation.",
            "Two Pakistani satellites launched in 2025 and 2026 are not yet identified in the public catalogue.",
        ],
    }
    # ------------------------------------------------------------------ focus
    # One message per page, readable at first glance (Lecture 1: explanatory, not exploratory; "concentrate on the
    # information your audience needs"; pixels and attention are the scarcest resources. Lecture 2a: people have
    # limited memory and get confused by too many things, so minimise reading and build a clear visual hierarchy).
    # Every page keeps its headline, three numbers and three charts in the same layout (Gestalt similarity, Lecture 3a).
    # A number that is already a KPI is not drawn again as a chart, and the headline is not repeated as a takeaway.
    for p in pages:
        f = FOCUS.get(p["id"])
        if not f:
            continue
        by_label = {k["label"]: k for k in p["kpis"]}
        p["kpis"] = [by_label[label] for label in f["kpis"]]
        by_id = {v["id"]: v for v in p["visuals"]}
        p["visuals"] = [{**by_id[vid], "area": area, "subtitle": f.get("subtitles", {}).get(vid, by_id[vid]["subtitle"])}
                        for vid, area in zip(f["visuals"], ["hero", "a", "b"])]
        p["takeaway"] = f.get("takeaway")
        p.pop("actions", None)

    for p in pages:
        for v in p["visuals"]:
            dz = design_for(v["id"])
            if dz:
                v["design"] = dz
    methods["lectures"] = [
        {"lecture": "1 · Introduction", "use": "Explanatory, not exploratory: one question and one message per page, three numbers and three charts, card titles state the finding"},
        {"lecture": "2a · Types and principles", "use": "Each chart picked for its task family (comparison, composition, distribution, relationship, geospatial); colour-blind safe palette, red kept for alerts; little text to read"},
        {"lecture": "3a · Gestalt principles", "use": "Similarity: every page has the same layout and a type keeps its colour everywhere. Figure/ground: Pakistan green, context grey"},
        {"lecture": "3b · Data preparation", "use": "Dataset and attribute types written in each card's 'Why this chart' note (tables, networks, fields, geometry)"},
        {"lecture": "4 · Cleaning and wrangling", "use": "Notebooks 01 to 03 apply the six techniques; the validation stage logs every check, shown on the left"},
        {"lecture": "5 · Data reduction", "use": "Data reduction page: correlation for redundancy, chi-square, PCA with K-means. Aggregation, sampling and clustering also shape the other pages"},
        {"lecture": "7 · What, why, how", "use": "Every card's 'Why this chart' note gives the data abstraction, the {action, target} task, and the marks and channels"},
        {"lecture": "12 · Multivariate", "use": "PCA scatter (dimensionality reduction), scatter with colour for a third variable"},
        {"lecture": "13 · Time series", "use": "Line, stacked bar and area charts for trends; hourly granularity for the over-Pakistan count"},
        {"lecture": "Animation", "use": "Animation only where time is the variable, always with play and pause; 3D only where depth is data; soft transitions when slicers change"},
    ]
    return {"title": "The Price of Connection", "team": "OrbitX · Malaika Salam, Hira Naseer, Malaika Noor",
            "course": "Data Visualization · BSDS-F-24-A · Air University Islamabad", "as_of": d["as_of"], "pages": pages, "methods": methods}


def pakistan_table() -> list[dict]:
    """The working Pakistani satellites joined with the reference table (role, builder) by NORAD id."""
    ref = {r["norad"]: r for r in pakistan_reference() if r["norad"]}
    out = []
    for s in sorted(data()["pk_sats"], key=lambda s: s["year"]):
        r = ref.get(str(s["norad"]), {})
        out.append({**s, "display": r.get("name", s["name"]), "role": r.get("role", ""), "mission": r.get("mission", ""),
                    "built_by": r.get("built_by", ""), "launch_date": r.get("launch_date", "")})
    return out
