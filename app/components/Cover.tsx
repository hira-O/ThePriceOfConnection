"use client";
import type { Story } from "@/lib/types";
import CountUp from "./CountUp";
import LiveGlobe from "./LiveGlobe";

/** The title page: the live fleet on a dark sky, the three numbers that set up the story,
 *  and one card per research question that opens its page. */
export default function Cover({ story }: { story: Story }) {
  const pick = (page: string, label: string) => story.pages.find((p) => p.id === page)?.kpis.find((k) => k.label === label);
  const big = [
    { k: pick("space", "Objects in orbit"), say: "objects circle Earth" },
    { k: pick("space", "Working satellites"), say: "of them are working satellites" },
    { k: pick("pakistan", "Foreign satellites crossing"), say: "foreign satellites cross Pakistan every day" },
  ].filter((b) => b.k);
  return (
    <div className="cover">
      <div className="cover-text">
        <p className="cover-kicker">{story.course}</p>
        <h1>Satellites connect us.<br /><span>That connection has a price.</span></h1>
        <p className="cover-lede">
          A data story in {story.pages.filter((p) => !p.label).length} questions about who is up there, what Pakistan contributes, how the internet really travels,
          what burns up in the atmosphere, and how much more orbit can safely hold, followed by the data reduction behind it.
        </p>
        <div className="cover-big">
          {big.map((b) => (
            <div key={b.say}><b><CountUp value={b.k!.value} ms={1400} /></b><span>{b.say}</span></div>
          ))}
        </div>
        <ol className="cover-qs">
          {story.pages.map((p) => (
            <li key={p.id}>
              <a href={`#${p.id}`}><i>{p.label ? "★" : p.n}</i><span><b>{p.question}</b><small>{p.tab}</small></span></a>
            </li>
          ))}
        </ol>
        <a className="cover-go" href={`#${story.pages[0].id}`}>Start the story →</a>
        <p className="cover-team">{story.team}</p>
      </div>
      <div className="cover-globe" aria-label="Live 3D globe of every working satellite">
        <LiveGlobe />
      </div>
    </div>
  );
}
