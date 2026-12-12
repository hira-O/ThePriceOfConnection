# The Price of Connection

Data visualization semester project (DS 360, BSDS-F-24-A, Air University Islamabad, Dr. Faiza Qamar).
Satellites connect us, and that connection has a price: an interactive dashboard on satellite connectivity,
Pakistan's place in orbit, orbital crowding and the atmospheric cost of re-entries.

**Group OrbitX:** Malaika Salam (241963) · Hira Naseer (242856) · Malaika Noor (241984)

This is the final, merged version of the two dashboards the group built. Python does all the data work and draws
every chart with Plotly; React (Next.js) only lays the charts out, like a Power BI report.

## How it fits together

```
notebooks/01 to 03        stage 1   collect, clean and reduce the raw sources (Colab), export JSON to data/exports/
backend/pipeline/         stage 2   validate every table (49 checks), re-derive orbits with SGP4, write backend/data/processed/
backend/viz/              stage 3   theme.py (colours, encodings), figures.py (every Plotly chart),
                                    story.py (headlines and KPIs), design.py (What / Why / How note for every chart)
backend/api/main.py       stage 4   FastAPI: serves figures, KPIs and story text as JSON
web/                      stage 5   Next.js + React dashboard
```

## The story: one question per page

| Page | Question | Hero visual |
| --- | --- | --- |
| Home | Title page | Live 3D globe of 16,927 working satellites, the three headline numbers |
| 1 | How are satellites in space? | Live 3D globe (SGP4), growth since 1957, altitude bands, owners |
| 2 | What is Pakistan's contribution? | Live map of Pakistan's 7 working satellites, peers, satellites overhead per hour |
| 3 | Satellites or cables? | World map of internet use with every submarine cable |
| 4 | Impact on the atmosphere | Re-entries per year, alumina estimate, launch sites map |
| 5 | Can we safely send more? | Three launch paths to 2041, 3D debris cloud, biggest breakups |
| Analysis | How did we reduce 70,000 records? (Lecture 5) | PCA with K-means, correlation heatmap, chi-square tests, elbow, dendrogram, histogram, parallel coordinates |
| Methods | How we know | Pipeline, every quality check, sources, limits, where each lecture is applied |

## How the course lectures are applied

| Lecture | Where it shows in the dashboard |
| --- | --- |
| 1 Introduction | Explanatory, not exploratory: every card title states its finding; one question per page |
| 2a Types and principles | Every card is labelled with its chart family (comparison, composition, distribution, relationship, geospatial); colour-blind safe palette; red kept for alerts only |
| 3a Gestalt | Proximity (fixed card grid), similarity (a type keeps its colour on every page), figure/ground (Pakistan green, context grey) |
| 3b, 4 Preparation and cleaning | Notebooks use the six cleaning techniques; `clean_validate.py` logs every check on the Methods page |
| 5 Data reduction | The Analysis page: correlation, chi-square, aggregation, histograms, sampling, K-means, hierarchical clustering, PCA |
| 7 What, why, how | The "ⓘ Why" button on every card shows the data abstraction, the {action, target} task and the marks and channels |
| 12 Multivariate | PCA scatter, 3D orbit space, parallel coordinates with brushing, bubble map |
| 13 Time series | Line, stacked bar and area charts; hourly granularity for the over-Pakistan count |
| Animation | Animation only where time is the variable, always with play and pause; 3D only where depth is data; soft transitions when slicers change |

## Encoding rules (`backend/viz/theme.py`)

1. The comparison that answers the question goes on position on a common scale.
2. Bars (length) for amounts, and **every bar and area axis starts at zero** (enforced for all charts in `figures.build`). No pies, no 3D bars.
3. Hue only for identity, in one fixed order: blue, orange, aqua, yellow, then grey for "other".
4. One hue from light to dark for ordered amounts; blue, grey and orange for signed values (red is kept for alerts).
5. Focus and context: what the finding is about keeps its colour, the rest turns grey.
6. Pakistan is always green (#0b7a3b), and nothing else is green.
7. 3D only where the third axis is real data (the globe; perigee, apogee and inclination; principal components).
8. Animation only where time is the variable.

## Run it

You need Python 3.10 or newer and Node.js 20 or newer.

**Quick (no Python server, also the presentation-day backup)**

```
cd web
npm install
npm run dev            # reads the exported JSON in web/public/api
```

Open http://localhost:3000.

**With the live Python API (two terminals)**

```
pip install -r backend/requirements.txt
python -m backend.export_static                      # rebuild web/public/api after changing a chart
uvicorn backend.api.main:app --reload --port 8000    # serve the same JSON live
```

```
cd web
NEXT_PUBLIC_API_URL=http://localhost:8000/api npm run dev      # Windows PowerShell: $env:NEXT_PUBLIC_API_URL="http://localhost:8000/api"; npm run dev
```

`npm run export` builds a static site in `web/out` that any web server can host.

**Re-running the whole pipeline**

```
python backend/pipeline/basemap.py           # coastlines and the Pakistan border
python backend/pipeline/clean_validate.py    # about a minute: checks, SGP4 runs, processed data
python -m backend.export_static
```

`clean_validate.py` reads the notebook exports in `data/exports/`. Some of the tables it needs (scenarios, Sankey,
country clusters, outliers and a few more) come from notebooks 04 and 05, which are not in this repo yet. Until they are
added, the dashboard runs from the processed files already committed in `backend/data/processed/`.

## How the slicers work

Python tags each trace with what it shows (`meta.type`, `meta.group`) and each time chart with its year axis (`layout.meta.yearAxis`).
The React slicers only hide traces and set axis ranges, so colours, order and annotations always stay exactly as Python built them.
A slicer that does not apply to a page is greyed out, as with Power BI's "edit interactions".

## Notebooks

| Notebook | Owner | Sources |
| --- | --- | --- |
| `01_satcat_base_table.ipynb` | Malaika Noor | CelesTrak SATCAT (shared base table used by everyone) |
| `02_connectivity.ipynb` | Hira Naseer | CelesTrak GP elements, World Bank internet users, TeleGeography cables |
| `03_atmosphere_launches.ipynb` | Malaika Salam | SATCAT re-entries, Kaggle space missions, published research factors |

Run `01` first: `02` and `03` read `data/processed/satcat_clean.csv`.
