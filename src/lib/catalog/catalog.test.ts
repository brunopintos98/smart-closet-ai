import { describe, expect, it } from "vitest";
import { isJpeg, readJpegSize } from "./jpeg";
import { CATALOG_MAX_BYTES, validateCatalogImage } from "./limits";
import { mainItem, normalizeBox, normalizeCatalogOutput } from "./schema";

/** Smallest JPEG-like header with an SOF0 frame of the given size. */
function fakeJpeg(width: number, height: number, padTo = 0): Uint8Array {
  const app0 = [0xff, 0xe0, 0x00, 0x10, ...new Array(14).fill(0)];
  const sof0 = [0xff, 0xc0, 0x00, 0x11, 0x08, height >> 8, height & 0xff, width >> 8, width & 0xff, ...new Array(10).fill(0)];
  const bytes = [0xff, 0xd8, ...app0, ...sof0, 0xff, 0xd9];
  const out = new Uint8Array(Math.max(bytes.length, padTo));
  out.set(bytes);
  return out;
}

describe("readJpegSize", () => {
  it("reads width and height from the frame header", () => {
    expect(readJpegSize(fakeJpeg(1024, 768))).toEqual({ width: 1024, height: 768 });
  });

  it("rejects non-JPEG data", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(isJpeg(png)).toBe(false);
    expect(readJpegSize(png)).toBeNull();
  });

  it("returns null for a truncated header", () => {
    expect(readJpegSize(fakeJpeg(1024, 768).slice(0, 12))).toBeNull();
  });
});

describe("validateCatalogImage", () => {
  it("accepts the client's compressed photos", () => {
    expect(validateCatalogImage(fakeJpeg(1024, 768), readJpegSize)).toBeNull();
  });

  it("rejects empty, oversized and huge-resolution images", () => {
    expect(validateCatalogImage(new Uint8Array(), readJpegSize)).toBe("badImage");
    expect(validateCatalogImage(fakeJpeg(800, 600, CATALOG_MAX_BYTES + 1), readJpegSize)).toBe("tooLarge");
    expect(validateCatalogImage(fakeJpeg(4000, 3000), readJpegSize)).toBe("tooLarge");
  });

  it("rejects anything that is not a JPEG", () => {
    expect(validateCatalogImage(new TextEncoder().encode("hola, no soy una foto"), readJpegSize)).toBe("badImage");
  });
});

describe("normalizeCatalogOutput", () => {
  const size = { width: 768, height: 1024 };
  const item = {
    name: "  Camisa   a cuadros ",
    category: "top",
    kind: "shirt",
    color: "green",
    pattern: "checked",
    warmth: "light",
    formality: 2,
    occasions: ["casual", "casual", "dinner"],
    rainFriendly: true,
    box: { x1: 100, y1: 200, x2: 600, y2: 640 },
  };
  const out = (...items: unknown[]) => normalizeCatalogOutput({ items }, size);

  it("keeps every valid item, cleaning names and duplicate occasions", () => {
    const [shirt, jeans] = out(item, { ...item, name: "Jean negro", category: "bottom", kind: "jeans", color: "black" });
    expect(shirt).toEqual({
      name: "Camisa a cuadros",
      category: "top",
      kind: "shirt",
      color: "green",
      pattern: "checked",
      warmth: "light",
      formality: 2,
      occasions: ["casual", "dinner"],
      rainFriendly: true,
      box: { x: 100, y: 200, width: 500, height: 440 },
    });
    expect(jeans.name).toBe("Jean negro");
  });

  it("drops only the invalid items", () => {
    const result = out(item, { ...item, color: "fucsia" }, { ...item, name: "   " }, null);
    expect(result).toHaveLength(1);
  });

  it("returns an empty list when nothing is usable", () => {
    expect(out()).toEqual([]);
    expect(normalizeCatalogOutput(null, size)).toEqual([]);
    expect(normalizeCatalogOutput({ items: "nope" }, size)).toEqual([]);
  });

  it("caps the number of items", () => {
    expect(out(...Array.from({ length: 12 }, () => item))).toHaveLength(8);
  });

  it("keeps an item whose pattern is missing or unknown, without a pattern", () => {
    const noPattern = Object.fromEntries(Object.entries(item).filter(([key]) => key !== "pattern"));
    expect(out(noPattern)[0].pattern).toBeUndefined();
    expect(out({ ...item, pattern: "paisley" })).toHaveLength(1);
    expect(out({ ...item, pattern: "paisley" })[0].pattern).toBeUndefined();
  });

  it("clamps formality and drops a kind that does not match the category", () => {
    expect(out({ ...item, formality: 9 })[0].formality).toBe(5);
    expect(out({ ...item, category: "footwear", kind: "dress" })[0].kind).toBeUndefined();
  });
});

describe("normalizeBox", () => {
  const size = { width: 768, height: 1024 };

  it("clamps to the image and fixes swapped corners", () => {
    expect(normalizeBox({ x1: 800, y1: 1100, x2: -20, y2: 900 }, size)).toEqual({ x: 0, y: 900, width: 768, height: 124 });
  });

  it("discards tiny or non-finite boxes", () => {
    expect(normalizeBox({ x1: 10, y1: 10, x2: 20, y2: 300 }, size)).toBeUndefined();
    expect(normalizeBox({ x1: Number.NaN, y1: 0, x2: 100, y2: 100 }, size)).toBeUndefined();
  });
});

describe("mainItem", () => {
  it("picks the item with the largest box", () => {
    const base = normalizeCatalogOutput({ items: [] }, { width: 1, height: 1 });
    expect(mainItem(base)).toBeUndefined();
    const small = { name: "a", box: { x: 0, y: 0, width: 50, height: 50 } } as Parameters<typeof mainItem>[0][number];
    const big = { name: "b", box: { x: 0, y: 0, width: 300, height: 300 } } as Parameters<typeof mainItem>[0][number];
    expect(mainItem([small, big])?.name).toBe("b");
  });
});
