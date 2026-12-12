# The Price of Connection: story dashboard

Python does the data work and draws every chart. Next.js and React only lay the charts out, like a Power BI report.

```
notebooks/01 to 05          stage 1   collect and clean the raw sources (Colab)
backend/pipeline/           stage 2   validate, re-derive orbits with SGP4, write backend/data/processed/
backend/viz/                stage 3   theme.py (colours, encodings), figures.py (every Plotly chart), story.py (text and KPIs)
backend/api/main.py         stage 4   FastAPI: serves figures, KPIs and story text as JSON
web/                        stage 5   Next.js + React dashboard
```

## The story: one question per page

| Page | Question | Hero visual | Animation |
| --- | --- | --- | --- |
| 1 | How are satellites in space? | Live 3D globe of 16,927 working satellites | 3D live SGP4, growth since 1957, altitude bands by year |
| 2 | What is Pakistan's contribution? | Live map of Pakistan's 7 satellites and ground tracks | 2D live SGP4 |
| 3 | Satellites or cables? | World map of internet use with every submarine cable | |
| 4 | Impact on the atmosphere | Re-entries per year by type | Re-entries building up year by year |
| 5 | Can we safely send more? | Three launch paths to 2041 | Scenario lines drawing forward, rotating 3D debris cloud |
| Methods | How we know | Pipeline, 49 quality checks, sources, limits | |

## Run it (two terminals)

You need Python 3.10 or newer and Node.js 20 or newer.

**1. Python backend** (from the repo root)

```
pip install -r backend/requirements.txt
python backend/pipeline/basemap.py           # coastlines and the Pakistan border
python backend/pipeline/clean_validate.py    # about a minute: checks, SGP4 runs, processed data
uvicorn backend.api.main:app --reload --port 8000
```

Open http://localhost:8000/api/health to check it is running.

**2. Frontend** (second terminal)

```
cd web
npm install
```

Mac or Linux:

```
NEXT_PUBLIC_API_URL=http://localhost:8000/api npm run dev
```

Windows PowerShell:

```
$env:NEXT_PUBLIC_API_URL="http://localhost:8000/api"; npm run dev
```

Open http://localhost:3000.

## Run it without the Python server (presentation backup)

```
python -m backend.export_static     # writes every API response to web/public/api
cd web
npm run dev                          # no NEXT_PUBLIC_API_URL: reads web/public/api
```

`npm run export` builds a static site in `web/out` that any web server can host.

## How the slicers work

Python tags each trace with what it shows (`meta.type`, `meta.group`) and each time chart with its year axis (`layout.meta.yearAxis`). The React slicers only hide traces and set axis ranges, so colours, order and annotations always stay exactly as Python built them. A slicer that does not apply to a page is greyed out, as with Power BI's "edit interactions".

## Encoding rules (backend/viz/theme.py)

1. The comparison that answers the question goes on position on a common scale.
2. Bars (length) for amounts; no pies, no 3D bars.
3. Hue only for identity, in one fixed order: blue, orange, aqua, yellow, then grey for "other".
4. One hue from light to dark for ordered amounts (internet use, income); blue, grey and red for signed values.
5. Focus and context: what the finding is about keeps its colour, the rest turns grey.
6. Pakistan is always green (#0b7a3b), and nothing else is green.
7. 3D only where the third axis is real data (the globe; perigee, apogee and inclination).
8. Animation only where time is the variable.
