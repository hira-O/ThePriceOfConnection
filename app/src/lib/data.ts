import "server-only"
import { readFile } from "node:fs/promises"
import path from "node:path"

/** Reads a JSON file exported by the notebooks from public/data. Returns null when the notebook has not been run yet. */
export async function loadData<T>(name: string): Promise<T | null> {
  try {
    const raw = await readFile(path.join(process.cwd(), "public", "data", name), "utf8")
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}
