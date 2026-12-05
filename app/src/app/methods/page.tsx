import { loadData } from "@/lib/data"
import { PageHeader, ChartCard, MissingData } from "@/components/blocks"
import { PcaScatter3D } from "@/components/lazy"
import { ViewTabs } from "@/components/view-tabs"
import { CorrelationHeatmap, Dendrogram } from "@/components/charts/analysis-charts"
import { ChiTable } from "@/components/charts/chi-table"

type Corr = { features: string[]; r: number[][] }
type Chi = { test: string; chi2: number; dof: number; p_value: number; cramers_v: number; n: number; reject_h0: boolean }
type Dendro = { cut_height: number; k: number; tree: { height: number; children?: never[] } }

const STEPS = [
  ["Clean", "De-duplication, error correction, standardization, missing data, enrichment, parsing."],
  ["Transform and integrate", "Shared keys (country, NORAD number, launch) join five sources into one view."],
  ["Reduce", "Redundancy checks, correlation, chi-square, aggregation, sampling, clustering, PCA."],
  ["Publish", "Small JSON files per chart, with a wrangling log for every notebook."],
]

export default async function Methods() {
  const [corr, chi1, chi3, dendro, countries] = await Promise.all([loadData<Corr>("correlation_matrix.json"), loadData<Chi[]>("chi_square.json"),
    loadData<Chi[]>("chi_square_launch.json"), loadData<Dendro>("countries_dendrogram.json"), loadData<never[]>("countries_connectivity.json")])
  return (
    <>
      <PageHeader eyebrow="Methods" title="How the data was prepared"
        lead="Each notebook follows the course pipeline and logs every step. These are the results of the Lecture 5 data reduction techniques." />
      <ol className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="flex gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-primary">{i + 1}</span>
            <div><div className="text-sm font-medium">{t}</div><div className="mt-0.5 text-xs text-muted-foreground">{d}</div></div>
          </li>))}
      </ol>
      <ChartCard title="Data reduction results" source="Notebooks 01, 02 and 03">
        <ViewTabs tabs={[
          { value: "corr", label: "Correlation", insight: "Apogee, period and mean altitude move together (r 0.87 to 0.95). Period follows from altitude (Kepler's third law), so it was dropped as redundant.",
            content: corr ? <CorrelationHeatmap features={corr.features} r={corr.r} /> : <MissingData notebook="notebook 01" /> },
          { value: "pca", label: "PCA + K-means (3D)", insight: "Six orbital features reduced to three components; K-means finds three natural groups: low orbit, navigation orbits and geostationary.",
            content: <PcaScatter3D /> },
          { value: "chi", label: "Chi-square tests", insight: "p < 0.05 means the two variables are related; Cramér's V (0 to 1) shows how strongly.",
            content: chi1 || chi3 ? <ChiTable rows={[...(chi1 ?? []), ...(chi3 ?? [])]} /> : <MissingData notebook="notebooks 01 and 03" /> },
          { value: "tree", label: "Country clusters", insight: "Agglomerative clustering of countries on satellites, internet use and cable landings separates the major space powers from everyone else.",
            content: dendro ? <Dendrogram tree={dendro.tree as never} cut={dendro.cut_height} k={dendro.k} countries={countries ?? undefined} /> : <MissingData notebook="notebook 02" /> },
        ]} />
      </ChartCard>
    </>
  )
}
