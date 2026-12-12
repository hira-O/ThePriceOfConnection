"use client";
import { useCallback, useEffect, useState } from "react";
import { getJSON } from "@/lib/api";
import { FilterProvider } from "@/lib/filters";
import type { Story } from "@/lib/types";
import Cover from "./Cover";
import MethodsPage from "./MethodsPage";
import Slicers from "./Slicers";
import StoryPage from "./StoryPage";

export default function Dashboard() {
  const [story, setStory] = useState<Story | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [page, setPage] = useState("home");

  useEffect(() => { getJSON<Story>("story").then(setStory).catch((e) => setErr(String(e.message || e))); }, []);
  useEffect(() => {
    const read = () => setPage(window.location.hash.slice(1) || "home");
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const ids = story ? ["home", ...story.pages.map((p) => p.id), "methods"] : [];
  const go = useCallback((id: string) => { window.location.hash = id; }, []);
  const step = useCallback((d: number) => {
    const i = ids.indexOf(page);
    if (i >= 0 && ids[i + d]) go(ids[i + d]);
  }, [ids, page, go]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,select,textarea")) return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [step]);

  if (err) return <div className="boot err">Could not load the story data: {err}. Start the API or run <code>python -m backend.export_static</code>.</div>;
  if (!story) return <div className="boot">Loading the story</div>;

  const current = story.pages.find((p) => p.id === page);
  const idx = ids.indexOf(page);

  return (
    <FilterProvider>
      <div className="shell">
        <header className="top">
          <div className="brand">
            <svg viewBox="0 0 32 32" aria-hidden><circle cx="16" cy="16" r="7" fill="#257de0" /><ellipse cx="16" cy="16" rx="14" ry="5.5" fill="none" stroke="#c9d6e6" strokeWidth="1.4" transform="rotate(-28 16 16)" /><circle cx="28" cy="9.6" r="2.4" fill="#3ddc84" /></svg>
            <div><b>{story.title}</b><span>{story.team}</span></div>
          </div>
          <Slicers page={page} />
        </header>
        <main className={`canvas${page === "home" ? " canvas-home" : ""}`}>
          {page === "home" ? <Cover story={story} /> : current ? <StoryPage key={current.id} page={current} /> : <MethodsPage m={story.methods} />}
        </main>
        <nav className="tabs" aria-label="Story pages">
          <button className="arrow" onClick={() => step(-1)} disabled={idx <= 0} aria-label="Previous page">‹</button>
          <a href="#home" aria-current={page === "home" ? "page" : undefined}><i>⌂</i>Home</a>
          {story.pages.map((p) => (
            <a key={p.id} href={`#${p.id}`} aria-current={p.id === page ? "page" : undefined}><i>{p.n}</i>{p.tab}</a>
          ))}
          <a href="#methods" className="methods-tab" aria-current={page === "methods" ? "page" : undefined}>Methods</a>
          <button className="arrow" onClick={() => step(1)} disabled={idx >= ids.length - 1} aria-label="Next page">›</button>
          <span className="asof">Data as of {story.as_of.slice(0, 10)} · {story.course}</span>
        </nav>
      </div>
    </FilterProvider>
  );
}
