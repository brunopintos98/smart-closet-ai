import { describe, expect, it } from "vitest";
import { SAMPLE_WARDROBE } from "@/lib/wardrobe/sampleWardrobe";
import { recommendOutfits } from "../ruleBasedRecommender";
import { weather } from "../testUtils";
import type { RecommendationInput } from "../types";
import { applyAiPicks, buildCandidates, MAX_CANDIDATES } from "./picks";
import { fromRecommendRequest, MAX_NOTE_LENGTH, RecommendRequestSchema, toRecommendRequest } from "./request";

const NOW = new Date("2026-11-28T12:00:00Z");
const input: RecommendationInput = {
  garments: SAMPLE_WARDROBE,
  occasion: "dinner",
  weather: weather({ morning: 12, afternoon: 18, rain: 60 }),
  recentOutfits: [],
  now: NOW,
  note: "  Cena   con amigos en una terraza ",
};

function ranked() {
  const r = recommendOutfits(input);
  if (r.status !== "ok") throw new Error("expected ok");
  return r.outfits;
}

describe("recommend request", () => {
  it("round-trips through the wire format without photos or dates", () => {
    const body = toRecommendRequest({ ...input, garments: [{ ...SAMPLE_WARDROBE[0], photoId: "secret-photo" }] });
    expect(JSON.stringify(body)).not.toContain("secret-photo");
    expect(body.note).toBe("Cena con amigos en una terraza");
    const parsed = RecommendRequestSchema.parse(JSON.parse(JSON.stringify(body)));
    const back = fromRecommendRequest(parsed, NOW);
    expect(back.optionalOuterwear).toBe(true);
    expect(back.garments[0].name).toBe(SAMPLE_WARDROBE[0].name);
  });

  it("does not widen the pool without a note", () => {
    const body = RecommendRequestSchema.parse(toRecommendRequest({ ...input, note: "   " }));
    expect(fromRecommendRequest(body, NOW).optionalOuterwear).toBe(false);
  });

  it("rejects oversized or malformed bodies", () => {
    const body = toRecommendRequest(input);
    expect(RecommendRequestSchema.safeParse({ ...body, note: "x".repeat(MAX_NOTE_LENGTH + 1) }).success).toBe(false);
    expect(RecommendRequestSchema.safeParse({ ...body, garments: Array(121).fill(body.garments[0]) }).success).toBe(false);
    expect(RecommendRequestSchema.safeParse({ ...body, occasion: "party" }).success).toBe(false);
    expect(RecommendRequestSchema.safeParse({ ...body, weather: { ...body.weather, temperatureNow: 500 } }).success).toBe(false);
  });
});

describe("buildCandidates", () => {
  it("lists at most 15 candidates with short ids and no garment ids", () => {
    const candidates = buildCandidates(ranked());
    expect(candidates.length).toBeLessThanOrEqual(MAX_CANDIDATES);
    expect(candidates[0].candidate).toBe("c1");
    expect(JSON.stringify(candidates)).not.toContain("s-");
  });
});

describe("applyAiPicks", () => {
  it("puts the picks first with the model's reasons and keeps the rest in rule order", () => {
    const outfits = ranked();
    const result = applyAiPicks(outfits, {
      picks: [
        { candidate: "c3", reasons: ["  Va perfecto para   una terraza. ", ""] },
        { candidate: "c1", reasons: ["Elegante y cómodo."] },
      ],
    })!;
    expect(result[0].id).toBe(outfits[2].id);
    expect(result[0].reasons).toEqual([{ code: "freeText", text: "Va perfecto para una terraza." }]);
    expect(result[1].id).toBe(outfits[0].id);
    expect(result[2].id).toBe(outfits[1].id);
    expect(result).toHaveLength(outfits.length);
    expect(new Set(result.map((o) => o.id)).size).toBe(outfits.length);
  });

  it("keeps the rule facts (violations) of each pick", () => {
    const outfits = ranked();
    const result = applyAiPicks(outfits, { picks: [{ candidate: "c2", reasons: ["Linda opción."] }] })!;
    expect(result[0].violations).toEqual(outfits[1].violations);
    expect(result[0].score).toBe(outfits[1].score);
  });

  it("ignores unknown, out-of-range and repeated candidates and caps the picks", () => {
    const outfits = ranked();
    const result = applyAiPicks(outfits, {
      picks: ["c99", "x1", "c2", "c2", "c4", "c5", "c6"].map((candidate) => ({ candidate, reasons: ["ok"] })),
    })!;
    expect(result.slice(0, 3).map((o) => o.id)).toEqual([outfits[1].id, outfits[3].id, outfits[4].id]);
    expect(result[3].reasons.every((r) => r.code !== "freeText")).toBe(true);
  });

  it("falls back to the rule reasons when the model gives none", () => {
    const outfits = ranked();
    const result = applyAiPicks(outfits, { picks: [{ candidate: "c1", reasons: [] }] })!;
    expect(result[0].reasons).toEqual(outfits[0].reasons);
  });

  it("returns null when nothing valid was picked", () => {
    const outfits = ranked();
    expect(applyAiPicks(outfits, { picks: [] })).toBeNull();
    expect(applyAiPicks(outfits, { picks: [{ candidate: "c999", reasons: ["x"] }] })).toBeNull();
    expect(applyAiPicks(outfits, null)).toBeNull();
    expect(applyAiPicks(outfits, { nope: true })).toBeNull();
  });

  it("truncates very long reasons", () => {
    const result = applyAiPicks(ranked(), { picks: [{ candidate: "c1", reasons: ["a".repeat(500)] }] })!;
    const first = result[0].reasons[0];
    expect(first.code === "freeText" && first.text.length).toBe(180);
  });
});
