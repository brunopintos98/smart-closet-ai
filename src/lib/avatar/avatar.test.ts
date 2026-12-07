import { describe, expect, it } from "vitest";
import { GARMENT_KINDS, type Garment } from "@/types/wardrobe";
import { TEST_WARDROBE } from "../recommendation/testWardrobe";
import { BODY_METRICS, bodyPaths, garmentShape, hairPaths, torsoEdge } from "./geometry";
import { resolveKind } from "./kinds";
import { patternInk } from "./patterns";
import { avatarLayers, piecesFromGarments } from "./layers";
import { BODY_SHAPES, DEFAULT_AVATAR, HAIR_STYLES, isAvatarSettings, parseAvatarSettings } from "./settings";

const g = (id: string): Garment => {
  const found = TEST_WARDROBE.find((x) => x.id === id);
  if (!found) throw new Error(id);
  return found;
};

describe("avatarLayers", () => {
  const office = {
    top: g("s-shirt-lightblue"),
    bottom: g("s-trousers-black"),
    footwear: g("s-loafers-suede"),
    outerwear: g("s-blazer-navy"),
  };

  it("draws back to front: bottom, shoes, top, outer layer", () => {
    expect(avatarLayers(office).map((l) => l.slot)).toEqual(["bottom", "footwear", "top", "outerwear"]);
  });

  it("hides the outer layer when asked, without touching the rest", () => {
    expect(avatarLayers(office, { showOuterwear: false }).map((l) => l.slot)).toEqual(["bottom", "footwear", "top"]);
  });

  it("puts a dress over the shoes and under the coat", () => {
    const layers = avatarLayers({ onePiece: g("s-dress-black"), footwear: g("s-boots-black"), outerwear: g("s-coat-camel") });
    expect(layers.map((l) => l.slot)).toEqual(["footwear", "onePiece", "outerwear"]);
  });

  it("never draws a top or bottom under a dress", () => {
    const layers = avatarLayers({ onePiece: g("s-dress-black"), top: g("s-tee-white"), bottom: g("s-jeans"), footwear: g("s-sneakers-white") });
    expect(layers.map((l) => l.slot)).toEqual(["footwear", "onePiece"]);
  });

  it("carries kind and color from the garment", () => {
    const [shoes] = avatarLayers({ footwear: g("s-sneakers-white") });
    expect(shoes).toEqual({ slot: "footwear", garmentId: "s-sneakers-white", kind: "sneakers", color: "white", pattern: undefined });
  });

  it("carries the pattern so the avatar can draw it", () => {
    const [top] = avatarLayers({ top: { ...g("s-shirt-lightblue"), pattern: "striped" } });
    expect(top.pattern).toBe("striped");
  });

  it("returns nothing without an outfit", () => {
    expect(avatarLayers(null)).toEqual([]);
  });
});

describe("piecesFromGarments", () => {
  it("rebuilds the slots of a saved outfit from its garments", () => {
    const pieces = piecesFromGarments([g("s-blazer-navy"), g("s-shirt-lightblue"), g("s-trousers-black"), g("s-loafers-suede")]);
    expect(avatarLayers(pieces).map((l) => l.garmentId)).toEqual(["s-trousers-black", "s-loafers-suede", "s-shirt-lightblue", "s-blazer-navy"]);
  });
});

describe("resolveKind", () => {
  it("uses the category default when the kind is missing", () => {
    expect(resolveKind("bottom", undefined)).toBe("pants");
  });

  it("ignores a kind from another category", () => {
    expect(resolveKind("footwear", "dress")).toBe("sneakers");
  });

  it("keeps a valid kind", () => {
    expect(resolveKind("outerwear", "raincoat")).toBe("raincoat");
  });
});

describe("geometry", () => {
  const finite = (d: string) => !/NaN|Infinity|undefined/.test(d);

  it("builds every garment for every body without invalid numbers", () => {
    for (const shape of BODY_SHAPES) {
      const m = BODY_METRICS[shape];
      for (const kind of GARMENT_KINDS) {
        const s = garmentShape(kind, m);
        expect(s.fill.startsWith("M"), `${kind}/${shape}`).toBe(true);
        expect(finite(s.fill) && finite(s.details), `${kind}/${shape}`).toBe(true);
      }
      expect(Object.values(bodyPaths(m)).every((p) => finite(JSON.stringify(p)))).toBe(true);
    }
  });

  it("follows the silhouette: hips wider on curvy, shoulders wider on broad", () => {
    expect(torsoEdge(BODY_METRICS.curvy, 230)).toBeGreaterThan(torsoEdge(BODY_METRICS.straight, 230));
    expect(torsoEdge(BODY_METRICS.broad, 100)).toBeGreaterThan(torsoEdge(BODY_METRICS.straight, 100));
  });

  it("refits a garment when the body changes", () => {
    expect(garmentShape("pants", BODY_METRICS.curvy).fill).not.toBe(garmentShape("pants", BODY_METRICS.straight).fill);
  });

  it("has a drawing for every hair style", () => {
    for (const style of HAIR_STYLES) expect(hairPaths(style)).toBeDefined();
    expect(hairPaths("none")).toEqual({ back: null, front: null, bun: null });
  });
});

describe("parseAvatarSettings", () => {
  it("falls back to defaults for missing or unknown values", () => {
    expect(parseAvatarSettings(null)).toEqual(DEFAULT_AVATAR);
    expect(parseAvatarSettings({ skin: "blue", hair: "long" })).toEqual({ ...DEFAULT_AVATAR, hair: "long" });
  });
});

describe("isAvatarSettings", () => {
  it("accepts a complete object and rejects partial or unknown values", () => {
    expect(isAvatarSettings(DEFAULT_AVATAR)).toBe(true);
    expect(isAvatarSettings({ ...DEFAULT_AVATAR, body: "curvy" })).toBe(true);
    expect(isAvatarSettings({ skin: "medium" })).toBe(false);
    expect(isAvatarSettings({ ...DEFAULT_AVATAR, hair: "mohawk" })).toBe(false);
    expect(isAvatarSettings("medium")).toBe(false);
  });
});

describe("patternInk", () => {
  it("uses dark marks on light fabric and light marks on dark fabric", () => {
    expect(patternInk("#f4f2ee")).toMatch(/^rgba\(0,0,0/);
    expect(patternInk("#1f1f1f")).toMatch(/^rgba\(255,255,255/);
  });
});
