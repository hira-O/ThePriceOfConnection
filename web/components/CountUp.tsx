"use client";
import { useEffect, useState } from "react";

/** Counts a KPI up from zero when the page opens: a soft transition (Animation lecture) that keeps the
 *  final text exactly as Python wrote it. Values without a number, or with reduced motion, show at once. */
export default function CountUp({ value, ms = 900 }: { value: string; ms?: number }) {
  const m = value.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/);
  const [shown, setShown] = useState(m ? m[1] + "0" + m[3] : value);
  useEffect(() => {
    if (!m || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(value); return; }
    const target = parseFloat(m[2].replace(/,/g, ""));
    const dec = (m[2].split(".")[1] || "").length;
    const fmt = (v: number) => m[1] + v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3];
    let raf = 0; const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      setShown(k < 1 ? fmt(target * e) : value);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{shown}</>;
}
