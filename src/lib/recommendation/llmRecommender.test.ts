import { describe, expect, it } from "vitest";
import { TEST_WARDROBE } from "@/lib/recommendation/testWardrobe";
import { LlmRecommender, rehydrateGarments } from "./llmRecommender";
import { recommendOutfits } from "./ruleBasedRecommender";
import { weather } from "./testUtils";
import type { RecommendationResult, StylistRequest } from "./types";

const request: StylistRequest = {
  garments: TEST_WARDROBE,
  weather: weather(),
  recentOutfits: [],
  now: new Date("2026-11-28T12:00:00Z"),
  note: "Reunión con clientes",
};

/** A server answer built from the rules, the way the route shapes it. */
function serverOk(): RecommendationResult {
  const rules = recommendOutfits({ ...request, occasion: "office" });
  if (rules.status !== "ok") throw new Error("expected ok");
  return { ...rules, outfits: rules.outfits.slice(0, 2) };
}

describe("LlmRecommender", () => {
  it("returns the server's answer and sends no photos and no occasion", async () => {
    let sent = "";
    const engine = new LlmRecommender(async (_url, init) => {
      sent = String(init.body);
      return Response.json(serverOk());
    });
    const result = await engine.recommend({ ...request, garments: [{ ...TEST_WARDROBE[0], photoId: "p1" }, ...TEST_WARDROBE.slice(1)] });
    expect(result.status).toBe("ok");
    expect(result.status === "ok" && result.occasion).toBe("office");
    expect(sent).not.toContain("photoId");
    expect(JSON.parse(sent).note).toBe("Reunión con clientes");
    expect(JSON.parse(sent).occasion).toBeUndefined();
  });

  it.each([
    ["a network error", async () => { throw new TypeError("offline"); }],
    ["an HTTP error", async () => new Response("boom", { status: 500 })],
    ["an unexpected body", async () => Response.json({ status: "ok", outfits: [] })],
    ["an unknown error reason", async () => Response.json({ status: "error", reason: "weird" })],
    ["invalid JSON", async () => new Response("not json", { status: 200 })],
  ])("reports an error (no rules fallback) on %s", async (_label, fetcher) => {
    const result = await new LlmRecommender(fetcher).recommend(request);
    expect(result).toEqual({ status: "error", reason: "unavailable" });
  });

  it.each(["disabled", "dailyLimit", "unavailable"] as const)("passes through the server's %s error", async (reason) => {
    const result = await new LlmRecommender(async () => Response.json({ status: "error", reason })).recommend(request);
    expect(result).toEqual({ status: "error", reason });
  });

  it("passes through the server's cold-start answer", async () => {
    const insufficient = { status: "insufficient", occasion: "office", missing: ["footwear"] };
    const result = await new LlmRecommender(async () => Response.json(insufficient)).recommend(request);
    expect(result).toEqual(insufficient);
  });
});

describe("getRecommender", () => {
  it("always asks the AI", async () => {
    const { getRecommender } = await import("./index");
    expect(getRecommender().id).toBe("llm-v3");
  });
});

describe("rehydrateGarments", () => {
  it("puts the user's photos back on the server's photo-free pieces", () => {
    const withPhotos = TEST_WARDROBE.map((g) => ({ ...g, photoId: `photo-${g.id}` }));
    const result = rehydrateGarments(serverOk(), withPhotos);
    if (result.status !== "ok") throw new Error("expected ok");
    for (const o of result.outfits) {
      for (const g of Object.values(o.pieces)) expect(g?.photoId).toBe(`photo-${g?.id}`);
      expect("onePiece" in o.pieces || "top" in o.pieces).toBe(true);
    }
  });

  it("is applied to the server answer", async () => {
    const withPhotos = TEST_WARDROBE.map((g) => ({ ...g, photoId: `photo-${g.id}` }));
    const result = await new LlmRecommender(async () => Response.json(serverOk())).recommend({ ...request, garments: withPhotos });
    if (result.status !== "ok") throw new Error("expected ok");
    expect(result.outfits[0].pieces.footwear.photoId).toMatch(/^photo-/);
  });
});
