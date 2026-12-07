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

/** What the Studio sends: the AI decides the occasion from the note. */
export type StylistRequest = Omit<RecommendationInput, "occasion" | "optionalOuterwear">;

/** Why the AI could not answer. There is no rules fallback: the UI says so. */
export type RecommendationFailure = "disabled" | "dailyLimit" | "unavailable";

export type Insufficient = {
  status: "insufficient";
  occasion: Occasion;
  /** Categories with no garment suitable for the occasion. */
  missing: GarmentCategory[];
};

/** The rules for one occasion: every valid outfit, best first. */
export type RulesResult =
  | {
      status: "ok";
      occasion: Occasion;
      /** Sorted best first. The first item may still break some rules. */
      outfits: ScoredOutfit[];
      /** True when not even the best outfit meets every rule. */
      bestEffort: boolean;
    }
  | Insufficient;

/** What the Studio gets back. */
export type RecommendationResult =
  | {
      status: "ok";
      /** The occasion the AI understood from the note. */
      occasion: Occasion;
      /** The AI's picks, best first: one or two options. */
      outfits: ScoredOutfit[];
      bestEffort: boolean;
    }
  | Insufficient
  | { status: "error"; reason: RecommendationFailure };

/**
 * Extension point between the UI and the recommendation engine.
 *
 * LlmRecommender asks /api/recommend: the rules build candidates for every
 * occasion, and Claude picks the occasion and up to two outfits. When the
 * AI cannot answer the result is an error; the rules never answer alone.
 * The UI only depends on this interface.
 */
export interface OutfitRecommender {
  readonly id: string;
  recommend(request: StylistRequest): Promise<RecommendationResult>;
}
