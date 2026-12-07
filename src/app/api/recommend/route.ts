import { connection, type NextRequest } from "next/server";
import { applyAiPicks, buildCandidatePool } from "@/lib/recommendation/ai/picks";
import { fromRecommendRequest, MAX_BODY_BYTES, RecommendRequestSchema } from "@/lib/recommendation/ai/request";
import { detectOccasion } from "@/lib/recommendation/occasionKeywords";
import type { RecommendationFailure, RecommendationResult } from "@/lib/recommendation/types";
import { isAnthropicConfigured } from "@/lib/server/aiConfig";
import { QuotaUnavailableError, quotaBackend, reserveDailySlot } from "@/lib/server/dailyQuota";
import { pickOutfitsWithAi } from "@/lib/server/recommendService";

export const maxDuration = 30;

const NO_STORE = { "cache-control": "no-store" };

function isEnabled(): boolean {
  return isAnthropicConfigured() && quotaBackend() !== "none";
}

function respond(result: RecommendationResult): Response {
  return Response.json(result, { headers: NO_STORE });
}

/** The AI could not answer: the Studio explains why. No rules fallback. */
const fail = (reason: RecommendationFailure) => respond({ status: "error", reason });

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

  // The rules always run first: they decide feasibility and build the
  // candidates for every occasion. Free and local, so before the quota.
  const input = fromRecommendRequest(parsed.data, new Date());
  const pool = buildCandidatePool(input);
  if (pool.candidates.length === 0) {
    // Nothing to choose from: say what is missing for the likeliest occasion.
    const hint = detectOccasion(input.note ?? "")?.occasion ?? "casual";
    return respond(pool.insufficient.find((i) => i.occasion === hint) ?? pool.insufficient[0]);
  }

  if (!isEnabled()) return fail("disabled");

  // Protection 2: separate daily cap for recommendations, reserved first.
  try {
    const { allowed } = await reserveDailySlot("recommend");
    if (!allowed) return fail("dailyLimit");
  } catch (error) {
    if (error instanceof QuotaUnavailableError) return fail("unavailable");
    throw error;
  }

  const raw = await pickOutfitsWithAi(input, pool);
  const choice = raw ? applyAiPicks(pool, raw) : null;
  if (!choice) return fail("unavailable");
  if (choice.outfits.length === 0) {
    // The note asked for an occasion the wardrobe cannot dress.
    const missing = pool.insufficient.find((i) => i.occasion === choice.occasion);
    return missing ? respond(missing) : fail("unavailable");
  }

  return respond({
    status: "ok",
    occasion: choice.occasion,
    outfits: choice.outfits,
    bestEffort: choice.outfits[0].violations.length > 0,
  });
}
