import type { GarmentKind } from "@/types/wardrobe";
import type { BodyShape, HairStyle } from "./settings";

/**
 * Flat, front-facing figure in a 200 × 390 box. Everything is built from
 * three half-widths (shoulders, waist, hips), so a different silhouette
 * re-fits every garment without new artwork. Points are written for the
 * right half as [offset from the center line, y] and mirrored.
 */
export const VIEWBOX = { width: 200, height: 390 } as const;
const CX = 100;

export interface BodyMetrics {
  shoulder: number;
  waist: number;
  hip: number;
}

export const BODY_METRICS: Record<BodyShape, BodyMetrics> = {
  straight: { shoulder: 34, waist: 27, hip: 30 },
  curvy: { shoulder: 32, waist: 23, hip: 36 },
  broad: { shoulder: 40, waist: 31, hip: 31 },
};

type Pt = readonly [number, number];

const r1 = (n: number) => Math.round(n * 10) / 10;
const fmt = ([x, y]: Pt) => `${r1(x)} ${r1(y)}`;

/** Closed outline from right-half points (top center → bottom center), mirrored. */
function mirrored(points: Pt[]): string {
  const right = points.map(([dx, y]) => [CX + dx, y] as Pt);
  const left = points
    .filter(([dx]) => dx !== 0)
    .map(([dx, y]) => [CX - dx, y] as Pt)
    .reverse();
  return `M${[...right, ...left].map(fmt).join(" L")} Z`;
}

/** Same right-side shape drawn twice (one per arm, leg or foot). */
function pair(points: Pt[]): string {
  const side = (sign: 1 | -1) => `M${points.map(([dx, y]) => fmt([CX + sign * dx, y])).join(" L")} Z`;
  return `${side(1)} ${side(-1)}`;
}

/** Open stroke on both sides. */
function pairLine(points: Pt[]): string {
  const side = (sign: 1 | -1) => `M${points.map(([dx, y]) => fmt([CX + sign * dx, y])).join(" L")}`;
  return `${side(1)} ${side(-1)}`;
}

function line(points: Pt[]): string {
  return `M${points.map(([dx, y]) => fmt([CX + dx, y])).join(" L")}`;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Half-width of the torso at height y. */
export function torsoEdge(m: BodyMetrics, y: number): number {
  if (y <= 102) return m.shoulder;
  if (y <= 190) return lerp(m.shoulder, m.waist, (y - 102) / 88);
  if (y <= 215) return lerp(m.waist, m.hip, (y - 190) / 25);
  return m.hip;
}

/** Outer edge of one leg at height y (from the hip down to the ankle). */
function legOuter(m: BodyMetrics, y: number): number {
  if (y <= 232) return m.hip;
  if (y <= 295) return lerp(m.hip, m.hip - 8, (y - 232) / 63);
  return lerp(m.hip - 8, 20, Math.min(1, (y - 295) / 61));
}

export interface BodyPaths {
  head: { cx: number; cy: number; rx: number; ry: number };
  neck: string;
  torso: string;
  arms: string;
  hands: { cx: number; cy: number; rx: number; ry: number }[];
  legs: string;
  feet: string;
}

export function bodyPaths(m: BodyMetrics): BodyPaths {
  const e = (y: number) => torsoEdge(m, y);
  const S = m.shoulder;
  return {
    head: { cx: CX, cy: 44, rx: 19, ry: 23 },
    neck: mirrored([[0, 60], [7, 60], [8, 96], [0, 96]]),
    torso: mirrored([[0, 90], [8, 90], [S - 4, 95], [S, 102], [e(122), 122], [m.waist, 190], [m.hip, 215], [m.hip - 1, 232], [0, 238]]),
    arms: pair([[S - 2, 98], [S + 6, 106], [S + 10, 170], [S + 12, 234], [S + 3, 236], [S + 1, 170], [e(122), 122]]),
    hands: [1, -1].map((sign) => ({ cx: CX + sign * (S + 7.5), cy: 243, rx: 5.5, ry: 8.5 })),
    legs: pair([[m.hip - 6, 222], [m.hip, 230], [legOuter(m, 295), 295], [20, 356], [7, 356], [4, 295], [1, 238], [1, 222]]),
    feet: pair([[7, 354], [20, 354], [23, 364], [23, 370], [6, 370], [5, 362]]),
  };
}

export interface GarmentShape {
  /** Filled with the garment color. */
  fill: string;
  /** Seams, collars, soles: drawn on top in a darker stroke. */
  details: string;
}

type Builder = (m: BodyMetrics) => GarmentShape;

/** Long sleeve: shoulder → elbow → wrist, outer then inner edge. */
const longSleeve = (m: BodyMetrics, pad: number): Pt[] => [
  [m.shoulder + 10 + pad, 170],
  [m.shoulder + 12 + pad, 232],
  [m.shoulder + 2 - pad / 2, 233],
  [m.shoulder - 1 - pad / 2, 170],
];

function outerwear(m: BodyMetrics, o: { neck: Pt; vBottom: number; hem: number; flare: number }): Pt[] {
  const e = (y: number) => torsoEdge(m, y);
  const S = m.shoulder;
  const sides: Pt[] =
    o.hem > 240
      ? [[m.hip + 5, 228], [m.hip + 5 + o.flare, o.hem]]
      : [[e(o.hem) + 5, o.hem]];
  return [
    [0, o.vBottom],
    o.neck,
    [S - 2, 93],
    [S + 5, 99],
    [S + 14, 170],
    [S + 16, 235],
    [S, 236],
    [S - 2, 170],
    [e(120) + 3, 120],
    [e(190) + 4, 190],
    ...sides,
    [0, o.hem + 1],
  ];
}

const BUILDERS: Record<GarmentKind, Builder> = {
  tshirt: (m) => {
    const e = (y: number) => torsoEdge(m, y);
    return {
      fill: mirrored([[0, 99], [9, 89], [m.shoulder - 3, 94], [m.shoulder + 3, 100], [m.shoulder + 12, 138], [m.shoulder + 2, 143], [e(120) + 1, 120], [e(190) + 2, 190], [m.hip + 3, 222], [0, 224]]),
      details: `${line([[-9, 89], [0, 99], [9, 89]])}`,
    };
  },
  shirt: (m) => {
    const e = (y: number) => torsoEdge(m, y);
    return {
      fill: mirrored([[0, 106], [6, 90], [10, 86], [m.shoulder - 3, 94], [m.shoulder + 3, 100], ...longSleeve(m, 2), [e(120) + 1, 120], [e(190) + 2, 190], [m.hip + 3, 226], [0, 228]]),
      details: [
        pairLine([[10, 86], [8, 98], [0, 106]]),
        line([[0, 106], [0, 228]]),
        pairLine([[m.shoulder + 12, 224], [m.shoulder + 2, 225]]),
      ].join(" "),
    };
  },
  sweater: (m) => {
    const e = (y: number) => torsoEdge(m, y);
    return {
      fill: mirrored([[0, 98], [10, 88], [m.shoulder - 3, 94], [m.shoulder + 3, 100], ...longSleeve(m, 3), [e(120) + 1, 120], [e(190) + 2, 190], [m.hip + 2, 224], [0, 226]]),
      details: [
        line([[-10, 88], [0, 98], [10, 88]]),
        line([[-(m.hip + 2), 216], [m.hip + 2, 216]]),
        pairLine([[m.shoulder + 14, 224], [m.shoulder + 1, 225]]),
      ].join(" "),
    };
  },
  blazer: (m) => ({
    fill: mirrored(outerwear(m, { neck: [9, 87], vBottom: 152, hem: 234, flare: 0 })),
    details: [
      pairLine([[9, 87], [13, 118], [0, 152]]),
      line([[0, 152], [0, 235]]),
      pairLine([[m.waist - 2, 200], [m.waist - 12, 200]]),
    ].join(" "),
  }),
  jacket: (m) => ({
    fill: mirrored(outerwear(m, { neck: [10, 86], vBottom: 96, hem: 222, flare: 0 })),
    details: [
      line([[0, 96], [0, 223]]),
      line([[-(m.hip + 4), 214], [m.hip + 4, 214]]),
      pairLine([[m.waist - 4, 172], [m.waist - 12, 172]]),
    ].join(" "),
  }),
  coat: (m) => ({
    fill: mirrored(outerwear(m, { neck: [9, 86], vBottom: 136, hem: 304, flare: 8 })),
    details: [
      pairLine([[9, 86], [14, 112], [0, 136]]),
      line([[0, 136], [0, 305]]),
      line([[-(m.waist + 6), 196], [m.waist + 6, 196]]),
    ].join(" "),
  }),
  raincoat: (m) => ({
    fill: mirrored(outerwear(m, { neck: [13, 80], vBottom: 96, hem: 290, flare: 6 })),
    details: [
      line([[0, 96], [0, 291]]),
      pairLine([[m.hip - 2, 240], [m.hip - 12, 240]]),
      line([[-13, 80], [0, 92], [13, 80]]),
    ].join(" "),
  }),
  pants: (m) => {
    const top = torsoEdge(m, 196) + 2;
    return {
      fill: mirrored([[0, 196], [top, 196], [m.hip + 3, 228], [legOuter(m, 295) + 3, 295], [22, 352], [5, 352], [3, 295], [0, 242]]),
      details: [line([[-top, 204], [top, 204]]), line([[0, 204], [0, 224]])].join(" "),
    };
  },
  jeans: (m) => {
    const top = torsoEdge(m, 196) + 2;
    return {
      fill: mirrored([[0, 196], [top, 196], [m.hip + 3, 228], [legOuter(m, 295) + 2, 295], [21, 352], [6, 352], [3, 295], [0, 242]]),
      details: [
        line([[-top, 204], [top, 204]]),
        line([[0, 204], [0, 228]]),
        pairLine([[top - 3, 205], [top - 6, 216], [top - 13, 214]]),
      ].join(" "),
    };
  },
  shorts: (m) => {
    const top = torsoEdge(m, 196) + 2;
    return {
      fill: mirrored([[0, 196], [top, 196], [m.hip + 3, 228], [m.hip + 2, 268], [4, 268], [0, 246]]),
      details: line([[-top, 204], [top, 204]]),
    };
  },
  skirt: (m) => {
    const top = torsoEdge(m, 196) + 2;
    return {
      fill: mirrored([[0, 196], [top, 196], [m.hip + 4, 228], [m.hip + 15, 294], [0, 296]]),
      details: [line([[-top, 204], [top, 204]]), pairLine([[top - 8, 204], [m.hip, 294]])].join(" "),
    };
  },
  dress: (m) => {
    const e = (y: number) => torsoEdge(m, y);
    return {
      fill: mirrored([[0, 108], [9, 92], [14, 91], [e(120) + 1, 120], [e(190) + 2, 190], [m.hip + 4, 222], [m.hip + 18, 304], [0, 306]]),
      details: line([[-(e(190) + 2), 190], [0, 194], [e(190) + 2, 190]]),
    };
  },
  sneakers: () => ({
    fill: pair([[5, 349], [21, 349], [24, 361], [25, 372], [4, 372], [4, 359]]),
    details: [pairLine([[4, 366], [25, 366]]), pairLine([[9, 353], [17, 353]]), pairLine([[9, 357], [18, 357]])].join(" "),
  }),
  boots: (m) => ({
    fill: pair([[3, 312], [legOuter(m, 312) + 2, 312], [22, 350], [25, 361], [25, 372], [4, 372], [3.5, 350]]),
    details: [pairLine([[4, 367], [25, 367]]), pairLine([[3, 318], [legOuter(m, 318) + 2, 318]])].join(" "),
  }),
  loafers: () => ({
    fill: pair([[5, 357], [21, 357], [24, 365], [24, 372], [5, 372], [4, 364]]),
    details: [pairLine([[5, 368], [24, 368]]), pairLine([[8, 361], [19, 361]])].join(" "),
  }),
  heels: () => ({
    fill: pair([[6, 353], [20, 353], [23, 363], [22, 372], [9, 371], [5, 362]]),
    details: pairLine([[7, 364], [7, 378]]),
  }),
};

export function garmentShape(kind: GarmentKind, m: BodyMetrics): GarmentShape {
  return BUILDERS[kind](m);
}

export interface HairPaths {
  /** Drawn behind the head (long hair). */
  back: string | null;
  /** Drawn over the head. */
  front: string | null;
  bun: { cx: number; cy: number; r: number } | null;
}

export function hairPaths(style: HairStyle): HairPaths {
  const cap = "M81 46 Q78 17 100 18 Q122 17 119 46 Q114 31 100 30 Q86 31 81 46 Z";
  switch (style) {
    case "short":
      return { back: null, front: cap, bun: null };
    case "long":
      return { back: "M81 34 Q80 14 100 15 Q120 14 119 34 L125 112 Q100 120 75 112 Z", front: cap, bun: null };
    case "bun":
      return { back: null, front: cap, bun: { cx: 100, cy: 15, r: 9 } };
    case "none":
      return { back: null, front: null, bun: null };
  }
}
