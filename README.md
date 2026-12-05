# The Price of Connection

Data visualization semester project (DS 360, BSDS-F-24-A, Air University Islamabad).
Satellites connect us, and that connection has a price: an interactive dashboard on satellite connectivity,
orbital crowding and the atmospheric cost of re-entries.

**Team:** Hira Naseer (Member 1, Connected) · Malaika Noor (Member 2, Crowded) · Malaika Salam (Member 3, Atmosphere and launches)

## Repo layout

| Folder | What it holds |
| --- | --- |
| `notebooks/` | Wrangling notebooks (run in Google Colab or Jupyter) |
| `data/raw/` | Downloaded source files (not committed) |
| `data/processed/` | Full cleaned tables (not committed) |
| `app/` | Next.js + shadcn/ui dashboard |
| `app/public/data/` | Small JSON files the dashboard reads, exported by the notebooks |
| `docs/` | Wrangling logs and data dictionary |

## Wrangling method (course pipeline)

1. **Clean** with the six techniques: de-duplication, error detection and correction, standardization, missing data handling, enrichment, parsing and transformation
2. **Transform and integrate** into a unified data view
3. **Reduce** (Lecture 5): record, attribute and temporal redundancy; Pearson correlation; chi-square; aggregation; feature selection; histograms; sampling; K-means and hierarchical clustering; PCA
4. **Publish** JSON for the dashboard

## Notebooks

| Notebook | Owner | Sources |
| --- | --- | --- |
| `01_satcat_base_table.ipynb` | Malaika Noor | CelesTrak SATCAT (shared base table used by everyone) |
| `02_connectivity.ipynb` | Hira Naseer | CelesTrak GP elements, World Bank internet users, TeleGeography cables |
| `03_atmosphere_launches.ipynb` | Malaika Salam | SATCAT re-entries, Kaggle space missions, published research factors |

Run `01` first: `02` and `03` read `data/processed/satcat_clean.csv`.
