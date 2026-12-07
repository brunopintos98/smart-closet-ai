import { toRecommendRequest } from "./ai/request";
import type { OutfitPieces } from "@/types/outfit";
import type { Garment } from "@/types/wardrobe";
import type { OutfitRecommender, RecommendationResult, StylistRequest } from "./types";

const TIMEOUT_MS = 15_000;

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

function looksLikeResult(value: unknown): value is RecommendationResult {
  if (typeof value !== "object" || value === null) return false;
  const v = value as { status?: unknown; outfits?: unknown; missing?: unknown; reason?: unknown; occasion?: unknown };
  if (v.status === "ok") return Array.isArray(v.outfits) && v.outfits.length > 0 && typeof v.occasion === "string";
  if (v.status === "insufficient") return Array.isArray(v.missing);
  if (v.status === "error") return v.reason === "disabled" || v.reason === "dailyLimit" || v.reason === "unavailable";
  return false;
}

/**
 * The server only gets photo-free garment data, so its outfits come back
 * without photos. Swap every piece for the user's own garment (same id) so
 * the Studio and saved outfits show the real photos again.
 */
export function rehydrateGarments(result: RecommendationResult, garments: Garment[]): RecommendationResult {
  if (result.status !== "ok") return result;
  const byId = new Map(garments.map((g) => [g.id, g]));
  const swap = (g: Garment | undefined) => (g ? (byId.get(g.id) ?? g) : undefined);
  return {
    ...result,
    outfits: result.outfits.map((o) => {
      const pieces: OutfitPieces = {
        top: swap(o.pieces.top),
        bottom: swap(o.pieces.bottom),
        onePiece: swap(o.pieces.onePiece),
        outerwear: swap(o.pieces.outerwear),
        footwear: swap(o.pieces.footwear)!,
      };
      (Object.keys(pieces) as (keyof OutfitPieces)[]).forEach((k) => pieces[k] === undefined && delete pieces[k]);
      return { ...o, pieces };
    }),
  };
}

/**
 * Asks /api/recommend, where the rules build candidates for every occasion
 * and Claude picks the occasion and up to two outfits. Any network error,
 * timeout or unexpected answer is an error result: the rules never answer
 * on their own, the Studio explains what happened instead.
 */
export class LlmRecommender implements OutfitRecommender {
  readonly id = "llm-v3";

  constructor(private readonly fetcher: Fetcher = (url, init) => fetch(url, init)) {}

  async recommend(request: StylistRequest): Promise<RecommendationResult> {
    try {
      const response = await this.fetcher("/api/recommend", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(toRecommendRequest(request)),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) {
        const body: unknown = await response.json();
        if (looksLikeResult(body)) return rehydrateGarments(body, request.garments);
      }
    } catch {
      // Reported below.
    }
    return { status: "error", reason: "unavailable" };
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
