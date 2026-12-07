import { describe, expect, it } from "vitest";
import type { Garment } from "@/types/wardrobe";
import { outfitKey } from "../recommendation/rules";
import { TEST_WARDROBE } from "../recommendation/testWardrobe";
import {
  isCompleteOutfit,
  isWornOutfit,
  localDay,
  resolveWorn,
  slotsFromPieces,
  toggleGarment,
  wornKey,
  type WornOutfit,
} from "./worn";

const g = (id: string): Garment => {
  const found = TEST_WARDROBE.find((x) => x.id === id);
  if (!found) throw new Error(id);
  return found;
};

const office = { top: g("s-shirt-lightblue"), bottom: g("s-trousers-black"), footwear: g("s-loafers-suede"), outerwear: g("s-blazer-navy") };
const worn = (slots = slotsFromPieces(office)): WornOutfit => ({ slots, occasion: "office", day: "2026-12-07", origin: "recommendation" });

describe("worn outfit", () => {
  it("uses the same key as the recommender, so saves and repeats line up", () => {
    expect(wornKey(slotsFromPieces(office))).toBe(outfitKey(office));
  });

  it("resolves ids against the current wardrobe, picking up edits", () => {
    const edited = TEST_WARDROBE.map((x) => (x.id === "s-shirt-lightblue" ? { ...x, color: "pink" as const } : x));
    expect(resolveWorn(worn(), edited)?.top?.color).toBe("pink");
  });

  it("forgets the outfit when one of its garments was deleted", () => {
    expect(resolveWorn(worn(), TEST_WARDROBE.filter((x) => x.id !== "s-loafers-suede"))).toBeNull();
  });

  it("returns null when nothing is worn", () => {
    expect(resolveWorn(null, TEST_WARDROBE)).toBeNull();
    expect(resolveWorn(worn({}), TEST_WARDROBE)).toBeNull();
  });

  it("swaps a garment in its own slot", () => {
    expect(toggleGarment(slotsFromPieces(office), g("s-sweater-gray")).top).toBe("s-sweater-gray");
  });

  it("takes a garment off when it is picked again", () => {
    expect(toggleGarment(slotsFromPieces(office), g("s-blazer-navy")).outerwear).toBeUndefined();
  });

  it("never wears a dress together with a top or bottom", () => {
    const withDress = toggleGarment(slotsFromPieces(office), g("s-dress-black"));
    expect(withDress).toEqual({ onePiece: "s-dress-black", footwear: "s-loafers-suede", outerwear: "s-blazer-navy" });
    expect(toggleGarment(withDress, g("s-jeans"))).toEqual({ bottom: "s-jeans", footwear: "s-loafers-suede", outerwear: "s-blazer-navy" });
  });

  it("knows when an outfit is complete enough to save", () => {
    expect(isCompleteOutfit(office)).toBe(true);
    expect(isCompleteOutfit({ onePiece: g("s-dress-black"), footwear: g("s-boots-black") })).toBe(true);
    expect(isCompleteOutfit({ top: g("s-tee-white"), footwear: g("s-sneakers-white") })).toBe(false);
    expect(isCompleteOutfit({ top: g("s-tee-white"), bottom: g("s-jeans") })).toBe(false);
  });

  it("formats the local day", () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });

  it("validates what comes back from storage", () => {
    expect(isWornOutfit(worn())).toBe(true);
    expect(isWornOutfit(null)).toBe(true);
    expect(isWornOutfit({ ...worn(), origin: "magic" })).toBe(false);
    expect(isWornOutfit({ ...worn(), slots: { hat: "x" } })).toBe(false);
    expect(isWornOutfit({ ...worn(), day: "yesterday" })).toBe(false);
  });
});
