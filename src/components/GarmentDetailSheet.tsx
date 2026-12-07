"use client";

import { Pencil } from "lucide-react";
import type { ReactNode } from "react";
import { categoryLabels, colorLabels, copy, formalityLabels, occasionLabels, patternLabels, warmthLabels } from "@/copy/es-AR";
import { COLORS } from "@/lib/recommendation/colors";
import type { Garment } from "@/types/wardrobe";
import { usePhotoUrl } from "./GarmentImage";
import { GarmentIllustration } from "./GarmentIllustration";
import { Sheet } from "./Sheet";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

/** Full view of one garment: the user's photo next to the app's drawing, plus every field. */
export function GarmentDetailSheet({
  garment,
  onClose,
  onEdit,
}: {
  garment: Garment | null;
  onClose: () => void;
  onEdit?: (g: Garment) => void;
}) {
  const photoUrl = usePhotoUrl(garment?.photoId);
  if (!garment) return null;
  const d = copy.garmentDetail;

  return (
    <Sheet open onClose={onClose} title={garment.name}>
      <div className="grid grid-cols-2 gap-3">
        <figure className="space-y-1.5">
          <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-sand ring-1 ring-line">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt={garment.name} className="size-full object-cover" />
            ) : (
              <p className="flex size-full items-center p-4 text-center text-xs text-muted">{d.noPhoto}</p>
            )}
          </div>
          <figcaption className="eyebrow !text-[10px]">{d.photo}</figcaption>
        </figure>
        <figure className="space-y-1.5">
          <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-sand ring-1 ring-line">
            <GarmentIllustration kind={garment.kind} category={garment.category} color={garment.color} pattern={garment.pattern} className="size-full p-[14%]" />
          </div>
          <figcaption className="eyebrow !text-[10px]">{d.illustration}</figcaption>
        </figure>
      </div>
      <p className="mt-2 text-xs text-muted">{d.illustrationNote}</p>

      <dl className="mt-4 divide-y divide-line rounded-2xl bg-surface px-4 ring-1 ring-line">
        <Row label={d.category}>{categoryLabels[garment.category].singular}</Row>
        <Row label={d.color}>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-full ring-1 ring-black/15" style={{ backgroundColor: COLORS[garment.color].hex }} aria-hidden="true" />
            {colorLabels[garment.color]}
          </span>
        </Row>
        <Row label={d.pattern}>{patternLabels[garment.pattern ?? "solid"]}</Row>
        <Row label={d.warmth}>{warmthLabels[garment.warmth]}</Row>
        <Row label={d.formality}>
          {garment.formality} · {formalityLabels[garment.formality]}
        </Row>
        <Row label={d.occasions}>{garment.occasions.map((o) => occasionLabels[o]).join(", ")}</Row>
        <Row label={d.rain}>{garment.rainFriendly ? d.rainYes : d.rainNo}</Row>
      </dl>

      {onEdit && (
        <button type="button" className="btn btn-secondary mt-4 w-full" onClick={() => onEdit(garment)}>
          <Pencil className="size-4" /> {d.edit}
        </button>
      )}
    </Sheet>
  );
}
