"use client";
import * as satellite from "satellite.js";
import type { Fleet } from "@/lib/types";

// Builds SGP4 records from the element sets Python cleaned (same fields as CelesTrak OMM JSON).
export function buildSatrecs(F: Fleet) {
  const out: (satellite.SatRec | null)[] = new Array(F.name.length);
  for (let i = 0; i < F.name.length; i++) {
    try {
      out[i] = satellite.json2satrec({
        OBJECT_NAME: F.name[i], OBJECT_ID: F.id[i], EPOCH: F.epoch[i], MEAN_MOTION: F.n[i], ECCENTRICITY: F.e[i],
        INCLINATION: F.i[i], RA_OF_ASC_NODE: F.raan[i], ARG_OF_PERICENTER: F.argp[i], MEAN_ANOMALY: F.m[i],
        EPHEMERIS_TYPE: 0, CLASSIFICATION_TYPE: "U", NORAD_CAT_ID: F.norad[i], ELEMENT_SET_NO: F.elset[i],
        REV_AT_EPOCH: F.rev[i], BSTAR: F.bstar[i], MEAN_MOTION_DOT: F.ndot[i], MEAN_MOTION_DDOT: F.nddot[i],
      } as unknown as satellite.OMMJsonObject);
    } catch { out[i] = null; }
  }
  return out;
}

export function ecef(rec: satellite.SatRec, date: Date, gmst: number) {
  const pv = satellite.propagate(rec, date);
  const p = pv && pv.position;
  if (!p || typeof p === "boolean" || Number.isNaN(p.x)) return null;
  return satellite.eciToEcf(p, gmst);
}

export function geodetic(rec: satellite.SatRec, date: Date) {
  const pv = satellite.propagate(rec, date);
  const p = pv && pv.position;
  if (!p || typeof p === "boolean" || Number.isNaN(p.x)) return null;
  const g = satellite.eciToGeodetic(p, satellite.gstime(date));
  return { lon: satellite.degreesLong(g.longitude), lat: satellite.degreesLat(g.latitude), h: g.height };
}

export { satellite };

// one shared simulated clock so the globe and the Pakistan map show the same instant
export const clock = { t: Date.now(), speed: 60, playing: true, last: typeof performance !== "undefined" ? performance.now() : 0 };
export function tick() {
  const now = performance.now();
  if (clock.playing) clock.t += (now - clock.last) * clock.speed;
  clock.last = now;
  return new Date(clock.t);
}
