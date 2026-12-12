"""
export_static.py · writes every API response to app/public/api so the dashboard also runs without the server
(presentation day backup, or a static host). Same paths as the API, with .json added.

Run from the repo root:   python -m backend.export_static
"""
from __future__ import annotations

import json
import shutil
from pathlib import Path

from backend.viz import figures as FIG
from backend.viz.story import build_story, pakistan_table

OUT = Path(__file__).resolve().parents[1] / "app" / "public" / "api"


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    print(f"  {path.relative_to(OUT.parent.parent)}  {path.stat().st_size / 1024:,.0f} KB")


def main() -> None:
    if OUT.exists():
        shutil.rmtree(OUT)
    write(OUT / "story.json", json.dumps(build_story(), separators=(",", ":")))
    write(OUT / "pakistan.json", json.dumps(pakistan_table(), separators=(",", ":")))
    write(OUT / "fleet.json", json.dumps(FIG.fleet(), separators=(",", ":")))
    write(OUT / "quality.json", (FIG.PROCESSED / "quality.json").read_text(encoding="utf-8"))
    for fid in FIG.FIGURES:
        write(OUT / "figures" / f"{fid}.json", FIG.build(fid).to_json())


if __name__ == "__main__":
    main()
