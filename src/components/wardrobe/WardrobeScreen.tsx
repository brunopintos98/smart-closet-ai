"use client";

import { CloudRain, Pencil, Plus, ScanSearch, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { categoryLabels, colorLabels, copy, warmthLabels } from "@/copy/es-AR";
import { COLORS } from "@/lib/recommendation/colors";
import { deletePhoto } from "@/lib/storage/photos";
import { garmentsStore, useMyGarments } from "@/lib/store/appStore";
import { GARMENT_CATEGORIES, type Garment, type GarmentCategory } from "@/types/wardrobe";
import { GarmentDetailSheet } from "../GarmentDetailSheet";
import { GarmentImage } from "../GarmentImage";
import { useToast } from "../Toast";
import { GarmentForm } from "./GarmentForm";
import { PhotoImportSheet } from "./PhotoImportSheet";

type Filter = GarmentCategory | "all";
type FormState = { open: false } | { open: true; garment: Garment | null; nonce: number };

function GarmentCard({
  garment,
  onOpen,
  onEdit,
  onDelete,
}: {
  garment: Garment;
  onOpen: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  return (
    <li className="group overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      <button type="button" className="block w-full text-left" onClick={onOpen} aria-label={copy.garmentDetail.open(garment.name)}>
        <GarmentImage garment={garment} className="aspect-[4/5]" />
      </button>
      <div className="space-y-1 p-3">
        <button type="button" className="text-left text-sm leading-snug hover:underline" onClick={onOpen}>
          {garment.name}
        </button>
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <span className="size-2.5 rounded-full ring-1 ring-black/15" style={{ backgroundColor: COLORS[garment.color].hex }} aria-hidden="true" />
          {colorLabels[garment.color]} · {warmthLabels[garment.warmth]} · F{garment.formality}
          {garment.rainFriendly && (garment.category === "footwear" || garment.category === "outerwear") && (
            <CloudRain className="size-3.5" aria-label={copy.wardrobe.rainFriendly} />
          )}
        </p>
        {(onEdit || onDelete) && (
          <div className="-ml-2 flex gap-1 pt-1">
            <button type="button" className="btn btn-ghost px-2 py-1 text-xs" onClick={onEdit} aria-label={`${copy.common.edit} ${garment.name}`}>
              <Pencil className="size-3.5" /> {copy.common.edit}
            </button>
            <button type="button" className="btn btn-ghost px-2 py-1 text-xs text-danger" onClick={onDelete} aria-label={`${copy.common.delete} ${garment.name}`}>
              <Trash2 className="size-3.5" /> {copy.common.delete}
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

export function WardrobeScreen() {
  const toast = useToast();
  const garments = useMyGarments();
  const [filter, setFilter] = useState<Filter>("all");
  const [form, setForm] = useState<FormState>({ open: false });
  const [importOpen, setImportOpen] = useState<number | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = garments.find((g) => g.id === detailId) ?? null;

  const openAdd = () => setForm({ open: true, garment: null, nonce: Date.now() });

  // The Studio links here with ?add=1 (manual form) or ?detect=1 (photo).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const add = params.get("add") === "1";
    const detect = params.get("detect") === "1";
    if (!add && !detect) return;
    window.history.replaceState(null, "", window.location.pathname);
    Promise.resolve().then(() =>
      detect ? setImportOpen(Date.now()) : setForm({ open: true, garment: null, nonce: Date.now() }),
    );
  }, []);

  const remove = async (g: Garment) => {
    if (!window.confirm(copy.wardrobe.deleteConfirm(g.name))) return;
    if (g.photoId) await deletePhoto(g.photoId);
    garmentsStore.set((list) => list.filter((x) => x.id !== g.id));
    toast.show(copy.wardrobe.deleted);
  };

  const visible = filter === "all" ? garments : garments.filter((g) => g.category === filter);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <p className="eyebrow">{copy.wardrobe.eyebrow}</p>
        </div>
        <div className="flex items-end justify-between gap-4">
          <h1 className="font-serif text-4xl tracking-tight">{copy.wardrobe.title}</h1>
          <span className="pb-1 text-sm text-muted">{copy.wardrobe.count(garments.length)}</span>
        </div>
      </header>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]" role="group" aria-label="Filtros">
        {(["all", ...GARMENT_CATEGORIES] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm transition ${
              filter === f ? "bg-ink text-paper" : "bg-surface ring-1 ring-line hover:bg-sand"
            }`}
          >
            {f === "all" ? copy.wardrobe.all : categoryLabels[f].plural}
          </button>
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" className="btn btn-primary w-full" onClick={openAdd}>
          <Plus className="size-4" /> {copy.wardrobe.add}
        </button>
        <button type="button" className="btn btn-secondary w-full" onClick={() => setImportOpen(Date.now())}>
          <ScanSearch className="size-4" /> {copy.photoImport.open}
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line p-8 text-center">
          <p className="font-serif text-lg">{garments.length === 0 ? copy.wardrobe.empty : copy.wardrobe.emptyFiltered}</p>
          {garments.length === 0 && <p className="mt-1 text-sm text-muted">{copy.wardrobe.emptyHint}</p>}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {visible.map((g) => (
            <GarmentCard
              key={g.id}
              garment={g}
              onOpen={() => setDetailId(g.id)}
              onEdit={() => setForm({ open: true, garment: g, nonce: Date.now() })}
              onDelete={() => remove(g)}
            />
          ))}
        </ul>
      )}

      <GarmentDetailSheet
        garment={detail}
        onClose={() => setDetailId(null)}
        onEdit={(g) => {
          setDetailId(null);
          setForm({ open: true, garment: g, nonce: Date.now() });
        }}
      />

      {importOpen !== null && <PhotoImportSheet key={importOpen} open onClose={() => setImportOpen(null)} />}

      {form.open && (
        <GarmentForm key={form.nonce} open garment={form.garment} onClose={() => setForm({ open: false })} />
      )}
    </div>
  );
}
