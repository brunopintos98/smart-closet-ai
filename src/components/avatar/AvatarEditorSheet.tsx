"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { copy } from "@/copy/es-AR";
import type { AvatarLayer } from "@/lib/avatar/layers";
import {
  BODY_SHAPES,
  HAIR_COLORS,
  HAIR_HEX,
  HAIR_STYLES,
  SKIN_HEX,
  SKIN_TONES,
  type AvatarSettings,
} from "@/lib/avatar/settings";
import { avatarStore, useAvatarSettings } from "@/lib/store/appStore";
import { Sheet } from "../Sheet";
import { Avatar } from "./Avatar";

const t = copy.avatarEditor;

/** A fixed, simple outfit so changes to the body are easy to see. */
const PREVIEW_LAYERS: AvatarLayer[] = [
  { slot: "bottom", garmentId: "preview-bottom", kind: "jeans", color: "denim" },
  { slot: "footwear", garmentId: "preview-shoes", kind: "sneakers", color: "white" },
  { slot: "top", garmentId: "preview-top", kind: "tshirt", color: "white" },
];

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="eyebrow mb-2">{legend}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Swatch({ hex, label, active, onClick }: { hex: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={`grid size-10 place-items-center rounded-full ring-offset-2 ring-offset-paper transition ${active ? "ring-2 ring-ink" : "ring-1 ring-line"}`}
      style={{ background: hex }}
    >
      {active && <Check className="size-4 text-paper mix-blend-difference" />}
    </button>
  );
}

function Pill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-4 py-2 text-sm transition ${active ? "bg-ink text-paper" : "bg-surface ring-1 ring-line hover:bg-sand"}`}
    >
      {label}
    </button>
  );
}

/** Changes apply as you tap; they are stored only in this browser. */
export function AvatarEditorSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const settings = useAvatarSettings();
  const update = (patch: Partial<AvatarSettings>) => avatarStore.set((prev) => ({ ...prev, ...patch }));

  return (
    <Sheet open={open} onClose={onClose} title={t.title}>
      <p className="-mt-2 mb-4 text-sm text-muted">{t.intro}</p>
      <div className="grid gap-5 sm:grid-cols-[9rem_1fr]">
        <div className="flex justify-center rounded-3xl bg-gradient-to-b from-surface to-sand/80 py-3 ring-1 ring-line">
          <Avatar layers={PREVIEW_LAYERS} settings={settings} className="h-48 w-auto sm:h-64" title={t.preview} />
        </div>
        <div className="space-y-4">
          <Group legend={t.skin}>
            {SKIN_TONES.map((s) => (
              <Swatch key={s} hex={SKIN_HEX[s]} label={t.skinLabels[s]} active={settings.skin === s} onClick={() => update({ skin: s })} />
            ))}
          </Group>
          <Group legend={t.hair}>
            {HAIR_STYLES.map((h) => (
              <Pill key={h} label={t.hairLabels[h]} active={settings.hair === h} onClick={() => update({ hair: h })} />
            ))}
          </Group>
          {settings.hair !== "none" && (
            <Group legend={t.hairColor}>
              {HAIR_COLORS.map((c) => (
                <Swatch key={c} hex={HAIR_HEX[c]} label={t.hairColorLabels[c]} active={settings.hairColor === c} onClick={() => update({ hairColor: c })} />
              ))}
            </Group>
          )}
          <Group legend={t.body}>
            {BODY_SHAPES.map((b) => (
              <Pill key={b} label={t.bodyLabels[b]} active={settings.body === b} onClick={() => update({ body: b })} />
            ))}
          </Group>
        </div>
      </div>
      <button type="button" className="btn btn-primary mt-6 w-full" onClick={onClose}>
        {t.done}
      </button>
    </Sheet>
  );
}
