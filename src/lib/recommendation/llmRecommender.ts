import { toRecommendRequest } from "./ai/request";
import type { OutfitRecommender, RecommendationInput, RecommendationResult } from "./types";

const TIMEOUT_MS = 15_000;

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

function looksLikeResult(value: unknown): value is RecommendationResult {
  if (typeof value !== "object" || value === null) return false;
  const v = value as { status?: unknown; outfits?: unknown; missing?: unknown };
  if (v.status === "ok") return Array.isArray(v.outfits) && v.outfits.length > 0;
  if (v.status === "insufficient") return Array.isArray(v.missing);
  return false;
}

/**
 * Asks /api/recommend, where the rules build candidates and Claude picks and
 * explains. Any network error, timeout or unexpected answer falls back to
 * the local rules, so the Studio always gets an outfit.
 */
export class LlmRecommender implements OutfitRecommender {
  readonly id = "llm-v2";

  constructor(
    private readonly fallback: OutfitRecommender,
    private readonly fetcher: Fetcher = (url, init) => fetch(url, init),
  ) {}

  async recommend(input: RecommendationInput): Promise<RecommendationResult> {
    try {
      const response = await this.fetcher("/api/recommend", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(toRecommendRequest(input)),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) {
        const body: unknown = await response.json();
        if (looksLikeResult(body)) return body;
      }
    } catch {
      // Fall through to the rules.
    }
    const result = await this.fallback.recommend(input);
    return result.status === "ok" ? { ...result, fallbackReason: "unavailable" } : result;
  }
}

export async function fetchRecommendEnabled(): Promise<boolean> {
  try {
    const response = await fetch("/api/recommend", { signal: AbortSignal.timeout(5000) });
    return response.ok && ((await response.json()) as { enabled?: boolean }).enabled === true;
  } catch {
    return false;
  }
}
