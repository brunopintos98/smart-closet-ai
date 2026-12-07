import { z } from "zod";
import { OCCASIONS, type Occasion } from "@/types/wardrobe";
import type { OutfitPieces, Reason, RuleViolation, ScoredOutfit } from "@/types/outfit";
import { pickNextOutfit, recommendOutfits } from "../ruleBasedRecommender";
import type { Insufficient, RecommendationInput } from "../types";

/** Rule-ranked outfits kept per occasion; 5 occasions x 3 = 15 candidates. */
export const PER_OCCASION = 3;
/** How many rule-ranked outfits the model chooses from, at most. */
export const MAX_CANDIDATES = PER_OCCASION * OCCASIONS.length;
/** How many outfits the model may pick: the options the user can try on. */
export const MAX_PICKS = 2;
const MAX_REASONS = 3;
const MAX_REASON_LENGTH = 180;

/** What the model must return (structured outputs). */
export const AiPicksSchema = z.object({
  occasion: z.enum(OCCASIONS),
  picks: z.array(
    z.object({
      candidate: z.string(),
      reasons: z.array(z.string()),
    }),
  ),
});

export interface PoolCandidate {
  /** Short id shown to the model: "c1"... */
  id: string;
  occasion: Occasion;
  outfit: ScoredOutfit;
}

export interface CandidatePool {
  candidates: PoolCandidate[];
  /** Occasions the wardrobe cannot dress, with what is missing. */
  insufficient: Insufficient[];
}

/**
 * Runs the rules once per occasion and keeps the best few of each, varied
 * (each next one changes at least two pieces when it can). The model then
 * reads the note and decides which occasion applies.
 */
export function buildCandidatePool(input: Omit<RecommendationInput, "occasion">): CandidatePool {
  const candidates: PoolCandidate[] = [];
  const insufficient: Insufficient[] = [];
  for (const occasion of OCCASIONS) {
    const result = recommendOutfits({ ...input, occasion });
    if (result.status !== "ok") {
      insufficient.push(result);
      continue;
    }
    const shown = new Set<string>();
    let last: ScoredOutfit | null = null;
    for (let i = 0; i < PER_OCCASION; i++) {
      const next = pickNextOutfit(result.outfits, shown, last);
      if (!next) break;
      shown.add(next.id);
      last = next;
      candidates.push({ id: `c${candidates.length + 1}`, occasion, outfit: next });
    }
  }
  return { candidates, insufficient };
}

const SLOTS: (keyof OutfitPieces)[] = ["outerwear", "top", "onePiece", "bottom", "footwear"];

function describeViolation(v: RuleViolation): string {
  switch (v.rule) {
    case "formality":
      return `${v.garment} is off the formality range for the occasion`;
    case "warmth":
      return `${v.garment} may be ${v.direction === "tooWarm" ? "too warm" : "too light"} (${v.temperature} °C at ${v.hour} h)`;
    case "outerwear":
      return v.needed === "any" ? "no suitable outerwear although it is needed" : "outerwear may not be warm enough";
    case "rain":
      return `${v.garment} is not rain-friendly (${v.probability} % rain)`;
    case "color":
      return v.kind === "clash" ? "colors clash" : "too many colors";
    case "repetition":
      return `saved ${v.daysAgo} day(s) ago`;
  }
}

/** Compact, id-free description of the candidates for the prompt. */
export function buildCandidates(pool: CandidatePool) {
  return pool.candidates.slice(0, MAX_CANDIDATES).map(({ id, occasion, outfit: o }) => ({
    candidate: id,
    occasion,
    ruleScore: o.score,
    pieces: SLOTS.flatMap((slot) => {
      const g = o.pieces[slot];
      return g
        ? [{ slot, name: g.name, color: g.color, warmth: g.warmth, formality: g.formality, rainFriendly: g.rainFriendly }]
        : [];
    }),
    issues: o.violations.map(describeViolation),
  }));
}

function cleanReason(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, MAX_REASON_LENGTH);
}

/**
 * Applies the model's choice. Only candidates of the occasion it chose count;
 * unknown or repeated ones are ignored, and picks without usable reasons keep
 * the rule reasons. `outfits` is empty when the model chose an occasion with
 * no valid pick (for example one the wardrobe cannot dress). Returns null
 * when the answer does not follow the schema.
 */
export function applyAiPicks(
  pool: CandidatePool,
  raw: unknown,
): { occasion: Occasion; outfits: ScoredOutfit[] } | null {
  const parsed = AiPicksSchema.safeParse(raw);
  if (!parsed.success) return null;

  const { occasion } = parsed.data;
  const byId = new Map(pool.candidates.slice(0, MAX_CANDIDATES).map((c) => [c.id, c]));
  const chosen = new Set<string>();
  const outfits: ScoredOutfit[] = [];

  for (const pick of parsed.data.picks) {
    const candidate = byId.get(pick.candidate.trim());
    if (!candidate || candidate.occasion !== occasion || chosen.has(candidate.outfit.id)) continue;
    chosen.add(candidate.outfit.id);

    const reasons: Reason[] = pick.reasons
      .map(cleanReason)
      .filter(Boolean)
      .slice(0, MAX_REASONS)
      .map((text) => ({ code: "freeText", text }));
    outfits.push({ ...candidate.outfit, reasons: reasons.length ? reasons : candidate.outfit.reasons });
    if (outfits.length === MAX_PICKS) break;
  }

  return { occasion, outfits };
}
