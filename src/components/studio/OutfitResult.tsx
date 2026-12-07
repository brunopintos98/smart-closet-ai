"use client";

import { Check, Info, Share2, Sparkles, TriangleAlert } from "lucide-react";
import { copy, formatReason, formatViolation } from "@/copy/es-AR";
import type { AiFallbackReason, RecommendationEngine } from "@/lib/recommendation";
import type { OutfitPieces, ScoredOutfit } from "@/types/outfit";
import { useState } from "react";
import type { Garment } from "@/types/wardrobe";
import { GarmentDetailSheet } from "../GarmentDetailSheet";
import { GarmentImage } from "../GarmentImage";
import { StatusBadge } from "../StatusBadge";
import { useToast } from "../Toast";

const ORDER: (keyof OutfitPieces)[] = ["outerwear", "top", "onePiece", "bottom", "footwear"];

export interface RecommendationDetails {
  outfit: ScoredOutfit;
  engine: RecommendationEngine;
  fallbackReason?: AiFallbackReason;
  stale: boolean;
}

/**
 * Details under the avatar: the actual garments (photos) it has on. When
 * they are the current recommendation, also why it was picked and what rule
 * it breaks; otherwise a short note on where the outfit comes from.
 */
export function OutfitResult({
  pieces: worn,
  recommendation,
  note,
}: {
  pieces: Partial<OutfitPieces>;
  recommendation?: RecommendationDetails;
  /** Shown when the outfit is not the current recommendation. */
  note?: string;
}) {
  const toast = useToast();
  const [detail, setDetail] = useState<Garment | null>(null);
  const pieces = ORDER.flatMap((slot) => {
    const g = worn[slot];
    return g ? [{ slot, garment: g }] : [];
  });
  const outfit = recommendation?.outfit;

  return (
    <section className="animate-rise space-y-4" aria-labelledby="outfit-title">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="outfit-title" className="font-serif text-2xl">{copy.studio.piecesTitle}</h2>
        {outfit && <span className="text-sm text-muted">{copy.studio.match(outfit.score)}</span>}
      </div>

      {!recommendation && note && <p className="rounded-xl bg-sand px-3 py-2 text-xs text-muted">{note}</p>}
      {recommendation?.stale && <p className="rounded-xl bg-sand px-3 py-2 text-xs text-muted">{copy.studio.staleHint}</p>}

      {recommendation?.engine === "ai" && outfit?.reasons.some((r) => r.code === "freeText") && (
        <p className="flex items-center gap-2 text-sm">
          <Sparkles className="size-4 text-accent" /> {copy.studio.engineAi}
        </p>
      )}
      {(recommendation?.fallbackReason === "dailyLimit" || recommendation?.fallbackReason === "unavailable") && (
        <p className="flex items-start gap-2 rounded-xl bg-sand px-3 py-2 text-xs text-muted" role="status">
          <Info className="mt-0.5 size-3.5 shrink-0" /> {copy.studio.fallback[recommendation.fallbackReason]}
        </p>
      )}

      <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {pieces.map(({ slot, garment }) => (
          <li key={garment.id} className="w-32 shrink-0 snap-start overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            <button
              type="button"
              className="block w-full text-left transition hover:bg-sand/50"
              onClick={() => setDetail(garment)}
              aria-label={copy.garmentDetail.open(garment.name)}
            >
              <GarmentImage garment={garment} className="aspect-square" />
              <div className="p-3">
                <p className="eyebrow !text-[10px]">{copy.studio.pieceLabels[slot]}</p>
                <p className="mt-0.5 text-sm leading-snug">{garment.name}</p>
              </div>
            </button>
          </li>
        ))}
      </ul>

      {outfit && outfit.violations.length > 0 && (
        <div className="rounded-2xl bg-warning-bg p-4 text-sm text-warning" role="status">
          <p className="flex items-center gap-2 font-medium">
            <TriangleAlert className="size-4" /> {copy.studio.bestEffortTitle}
          </p>
          <p className="mt-1">{copy.studio.bestEffortBody}</p>
          <ul className="mt-2 list-inside list-disc space-y-1">
            {outfit.violations.map((v, i) => <li key={i}>{formatViolation(v)}</li>)}
          </ul>
        </div>
      )}

      {outfit && outfit.reasons.length > 0 && (
        <div className="rounded-2xl bg-surface p-4 ring-1 ring-line">
          <h3 className="eyebrow mb-2">{copy.studio.whyTitle}</h3>
          <ul className="space-y-2 text-sm">
            {outfit.reasons.map((r, i) => (
              <li key={i} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-status-working" />
                <span>{formatReason(r)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        className="btn btn-ghost w-full justify-center text-sm text-muted"
        onClick={() => toast.show(copy.share.toast)}
      >
        <Share2 className="size-4" /> {copy.studio.share} <StatusBadge status="comingSoon" />
      </button>

      <GarmentDetailSheet garment={detail} onClose={() => setDetail(null)} />
    </section>
  );
}
