"""
design.py · the design rationale behind every visual, in the course's own vocabulary.

Each entry answers the What / Why / How questions of Lecture 7 (Munzner's analysis framework):
  category  one of the five chart families from Lecture 2a: comparison, composition, distribution, relationship, geospatial
  what      data abstraction: dataset type and attribute types
  why       task abstraction as an {action, target} pair
  how       idiom: marks and channels, and why the channel fits (expressiveness and effectiveness)

story.py attaches the entry to each visual, and the dashboard shows it behind the "Why this chart" button,
so every design choice can be defended in the viva without leaving the page.
"""
from __future__ import annotations

DESIGN: dict[str, dict[str, str]] = {
    # ---------------------------------------------------------------- 1 Satellites in space
    "space_globe": dict(category="Geospatial", what="Geometry + table: 16,927 element sets, positions computed live (quantitative x, y, z; categorical constellation)",
                        why="{Explore, distribution}: where are satellites right now?",
                        how="Point marks; 3D position is real space, so depth carries data (Animation lecture: 3D only when depth carries meaning). Hue = constellation (identity channel)."),
    "space_composition": dict(category="Composition", what="Table: object type (categorical) and count (quantitative)",
                              why="{Compare, parts of a whole}: which type dominates?",
                              how="Line marks (bars) sorted by length on a common baseline. Length ranks above angle, so bars instead of a pie (Lecture 7 channel ranking)."),
    "space_growth": dict(category="Comparison (time series)", what="Time series: objects in orbit per year, by type",
                         why="{Discover, trend}: when did growth change?",
                         how="Line marks, position on a common time axis (Lecture 13). Animation only because time is the variable; play and pause controls (Animation lecture: looping with play and pause)."),
    "space_shells": dict(category="Distribution", what="Table: satellites binned by 25 km altitude (ordered), by constellation",
                         why="{Locate, extremes}: which altitude band is most crowded?",
                         how="Stacked bars: height = count (magnitude), hue = constellation (identity). Animated by launch year to show the band filling."),
    "space_owners": dict(category="Comparison", what="Table: owner (categorical), payloads in orbit (quantitative)",
                         why="{Compare, values}: who owns the most?",
                         how="Horizontal bars sorted by value, one hue because there is one measure; labels on the bars remove the need to read an axis."),
    # ---------------------------------------------------------------- 2 Pakistan
    "pk_live": dict(category="Geospatial", what="Geometry: Pakistani satellites' live positions and ground tracks",
                    why="{Lookup, position}: where are our satellites now?",
                    how="Point and line marks on a map; Pakistan green, the one colour used only for Pakistan (similarity, Lecture 3a)."),
    "pk_timeline": dict(category="Comparison (time series)", what="Table: each satellite's launch date (temporal) and role (categorical)",
                        why="{Browse, trend}: how did the fleet grow?",
                        how="Point marks on a time axis; filled vs hollow encodes working or not (a shape cue, so it does not rely on colour alone, Lecture 2a)."),
    "pk_peers": dict(category="Comparison", what="Table: country (categorical), payloads launched (quantitative)",
                     why="{Compare, values}: Pakistan against regional peers",
                     how="Sorted bars; focus and context: Pakistan green, peers grey, so the eye goes to the comparison that matters (figure/ground, Lecture 3a)."),
    "pk_hourly": dict(category="Comparison (time series)", what="Time series: hourly average count over Pakistan, by constellation",
                      why="{Discover, pattern}: is there a daily cycle?",
                      how="Stacked bars per hour; hour granularity chosen for the question 'during which hours' (Lecture 13, choosing granularity)."),
    "pk_table": dict(category="Comparison", what="Table: the working Pakistani satellites and their orbits",
                     why="{Lookup, values}: exact numbers for each satellite",
                     how="A table, because the task is reading exact values, not seeing a pattern."),
    # ---------------------------------------------------------------- 3 Satellites or cables
    "con_map": dict(category="Geospatial", what="Geometry + table: countries (% online, quantitative), cable routes and landing points",
                    why="{Explore, spatial distribution}: where do cables land, and who is online?",
                    how="Choropleth with one sequential blue (ordered data gets an ordered colour, Lecture 7 expressiveness); cables and landings as line and point marks that can be toggled."),
    "con_traffic": dict(category="Composition", what="Table: share of international traffic by carrier",
                        why="{Compare, parts of a whole}: cables or satellites?",
                        how="One 100% bar: two parts only, so length on one baseline is clearer than a pie."),
    "con_landing": dict(category="Distribution", what="Table: countries grouped by number of landing points (ordered), % online",
                        why="{Compare, distributions}: are better cabled countries more online?",
                        how="Box plots (five-number summary, Lecture 2a) with the points behind them, so outliers stay visible."),
    "con_scatter": dict(category="Relationship", what="Table: payloads launched and % online per country, income group",
                        why="{Discover, correlation}: do satellites go with internet use?",
                        how="Scatter: two positions, hue = income group (ordered blues). Pearson r reported; correlation is not causation (Lecture 5)."),
    # ---------------------------------------------------------------- 4 Atmosphere
    "atm_reentries": dict(category="Comparison (time series)", what="Time series: re-entries per year, by type",
                          why="{Discover, trend}: are re-entries rising?",
                          how="Stacked bars per year (discrete event counts, Lecture 13); animation builds the years up in order."),
    "atm_al2o3": dict(category="Comparison (time series)", what="Time series: estimated alumina per year with low and high bounds",
                      why="{Discover, trend} with uncertainty",
                      how="Line for the central estimate, a light band for the range, so the uncertainty is shown, not hidden."),
    "atm_starlink_share": dict(category="Composition (time series)", what="Time series: Starlink share of payload re-entries",
                               why="{Discover, trend}: how much of what burns up is Starlink?",
                               how="Line with labelled points; a share over time reads best as position on a 0 to 100% axis."),
    "atm_cumulative": dict(category="Comparison (time series)", what="Time series: running total of alumina since 2000",
                           why="{Summarize, all}: how much in total?",
                           how="Area chart, because the task is cumulative magnitude (Lecture 13, area charts)."),
    "atm_sites": dict(category="Geospatial", what="Table with location: launch sites (lat, lon), launches and failure rate",
                      why="{Locate, extremes}: where do rockets launch from, and where do they fail?",
                      how="Bubble map: area = launches (magnitude), one warm hue from light to dark = failure rate (ordered). Bubble chart encodes a third and fourth variable (Lecture 2a)."),
    # ---------------------------------------------------------------- 5 The future
    "fut_scenarios": dict(category="Comparison (time series)", what="Time series: history plus three projected paths with ranges",
                          why="{Compare, trends}: what happens under each launch pace?",
                          how="Lines on one common scale with bands for the range; history in black, scenarios in fixed hues, drawn forward with Play."),
    "fut_capacity": dict(category="Comparison", what="Table: safe capacity left in 2100 under each estimate",
                         why="{Compare, values}",
                         how="Bars against a 100% reference, so loss reads as missing length."),
    "fut_flows": dict(category="Comparison (time series)", what="Time series: objects added and removed each year, and the net",
                      why="{Compare, trends}: do launches outrun re-entries?",
                      how="Bars above and below zero (diverging around a baseline) with the net as a line."),
    "fut_debris3d": dict(category="Relationship", what="Table: perigee, apogee, inclination (three quantitative) and type",
                         why="{Explore, clusters}: where does debris sit in orbit space?",
                         how="3D scatter only because all three axes are real orbit data; slow rotation reduces occlusion (Animation lecture)."),
    "fut_events": dict(category="Composition", what="Table: ten breakup events, fragments still up and re-entered",
                       why="{Compare, values}: which events made the most debris?",
                       how="Stacked horizontal bars: still in orbit in the debris colour, re-entered in grey (focus and context)."),
    # ---------------------------------------------------------------- 6 Data reduction (Lecture 5)
    "red_pca": dict(category="Relationship (multivariate)", what="Table: six orbit fields reduced to three principal components; K-means cluster (categorical)",
                    why="{Discover, clusters} in high dimensions (Lecture 12)",
                    how="3D scatter of PC1 to PC3, each axis a real component with its explained variance in the label; hue = cluster (identity)."),
    "red_corr": dict(category="Relationship", what="Table: Pearson r for each pair of numeric fields",
                     why="{Locate, redundancy}: which fields say the same thing?",
                     how="Heatmap (Lecture 2a): diverging blue and orange around grey for signed values, numbers written in each cell so colour is never the only cue."),
    "red_chi": dict(category="Relationship", what="Contingency table: object type x orbit zone (two categorical)",
                    why="{Discover, dependency}: are type and zone independent?",
                    how="Heatmap of observed minus expected (standardised residual); the observed count is written in each cell, the test result under it."),
    "red_kmeans": dict(category="Comparison", what="Table: inertia and silhouette for k = 2 to 10",
                       why="{Locate, extremes}: which k to choose?",
                       how="Two lines on a shared k axis (elbow method), the chosen k marked with a rule."),
    "red_dendro": dict(category="Relationship (hierarchy)", what="Tree: Ward linkage merges of countries",
                       why="{Discover, groups}: how many country groups?",
                       how="Dendrogram (Lecture 5): height = merge distance; the cut line gives the groups; leaves coloured by group, Pakistan circled in green."),
    "red_parallel": dict(category="Relationship (multivariate)", what="Table: four country attributes and the cluster each country fell in",
                         why="{Explore, clusters and outliers} across many attributes at once",
                         how="Parallel coordinates (Lecture 12): one line per country, one axis per attribute. Drag on any axis to brush, which fades the rest."),
    "red_hist": dict(category="Distribution", what="Table: low orbit satellites in 10 km altitude bins (ordered), by constellation",
                     why="{Summarize, distribution}: what shape does the fleet have?",
                     how="Histogram (numerosity reduction, Lecture 5): bar height = count, bars touch because bins are continuous."),
    "red_chi_launch": dict(category="Comparison", what="Contingency table: mission outcome x launch era",
                           why="{Compare, values}: has failure become rarer?",
                           how="Bars of failure share per era on one baseline, the chi-square result written under the axis."),
}


def design_for(vid: str) -> dict[str, str] | None:
    return DESIGN.get(vid)
