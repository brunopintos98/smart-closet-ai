"use client";

import { Bookmark, BookmarkCheck, Layers, Palette, Shirt } from "lucide-react";
import { useState } from "react";
import { copy } from "@/copy/es-AR";
import { avatarLayers } from "@/lib/avatar/layers";
import type { AvatarSettings } from "@/lib/avatar/settings";
import type { OutfitPieces } from "@/types/outfit";
import { Avatar } from "./Avatar";

const pill = "flex items-center gap-1.5 rounded-full bg-paper/90 px-3 py-1 text-xs ring-1 ring-line";

export interface AvatarOption {
  key: string;
  pieces: Partial<OutfitPieces>;
}

/**
 * The Studio's main visual: the avatar wearing what it has on (a
 * recommendation, a hand-picked outfit or the last one), the AI's options
 * to try on at its side, and the actions that change it right underneath.
 */
export function AvatarStage({
  pieces,
  outfitKey,
  label,
  busy,
  settings,
  caption,
  options = [],
  onPickOption,
  canSave,
  isSaved,
  canDress,
  onSave,
  onCustomize,
  onDress,
}: {
  pieces: Partial<OutfitPieces> | null;
  /** Identifies the outfit on, so hiding the coat resets when it changes. */
  outfitKey: string;
  /** Top-left tag: "Para una cena", "Lo armaste vos", "Del sábado"... */
  label?: string;
  busy: boolean;
  settings: AvatarSettings;
  /** Shown under the avatar when it has nothing on. */
  caption: string;
  /** The AI's picks; shown as thumbnails to try on when there are two. */
  options?: AvatarOption[];
  onPickOption?: (index: number) => void;
  canSave: boolean;
  isSaved: boolean;
  canDress: boolean;
  onSave: () => void;
  onCustomize: () => void;
  onDress: () => void;
}) {
  // Remembers which outfit had its outer layer hidden, so a new outfit
  // always starts fully dressed without an effect.
  const [hiddenFor, setHiddenFor] = useState<string | null>(null);
  const showOuterwear = hiddenFor !== outfitKey;
  const layers = avatarLayers(pieces, { showOuterwear });
  const names = pieces ? Object.values(pieces).filter((g) => g !== undefined).map((g) => g.name) : [];

  return (
    <section
      className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-surface to-sand/80 ring-1 ring-line"
      aria-label={copy.studio.avatar.region}
    >
      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3">
        <div className="flex min-w-0 items-center gap-1.5">
          {label && <span className={`${pill} truncate font-medium`}>{label}</span>}
          <button
            type="button"
            onClick={onCustomize}
            className={`${pill} shrink-0 px-2.5 transition hover:bg-sand`}
            aria-label={copy.avatarEditor.customize}
            title={copy.avatarEditor.customize}
          >
            <Palette className="size-3.5" />
            {!pieces && copy.avatarEditor.customize}
          </button>
        </div>
        {pieces?.outerwear && (
          <button
            type="button"
            aria-pressed={!showOuterwear}
            onClick={() => setHiddenFor(showOuterwear ? outfitKey : null)}
            className={`${pill} shrink-0 transition hover:bg-sand`}
          >
            <Layers className="size-3.5" />
            {showOuterwear ? copy.studio.avatar.hideOuterwear : copy.studio.avatar.showOuterwear}
          </button>
        )}
      </div>

      {options.length > 1 && (
        <ul className="absolute right-3 top-14 z-10 flex flex-col gap-2" aria-label={copy.studio.options.region}>
          {options.map((option, i) => {
            const active = option.key === outfitKey;
            return (
              <li key={option.key}>
                <button
                  type="button"
                  aria-pressed={active}
                  aria-label={copy.studio.options.pick(i + 1)}
                  onClick={() => onPickOption?.(i)}
                  disabled={busy}
                  className={`flex w-16 flex-col items-center rounded-2xl bg-paper/90 px-1 pb-1 pt-1.5 transition hover:bg-sand ${active ? "ring-2 ring-ink" : "ring-1 ring-line"}`}
                >
                  <Avatar layers={avatarLayers(option.pieces)} settings={settings} className="h-16 w-auto" />
                  <span className={`mt-0.5 text-[11px] leading-tight ${active ? "font-medium" : "text-muted"}`}>
                    {copy.studio.options.label(i + 1)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className={`flex justify-center px-4 pt-9 transition-opacity ${busy ? "animate-pulse opacity-60" : ""}`}>
        <Avatar
          key={outfitKey || "ghost"}
          layers={layers}
          ghost={!pieces}
          settings={settings}
          className="h-[min(42dvh,400px)] w-auto"
          title={pieces ? copy.studio.avatar.wearing(names) : copy.studio.avatar.undressed}
        />
      </div>

      {pieces ? (
        <div className="space-y-2 p-3">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-secondary whitespace-nowrap px-3 text-sm" onClick={onDress} disabled={!canDress || busy}>
              <Shirt className="size-4" /> {copy.studio.dress.open}
            </button>
            <button type="button" className="btn btn-primary" onClick={onSave} disabled={!canSave || isSaved || busy}>
              {isSaved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
              {isSaved ? copy.studio.saved : copy.studio.save}
            </button>
          </div>
        </div>
      ) : (
        <div className="px-6 pb-5 pt-1 text-center">
          <p className="text-sm text-muted">{caption}</p>
          {canDress && (
            <button type="button" className="btn btn-ghost mt-1 text-sm" onClick={onDress} disabled={busy}>
              <Shirt className="size-4" /> {copy.studio.dress.openEmpty}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
