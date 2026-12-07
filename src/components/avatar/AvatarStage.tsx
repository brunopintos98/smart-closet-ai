"use client";

import { Bookmark, BookmarkCheck, Layers, Palette, RefreshCw } from "lucide-react";
import { useState } from "react";
import { copy } from "@/copy/es-AR";
import { avatarLayers } from "@/lib/avatar/layers";
import type { AvatarSettings } from "@/lib/avatar/settings";
import type { ScoredOutfit } from "@/types/outfit";
import { Avatar } from "./Avatar";

/**
 * The Studio's main visual: the avatar wearing the current outfit, with the
 * actions that change it right underneath.
 */
export function AvatarStage({
  outfit,
  position,
  total,
  busy,
  settings,
  caption,
  isSaved,
  onTryAnother,
  onSave,
  onCustomize,
}: {
  outfit: ScoredOutfit | null;
  position: number;
  total: number;
  busy: boolean;
  settings: AvatarSettings;
  /** Shown under the avatar when there is no outfit. */
  caption: string;
  isSaved: boolean;
  onTryAnother: () => void;
  onSave: () => void;
  onCustomize: () => void;
}) {
  // Remembers which outfit had its outer layer hidden, so a new outfit
  // always starts fully dressed without an effect.
  const [hiddenFor, setHiddenFor] = useState<string | null>(null);
  const showOuterwear = !outfit || hiddenFor !== outfit.id;
  const layers = avatarLayers(outfit?.pieces ?? null, { showOuterwear });
  const hasOuterwear = !!outfit?.pieces.outerwear;
  const names = outfit ? Object.values(outfit.pieces).filter((g) => g !== undefined).map((g) => g.name) : [];

  return (
    <section
      className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-surface to-sand/80 ring-1 ring-line"
      aria-label={copy.studio.avatar.region}
    >
      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3">
        <div className="flex items-center gap-1.5">
          {outfit && (
            <span className="rounded-full bg-paper/90 px-3 py-1 text-xs font-medium ring-1 ring-line">
              {copy.studio.optionCounter(position, total)}
            </span>
          )}
          <button
            type="button"
            onClick={onCustomize}
            className="flex items-center gap-1.5 rounded-full bg-paper/90 px-2.5 py-1 text-xs ring-1 ring-line transition hover:bg-sand"
            aria-label={copy.avatarEditor.customize}
            title={copy.avatarEditor.customize}
          >
            <Palette className="size-3.5" />
            {!outfit && copy.avatarEditor.customize}
          </button>
        </div>
        {hasOuterwear && outfit && (
          <button
            type="button"
            aria-pressed={!showOuterwear}
            onClick={() => setHiddenFor(showOuterwear ? outfit.id : null)}
            className="flex items-center gap-1.5 rounded-full bg-paper/90 px-3 py-1 text-xs ring-1 ring-line transition hover:bg-sand"
          >
            <Layers className="size-3.5" />
            {showOuterwear ? copy.studio.avatar.hideOuterwear : copy.studio.avatar.showOuterwear}
          </button>
        )}
      </div>

      <div className={`flex justify-center px-4 pt-9 transition-opacity ${busy ? "animate-pulse opacity-60" : ""}`}>
        <Avatar
          key={outfit?.id ?? "ghost"}
          layers={layers}
          ghost={!outfit}
          settings={settings}
          className="h-[min(42dvh,400px)] w-auto"
          title={outfit ? copy.studio.avatar.wearing(names) : copy.studio.avatar.undressed}
        />
      </div>

      {outfit ? (
        <div className="grid grid-cols-2 gap-2 p-3">
          <button type="button" className="btn btn-secondary" onClick={onTryAnother} disabled={total < 2 || busy}>
            <RefreshCw className="size-4" /> {copy.studio.tryAnother}
          </button>
          <button type="button" className="btn btn-primary" onClick={onSave} disabled={isSaved || busy}>
            {isSaved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
            {isSaved ? copy.studio.saved : copy.studio.save}
          </button>
        </div>
      ) : (
        <p className="px-6 pb-5 pt-1 text-center text-sm text-muted">{caption}</p>
      )}
    </section>
  );
}
