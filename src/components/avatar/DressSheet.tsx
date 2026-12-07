"use client";

import { Check } from "lucide-react";
import { categoryLabels, copy } from "@/copy/es-AR";
import { avatarLayers } from "@/lib/avatar/layers";
import type { AvatarSettings } from "@/lib/avatar/settings";
import { isCompleteOutfit, toggleGarment, type WornSlots } from "@/lib/avatar/worn";
import type { OutfitPieces } from "@/types/outfit";
import type { Garment, GarmentCategory } from "@/types/wardrobe";
import { GarmentImage } from "../GarmentImage";
import { Sheet } from "../Sheet";
import { Avatar } from "./Avatar";

const ORDER: GarmentCategory[] = ["top", "bottom", "onePiece", "outerwear", "footwear"];
const t = copy.studio.dress;

/**
 * Lets the user dress the avatar with their own garments. Each tap applies
 * right away through `onChange`; there is no separate save step.
 */
export function DressSheet({
  open,
  onClose,
  garments,
  slots,
  pieces,
  settings,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  garments: Garment[];
  slots: WornSlots;
  pieces: Partial<OutfitPieces> | null;
  settings: AvatarSettings;
  onChange: (slots: WornSlots) => void;
}) {
  const complete = isCompleteOutfit(pieces);

  return (
    <Sheet open={open} onClose={onClose} title={t.title}>
      <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
        {/* Stays in view on phones while scrolling through the garments. */}
        <div className="sticky -top-5 z-10 -mx-5 bg-paper px-5 pb-2 pt-1 sm:static sm:m-0 sm:p-0">
          <div className="flex justify-center rounded-3xl bg-gradient-to-b from-surface to-sand py-2 ring-1 ring-line">
            <Avatar
              layers={avatarLayers(pieces)}
              ghost={!pieces}
              settings={settings}
              className="h-32 w-auto sm:h-60"
            />
          </div>
        </div>
        <div className="min-w-0 space-y-4">
          <p className="text-sm text-muted">{complete ? t.ready : t.incomplete}</p>
          {ORDER.map((category) => {
            const options = garments.filter((g) => g.category === category);
            if (options.length === 0) return null;
            return (
              <fieldset key={category} className="min-w-0">
                <legend className="eyebrow mb-2">{categoryLabels[category].plural}</legend>
                <ul className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
                  {options.map((g) => {
                    const active = slots[category] === g.id;
                    return (
                      <li key={g.id} className="w-20 shrink-0">
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => onChange(toggleGarment(slots, g))}
                          className="block w-full text-left"
                        >
                          <span
                            className={`relative block overflow-hidden rounded-xl transition ${active ? "ring-2 ring-ink ring-offset-2 ring-offset-paper" : "ring-1 ring-line"}`}
                          >
                            <GarmentImage garment={g} className="aspect-square" />
                            {active && (
                              <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-ink text-paper">
                                <Check className="size-3" />
                              </span>
                            )}
                          </span>
                          <span className="mt-1 line-clamp-2 block text-[11px] leading-tight text-muted">{g.name}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            );
          })}
          <p className="text-xs text-muted">{t.hint}</p>
        </div>
      </div>
      <button type="button" className="btn btn-primary mt-5 w-full" onClick={onClose}>
        {t.done}
      </button>
    </Sheet>
  );
}
