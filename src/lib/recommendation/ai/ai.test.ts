import { describe, expect, it } from "vitest";
import { TEST_WARDROBE } from "@/lib/recommendation/testWardrobe";
import { weather } from "../testUtils";
import type { RecommendationInput } from "../types";
import { applyAiPicks, buildCandidatePool, buildCandidates, MAX_CANDIDATES, PER_OCCASION } from "./picks";
import { fromRecommendRequest, MAX_NOTE_LENGTH, RecommendRequestSchema, toRecommendRequest } from "./request";

const NOW = new Date("2026-11-28T12:00:00Z");
const input: Omit<RecommendationInput, "occasion"> = {
  garments: TEST_WARDROBE,
  weather: weather({ morning: 12, afternoon: 18, rain: 60 }),
  recentOutfits: [],
  now: NOW,
  note: "  Cena   con amigos en una terraza ",
};

const pool = () => buildCandidatePool(input);
/** Short ids of the pool's candidates for one occasion. */
const idsFor = (occasion: string) => pool().candidates.filter((c) => c.occasion === occasion).map((c) => c.id);

describe("recommend request", () => {
  it("round-trips through the wire format without photos or dates", () => {
    const body = toRecommendRequest({ ...input, garments: [{ ...TEST_WARDROBE[0], photoId: "secret-photo" }] });
    expect(JSON.stringify(body)).not.toContain("secret-photo");
    expect(body.note).toBe("Cena con amigos en una terraza");
    const parsed = RecommendRequestSchema.parse(JSON.parse(JSON.stringify(body)));
    const back = fromRecommendRequest(parsed, NOW);
    expect(back.optionalOuterwear).toBe(true);
    expect(back.garments[0].name).toBe(TEST_WARDROBE[0].name);
  });

  it("does not widen the pool without a note", () => {
    const body = RecommendRequestSchema.parse(toRecommendRequest({ ...input, note: "   " }));
    expect(fromRecommendRequest(body, NOW).optionalOuterwear).toBe(false);
  });

  it("rejects oversized or malformed bodies", () => {
    const body = toRecommendRequest(input);
    expect(RecommendRequestSchema.safeParse({ ...body, note: "x".repeat(MAX_NOTE_LENGTH + 1) }).success).toBe(false);
    expect(RecommendRequestSchema.safeParse({ ...body, garments: Array(121).fill(body.garments[0]) }).success).toBe(false);
    expect(RecommendRequestSchema.safeParse({ ...body, weather: { ...body.weather, temperatureNow: 500 } }).success).toBe(false);
  });
});

describe("buildCandidatePool", () => {
  it("keeps a few varied outfits per occasion and lists the ones it cannot dress", () => {
    const sportOnly = TEST_WARDROBE.filter((g) => g.occasions.includes("sport"));
    const p = buildCandidatePool({ ...input, garments: sportOnly });
    expect(new Set(p.candidates.map((c) => c.occasion))).toEqual(new Set(["sport"]));
    expect(p.insufficient.map((i) => i.occasion).sort()).toEqual(["casual", "dinner", "formal", "office"]);
  });

  it("numbers candidates c1.. and keeps at most three per occasion, all different", () => {
    const p = pool();
    expect(p.candidates.map((c) => c.id)).toEqual(p.candidates.map((_, i) => `c${i + 1}`));
    for (const occasion of new Set(p.candidates.map((c) => c.occasion))) {
      const ofOccasion = p.candidates.filter((c) => c.occasion === occasion);
      expect(ofOccasion.length).toBeLessThanOrEqual(PER_OCCASION);
      expect(new Set(ofOccasion.map((c) => c.outfit.id)).size).toBe(ofOccasion.length);
    }
  });

  it("varies the options: the second changes at least two pieces when it can", () => {
    const [first, second] = pool().candidates.filter((c) => c.occasion === "dinner");
    const shared = second.outfit.id.split("+").filter((id) => first.outfit.id.split("+").includes(id)).length;
    expect(first.outfit.id.split("+").length - shared).toBeGreaterThanOrEqual(2);
  });
});

describe("buildCandidates", () => {
  it("lists at most 15 candidates with short ids, their occasion and no garment ids", () => {
    const candidates = buildCandidates(pool());
    expect(candidates.length).toBeLessThanOrEqual(MAX_CANDIDATES);
    expect(candidates[0].candidate).toBe("c1");
    expect(candidates[0].occasion).toBeTruthy();
    expect(JSON.stringify(candidates)).not.toContain("s-");
  });
});

describe("applyAiPicks", () => {
  it("returns the occasion and the picks in the model's order with its reasons", () => {
    const p = pool();
    const [d1, d2] = idsFor("dinner");
    const result = applyAiPicks(p, {
      occasion: "dinner",
      picks: [
        { candidate: d2, reasons: ["  Va perfecto para   una terraza. ", ""] },
        { candidate: d1, reasons: ["Elegante y cómodo."] },
      ],
    })!;
    const byId = new Map(p.candidates.map((c) => [c.id, c.outfit]));
    expect(result.occasion).toBe("dinner");
    expect(result.outfits.map((o) => o.id)).toEqual([byId.get(d2)!.id, byId.get(d1)!.id]);
    expect(result.outfits[0].reasons).toEqual([{ code: "freeText", text: "Va perfecto para una terraza." }]);
  });

  it("keeps the rule facts (violations, score) of each pick", () => {
    const p = pool();
    const [d1] = idsFor("dinner");
    const original = p.candidates.find((c) => c.id === d1)!.outfit;
    const result = applyAiPicks(p, { occasion: "dinner", picks: [{ candidate: d1, reasons: ["Linda opción."] }] })!;
    expect(result.outfits[0].violations).toEqual(original.violations);
    expect(result.outfits[0].score).toBe(original.score);
  });

  it("ignores unknown, repeated and other-occasion candidates and caps at two", () => {
    const p = pool();
    const dinner = idsFor("dinner");
    const office = idsFor("office");
    const result = applyAiPicks(p, {
      occasion: "dinner",
      picks: ["c99", "x1", office[0], dinner[0], dinner[0], dinner[1], dinner[2]].map((candidate) => ({ candidate, reasons: ["ok"] })),
    })!;
    expect(result.outfits).toHaveLength(2);
    const byId = new Map(p.candidates.map((c) => [c.id, c.outfit.id]));
    expect(result.outfits.map((o) => o.id)).toEqual([byId.get(dinner[0]), byId.get(dinner[1])]);
  });

  it("falls back to the rule reasons when the model gives none", () => {
    const p = pool();
    const [d1] = idsFor("dinner");
    const result = applyAiPicks(p, { occasion: "dinner", picks: [{ candidate: d1, reasons: [] }] })!;
    expect(result.outfits[0].reasons).toEqual(p.candidates.find((c) => c.id === d1)!.outfit.reasons);
  });

  it("returns no outfits when the chosen occasion has no valid pick", () => {
    const result = applyAiPicks(pool(), { occasion: "formal", picks: [] })!;
    expect(result).toEqual({ occasion: "formal", outfits: [] });
  });

  it("returns null when the answer does not follow the schema", () => {
    const p = pool();
    expect(applyAiPicks(p, null)).toBeNull();
    expect(applyAiPicks(p, { nope: true })).toBeNull();
    expect(applyAiPicks(p, { picks: [] })).toBeNull();
    expect(applyAiPicks(p, { occasion: "party", picks: [] })).toBeNull();
  });

  it("truncates very long reasons", () => {
    const [d1] = idsFor("dinner");
    const result = applyAiPicks(pool(), { occasion: "dinner", picks: [{ candidate: d1, reasons: ["a".repeat(500)] }] })!;
    const first = result.outfits[0].reasons[0];
    expect(first.code === "freeText" && first.text.length).toBe(180);
  });
});
