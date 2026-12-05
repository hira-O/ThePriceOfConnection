// Fixed colour per entity (never by rank). Dark-mode steps of the validated categorical palette.
export const SERIES = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"]
export const GRAY = "#6b6b6b"
export const TYPE_COLOR: Record<string, string> = {
  Payload: SERIES[0],
  "Rocket body": SERIES[1],
  Debris: SERIES[2],
  Unknown: GRAY,
}
export const TYPE_ORDER = ["Payload", "Rocket body", "Debris", "Unknown"] as const
// Sequential blue ramp, light (low) to dark (high) reversed for a dark surface: low values recede.
export const SEQ_BLUE = ["#0e3d7e", "#0f4a96", "#1757ac", "#1b64be", "#2370cd", "#257de0", "#338ced", "#519ced", "#6aabf1", "#84b9f3", "#9dc8f7"]
export function seqColor(t: number) {
  const i = Math.max(0, Math.min(SEQ_BLUE.length - 1, Math.round(t * (SEQ_BLUE.length - 1))))
  return SEQ_BLUE[i]
}
export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
