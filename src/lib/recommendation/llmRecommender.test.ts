import { describe, expect, it } from "vitest";
import { SAMPLE_WARDROBE } from "@/lib/wardrobe/sampleWardrobe";
import { LlmRecommender } from "./llmRecommender";
import { RuleBasedRecommender } from "./ruleBasedRecommender";
import { weather } from "./testUtils";
import type { RecommendationInput } from "./types";

const input: RecommendationInput = {
  garments: SAMPLE_WARDROBE,
  occasion: "office",
  weather: weather(),
  recentOutfits: [],
  now: new Date("2026-11-28T12:00:00Z"),
  note: "Reunión con clientes",
};
const rules = new RuleBasedRecommender();

describe("LlmRecommender", () => {
  it("returns the server's AI result and sends no photos", async () => {
    const aiResult = { ...(await rules.recommend(input)), engine: "ai" };
    let sent = "";
    const engine = new LlmRecommender(rules, async (_url, init) => {
      sent = String(init.body);
      return Response.json(aiResult);
    });
    const result = await engine.recommend({ ...input, garments: [{ ...SAMPLE_WARDROBE[0], photoId: "p1" }, ...SAMPLE_WARDROBE.slice(1)] });
    expect(result.status === "ok" && result.engine).toBe("ai");
    expect(sent).not.toContain("photoId");
    expect(JSON.parse(sent).note).toBe("Reunión con clientes");
  });

  it.each([
    ["a network error", async () => { throw new TypeError("offline"); }],
    ["an HTTP error", async () => new Response("boom", { status: 500 })],
    ["an unexpected body", async () => Response.json({ status: "ok", outfits: [] })],
    ["invalid JSON", async () => new Response("not json", { status: 200 })],
  ])("falls back to the rules on %s", async (_label, fetcher) => {
    const result = await new LlmRecommender(rules, fetcher).recommend(input);
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.engine).toBe("rules");
      expect(result.fallbackReason).toBe("unavailable");
      expect(result.outfits.length).toBeGreaterThan(0);
    }
  });

  it("passes through the server's cold-start answer", async () => {
    const insufficient = { status: "insufficient", occasion: "office", missing: ["footwear"] };
    const result = await new LlmRecommender(rules, async () => Response.json(insufficient)).recommend(input);
    expect(result).toEqual(insufficient);
  });
});

describe("getRecommender", () => {
  it("stays on the device unless AI was confirmed", async () => {
    const { getRecommender } = await import("./index");
    expect(getRecommender({ ai: false }).id).toBe("rule-based-v1");
    expect(getRecommender({ ai: true }).id).toBe("llm-v2");
  });
});
