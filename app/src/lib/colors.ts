// Fixed colour per entity (never by rank). Light-mode steps of the validated categorical palette.
export const SERIES = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"]
export const GRAY = "#a3a9b2"
export const TYPE_COLOR: Record<string, string> = {
  Payload: SERIES[0],
  "Rocket body": SERIES[1],
  Debris: SERIES[2],
  Unknown: GRAY,
}
export const TYPE_ORDER = ["Payload", "Rocket body", "Debris", "Unknown"] as const
// Sequential blue ramp: light = low, dark = high.
export const SEQ_BLUE = ["#cce3fd", "#b6d5f8", "#9dc8f7", "#84b9f3", "#6aabf1", "#519ced", "#338ced", "#257de0", "#2370cd", "#1b64be", "#1757ac", "#0f4a96", "#0e3d7e"]
export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
// 3D scenes
export const SCENE_BG = "#eef1f5"
export const EARTH_FILL = "#dfe9f5"
export const EARTH_LINES = "#7d8fa6"
