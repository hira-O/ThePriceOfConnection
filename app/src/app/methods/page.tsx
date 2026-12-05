import { loadData } from "@/lib/data"
import { PageHeader, ChartCard, MissingData } from "@/components/blocks"
import { PcaScatter3D } from "@/components/lazy"
import { CorrelationHeatmap, Dendrogram } from "@/components/charts/analysis-charts"
import { ChiTable } from "@/components/charts/chi-table"

type Corr = { features: string[]; r: number[][] }
type Chi = { test: string; chi2: number; dof: number; p_value: number; cramers_v: number; n: number; reject_h0: boolean }
type Dendro = { cut_height: number; k: number; tree: { height: number; children?: never[] } }
type Pca = { explained_variance: number[]; features: string[]; loadings: number[][] }

const STEPS = [
  ["Clean", "De-duplication, error detection and correction, standardization, missing data handling, enrichment, parsing and transformation."],
  ["Transform and integrate", "Uniform formats and shared keys (ISO-3 country, NORAD number, launch designator) give one unified data view."],
  ["Reduce", "Record, attribute and temporal redundancy; Pearson correlation; chi-square; aggregation; feature selection; histograms; stratified sampling; K-means; hierarchical clustering; PCA."],
  ["Publish", "Small JSON files per chart, plus a wrangling log per notebook in docs/."],
]

export default async function Methods() {
  const [corr, chi1, chi3, dendro, pca] = await Promise.all([loadData<Corr>("correlation_matrix.json"), loadData<Chi[]>("chi_square.json"),
    loadData<Chi[]>("chi_square_launch.json"), loadData<Dendro>("countries_dendrogram.json"), loadData<Pca>("pca_kmeans_3d.json")])
  return (
    <>
      <PageHeader eyebrow="Methods" title="From raw data to a unified, reduced data view"
        lead="Each notebook follows the course pipeline and logs every step. This page shows the results of the Lecture 5 data reduction techniques." />
      <ol className="mb-6 grid gap-3 md:grid-cols-4">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="rounded-xl border bg-card p-4">
            <div className="text-xs text-muted-foreground">Step {i + 1}</div>
            <div className="text-sm font-medium">{t}</div>
            <div className="mt-1 text-xs text-muted-foreground">{d}</div>
          </li>))}
      </ol>
      <div className="grid gap-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard title="Pearson correlation between orbital features" finding="Apogee, period and mean altitude move together (r 0.87 to 0.95). Period follows from altitude by Kepler's third law, so it is redundant and was dropped from the exports."
            source="SATCAT, in-orbit objects with orbit data (notebook 01)">
            {corr ? <CorrelationHeatmap features={corr.features} r={corr.r} /> : <MissingData notebook="notebook 01" />}
          </ChartCard>
          <ChartCard title="Objects in principal-component space, coloured by K-means cluster (3D)"
            finding={pca ? `Six features reduced to three components that keep ${(pca.explained_variance.reduce((a, b) => a + b, 0) * 100).toFixed(0)}% of the variance. The clusters match LEO, MEO navigation orbits and GEO.` : undefined}
            source="PCA and K-means (k chosen by silhouette score), notebook 01">
            <PcaScatter3D />
          </ChartCard>
        </div>
        <ChartCard title="Chi-square tests of independence" finding="p < 0.05 means the two variables are related; Cramér's V (0 to 1) shows how strongly." source="Notebooks 01 and 03">
          {chi1 || chi3 ? <ChiTable rows={[...(chi1 ?? []), ...(chi3 ?? [])]} /> : <MissingData notebook="notebooks 01 and 03" />}
        </ChartCard>
        <ChartCard title="Countries grouped by satellites, internet use and cable landings" finding="Agglomerative clustering (average linkage); the dashed line cuts the tree at its largest gap."
          source="Notebook 02">
          {dendro ? <Dendrogram tree={dendro.tree as never} cut={dendro.cut_height} k={dendro.k} /> : <MissingData notebook="notebook 02" />}
        </ChartCard>
      </div>
    </>
  )
}
