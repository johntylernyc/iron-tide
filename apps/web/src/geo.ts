import { Delaunay } from "d3-delaunay";
import { ALL_LOCS } from "@game/engine";

export const W = 1000, H = 620;

// lon/lat-ish anchors (an Earth-like layout; geography is only a hint for players).
const LL: Record<string, [number, number]> = {
  atl_seaboard: [-78, 38], great_basin: [-106, 40], pacific_slope: [-121, 39], northern_cape: [-150, 64],
  sunward_isles: [-157, 21], sugar_isles: [-78, 21], isthmus: [-80, 9], luzon: [121, 15],
  brit_isles: [-2, 54], maple_reach: [-100, 58], nile_delta: [31, 28], rift_highlands: [38, 5],
  cape_colony: [24, -30], guinea_coast: [-2, 6], tamarind: [47, -19], raj: [78, 22], irrawaddy: [95, 20],
  straits: [102, 4], southern_continent: [134, -26], long_white: [173, -41],
  rhineland: [9, 51], gaulmark: [2, 46], vistula: [20, 52], danube: [22, 46], boot: [12, 42], northlands: [15, 64],
  muscovy: [38, 56], baltic_coast: [27, 58], black_earth: [35, 48], volga: [48, 54], ural_belt: [60, 60],
  caucasian_spine: [44, 42], siberian_waste: [95, 62], kamchatka: [160, 58],
  rising_isles: [139, 36], hermit_peninsula: [127, 37], manchu_steppe: [125, 47], treaty_coast: [118, 28],
  formosa: [121, 23], marianas: [145, 14],
  sierra_madre: [-102, 24], verdant_basin: [-58, -8], condor_range: [-72, -15], southern_cone: [-64, -38],
  iberian_mesa: [-4, 40], atlas_coast: [2, 32], sahara: [12, 22], congo_basin: [22, -2], anatolian_plateau: [33, 39],
  levant: [37, 33], arabian_sands: [45, 23], iranian_plateau: [54, 33], steppe_khanate: [68, 45], gobi_khanate: [100, 44],
  inland_dynasty: [108, 33], siamese_plain: [101, 15], mekong_delta: [107, 10], spice_archipelago: [124, -2],
  borneo: [114, 1], highland_isle: [142, -6], solomons: [160, -9],
  // seas
  arctic: [40, 76], ne_atl: [-30, 58], nw_atl: [-55, 44], n_sea: [4, 59], baltic: [19, 58.5], c_atl: [-34, 28],
  caribbean_sea: [-75, 15], s_atl_w: [-30, -20], s_atl_e: [2, -16], med_w: [4, 38], med_e: [24, 34],
  black: [34, 43.5], cape: [20, -44], indian_w: [58, -8], arabian: [64, 14], indian_e: [90, -10], bengal: [88, 11],
  s_china: [112, 14], e_china: [128, 28], japan_sea: [134, 43], nw_pac: [152, 28], n_pac: [172, 52], c_pac: [-178, 18],
  e_pac: [-136, 26], s_pac_w: [172, -20], s_pac_e: [-120, -20], coral: [150, -17], tasman: [160, -38],
};
const SEAS = new Set<string>();
// Fisheye around Europe / the Near East so the crowded middle is readable.
const FX = [{ c: [((25 + 170) / 360) * W, ((80 - 47) / 140) * H], R: 120, m: 1.25 }, { c: [((115 + 170) / 360) * W, ((80 - 20) / 140) * H], R: 80, m: 0.7 }];
export const proj = (lon: number, lat: number): [number, number] => {
  const l = lon < -170 ? lon + 360 : lon;
  let x = ((l + 170) / 360) * W, y = ((80 - lat) / 140) * H;
  for (const f of FX) {
    const dx = x - f.c[0]!, dy = y - f.c[1]!, d = Math.hypot(dx, dy);
    if (d < 1e-6) continue;
    const k = 1 + f.m * Math.exp(-((d / f.R) ** 2));
    x = f.c[0]! + dx * k; y = f.c[1]! + dy * k;
  }
  return [Math.min(W - 4, Math.max(4, x)), Math.min(H - 4, Math.max(4, y))];
};

export interface Cell { id: string; x: number; y: number; path: string; cx: number; cy: number }
export function buildCells(seaIds: string[]): Cell[] {
  seaIds.forEach((s) => SEAS.add(s));
  const ids = ALL_LOCS.filter((id) => LL[id]);
  const pts = ids.map((id) => proj(...LL[id]!));
  const del = Delaunay.from(pts);
  const vor = del.voronoi([0, 0, W, H]);
  return ids.map((id, i) => {
    const poly = vor.cellPolygon(i);
    const path = poly ? "M" + poly.map((p) => p.map((v) => v.toFixed(1)).join(",")).join("L") + "Z" : "";
    // centroid-ish anchor for tokens
    let cx = pts[i]![0], cy = pts[i]![1];
    if (poly) {
      let a = 0, sx = 0, sy = 0;
      for (let k = 0; k < poly.length - 1; k++) {
        const [x0, y0] = poly[k]!, [x1, y1] = poly[k + 1]!;
        const f = x0 * y1 - x1 * y0; a += f; sx += (x0 + x1) * f; sy += (y0 + y1) * f;
      }
      if (Math.abs(a) > 1e-6) { cx = sx / (3 * a); cy = sy / (3 * a); }
    }
    return { id, x: pts[i]![0], y: pts[i]![1], path, cx, cy };
  });
}
