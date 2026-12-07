import { LlmRecommender } from "./llmRecommender";
import type { OutfitRecommender } from "./types";

export type {
  OutfitRecommender,
  RecommendationFailure,
  RecommendationInput,
  RecommendationResult,
  StylistRequest,
} from "./types";
export { fetchRecommendEnabled } from "./llmRecommender";
export { findMissingCategories } from "./ruleBasedRecommender";
export { outfitKey } from "./rules";

/**
 * Single place where the app gets its engine: the AI always decides.
 * Only call `recommend` once the UI has confirmed AI is enabled and shown
 * the notice about what is sent.
 */
export function getRecommender(): OutfitRecommender {
  return new LlmRecommender();
}
