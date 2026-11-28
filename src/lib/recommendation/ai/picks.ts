import { z } from "zod";
import type { OutfitPieces, Reason, RuleViolation, ScoredOutfit } from "@/types/outfit";

/** How many rule-ranked outfits the model chooses from. */
export const MAX_CANDIDATES = 15;
/** How many outfits the model may pick (the rest keep the rules order). */
export const MAX_PICKS = 3;
const MAX_REASONS = 3;
const MAX_REASON_LENGTH = 180;

/** What the model must return (structured outputs). */
export const AiPicksSchema = z.object({
  picks: z.array(
    z.object({
      candidate: z.string(),
      reasons: z.array(z.string()),
    }),
  ),
});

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
export function buildCandidates(outfits: ScoredOutfit[]) {
  return outfits.slice(0, MAX_CANDIDATES).map((o, index) => ({
    candidate: `c${index + 1}`,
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
 * Applies the model's choice to the rule-ranked list. Unknown or repeated
 * candidates are ignored; picks without usable reasons keep the rule reasons.
 * Returns null when nothing valid was picked, so the caller falls back.
 */
export function applyAiPicks(outfits: ScoredOutfit[], raw: unknown): ScoredOutfit[] | null {
  const parsed = AiPicksSchema.safeParse(raw);
  if (!parsed.success) return null;

  const pool = outfits.slice(0, MAX_CANDIDATES);
  const chosen = new Set<number>();
  const picked: ScoredOutfit[] = [];

  for (const pick of parsed.data.picks) {
    const match = /^c(\d+)$/.exec(pick.candidate.trim());
    const index = match ? Number(match[1]) - 1 : -1;
    if (index < 0 || index >= pool.length || chosen.has(index)) continue;
    chosen.add(index);

    const reasons: Reason[] = pick.reasons
      .map(cleanReason)
      .filter(Boolean)
      .slice(0, MAX_REASONS)
      .map((text) => ({ code: "freeText", text }));
    picked.push({ ...pool[index], reasons: reasons.length ? reasons : pool[index].reasons });
    if (picked.length === MAX_PICKS) break;
  }

  if (picked.length === 0) return null;
  const pickedIds = new Set(picked.map((o) => o.id));
  return [...picked, ...outfits.filter((o) => !pickedIds.has(o.id))];
}
