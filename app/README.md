# The Price of Connection: dashboard

Next.js (App Router) + shadcn/ui + Recharts, deck.gl maps and react-three-fiber 3D views.
The pages read the JSON files in `public/data/`, which the notebooks in `../notebooks/` export.

## Run locally

```bash
cd app
npm install
npm run dev      # http://localhost:3000
```

## Pages

| Route | Chapter | Views |
| --- | --- | --- |
| `/` | Overview | KPI tiles, in-orbit population |
| `/connected` | A · Connected (Hira) | 3D satellite globe (SGP4 in the browser), internet-use choropleth with submarine cables, satellites vs internet scatter, constellation owners, satellites over Pakistan by hour |
| `/crowded` | B · Crowded (Malaika Noor) | Population by type, 3D debris cloud, altitude shells, top debris events, payload owners |
| `/atmosphere` | C · Atmosphere (Malaika Salam) | Re-entries, aluminium oxide estimate, launch-site map (2D bubbles or 3D columns), launch outcomes |
| `/methods` | Methods | Pipeline, correlation heatmap, 3D PCA with K-means clusters, chi-square tests, dendrogram |

## Updating the data

Run the notebooks in Colab, unzip the `dashboard_data_*.zip` they download, and copy `app/public/data/*.json` into this folder's `public/data/`.

## Deploy

Import the GitHub repo on [Vercel](https://vercel.com/new), set **Root Directory** to `app`, and deploy.
