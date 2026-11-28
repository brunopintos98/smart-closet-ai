import { connection, type NextRequest } from "next/server";
import { applyAiPicks } from "@/lib/recommendation/ai/picks";
import { fromRecommendRequest, MAX_BODY_BYTES, RecommendRequestSchema } from "@/lib/recommendation/ai/request";
import { recommendOutfits } from "@/lib/recommendation/ruleBasedRecommender";
import type { AiFallbackReason, RecommendationResult } from "@/lib/recommendation/types";
import { isAnthropicConfigured } from "@/lib/server/aiConfig";
import { QuotaUnavailableError, quotaBackend, reserveDailySlot } from "@/lib/server/dailyQuota";
import { pickOutfitsWithAi } from "@/lib/server/recommendService";

export const maxDuration = 30;

const NO_STORE = { "cache-control": "no-store" };

function isEnabled(): boolean {
  return isAnthropicConfigured() && quotaBackend() !== "none";
}

function respond(result: RecommendationResult, fallbackReason?: AiFallbackReason): Response {
  const body = result.status === "ok" && fallbackReason ? { ...result, fallbackReason } : result;
  return Response.json(body, { headers: NO_STORE });
}

/** Lets the Studio announce what will be sent before the user asks. */
export async function GET() {
  await connection();
  return Response.json({ enabled: isEnabled() }, { headers: NO_STORE });
}

export async function POST(request: NextRequest) {
  // Protection 4: bounded body, validated before anything else runs.
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return Response.json({ error: "tooLarge" }, { status: 413, headers: NO_STORE });
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return Response.json({ error: "tooLarge" }, { status: 413, headers: NO_STORE });

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return Response.json({ error: "badRequest" }, { status: 400, headers: NO_STORE });
  }
  const parsed = RecommendRequestSchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "badRequest" }, { status: 400, headers: NO_STORE });

  // The rules always run first: they decide feasibility and build candidates.
  const input = fromRecommendRequest(parsed.data, new Date());
  const rules = recommendOutfits(input);
  if (rules.status !== "ok") return respond(rules);

  if (!isEnabled()) return respond(rules, "disabled");

  // Protection 2: separate daily cap for recommendations, reserved first.
  try {
    const { allowed } = await reserveDailySlot("recommend");
    if (!allowed) return respond(rules, "dailyLimit");
  } catch (error) {
    if (error instanceof QuotaUnavailableError) return respond(rules, "unavailable");
    throw error;
  }

  const picks = await pickOutfitsWithAi(input, rules.outfits);
  const outfits = picks ? applyAiPicks(rules.outfits, picks) : null;
  if (!outfits) return respond(rules, "unavailable");

  return respond({
    status: "ok",
    outfits,
    bestEffort: outfits[0].violations.length > 0,
    engine: "ai",
  });
}
