import { LlmRecommender } from "./llmRecommender";
import { RuleBasedRecommender } from "./ruleBasedRecommender";
import type { OutfitRecommender } from "./types";

export type {
  AiFallbackReason,
  OutfitRecommender,
  RecommendationEngine,
  RecommendationInput,
  RecommendationResult,
} from "./types";
export { fetchRecommendEnabled } from "./llmRecommender";
export { detectOccasion } from "./occasionKeywords";
export { findMissingCategories, pickNextOutfit } from "./ruleBasedRecommender";
export { outfitKey } from "./rules";

/**
 * Single place where the app chooses its engine.
 *
 * `ai` must only be true once the UI has confirmed AI is enabled and shown
 * the notice about what is sent; otherwise everything stays on the device.
 * The AI engine asks the server, which answers with the rules itself when
 * over its daily cap or failing; the client also falls back to local rules
 * when the server cannot be reached.
 */
export function getRecommender({ ai }: { ai: boolean }): OutfitRecommender {
  const rules = new RuleBasedRecommender();
  return ai ? new LlmRecommender(rules) : rules;
}
