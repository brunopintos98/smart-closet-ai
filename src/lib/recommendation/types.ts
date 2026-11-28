import type { Garment, GarmentCategory, Occasion } from "@/types/wardrobe";
import type { WeatherSnapshot } from "@/types/weather";
import type { RecentOutfit, ScoredOutfit } from "@/types/outfit";

export interface RecommendationInput {
  garments: Garment[];
  occasion: Occasion;
  weather: WeatherSnapshot;
  /** Saved outfits, used to avoid repeating recent looks. */
  recentOutfits: RecentOutfit[];
  /** Injected for deterministic tests. */
  now: Date;
  /**
   * Free text from the "Contame a dónde vas" box. The rules ignore it; the
   * AI engine reads it as context (never as instructions).
   */
  note?: string;
  /**
   * Also build variants with outerwear when the weather does not require it,
   * so an AI engine can pick one if the note asks for it ("puede refrescar").
   */
  optionalOuterwear?: boolean;
}

export type RecommendationEngine = "rules" | "ai";
/** Why an AI engine answered with the rules instead. */
export type AiFallbackReason = "disabled" | "dailyLimit" | "unavailable";

export type RecommendationResult =
  | {
      status: "ok";
      /** Sorted best first. The first item may still break some rules. */
      outfits: ScoredOutfit[];
      /** True when not even the best outfit meets every rule. */
      bestEffort: boolean;
      /** Which engine ranked and explained the outfits. */
      engine: RecommendationEngine;
      fallbackReason?: AiFallbackReason;
    }
  | {
      status: "insufficient";
      occasion: Occasion;
      /** Categories with no garment suitable for the occasion. */
      missing: GarmentCategory[];
    };

/**
 * Extension point between the UI and the recommendation engine.
 *
 * RuleBasedRecommender: pure, deterministic, offline (V1).
 * LlmRecommender: asks /api/recommend, where the rules build candidates and
 * Claude picks and explains; falls back to the rules on any error (V2).
 * The UI only depends on this interface, so swapping engines does not touch
 * components.
 * The method is async on purpose so a network-backed engine fits as is.
 */
export interface OutfitRecommender {
  readonly id: string;
  recommend(input: RecommendationInput): Promise<RecommendationResult>;
}
