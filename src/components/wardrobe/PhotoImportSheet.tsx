"use client";

import { Camera, Loader2, ScanSearch } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { categoryLabels, colorLabels, copy, warmthLabels } from "@/copy/es-AR";
import { fetchCatalogEnabled, requestCatalog } from "@/lib/catalog/client";
import { KINDS_FOR_CATEGORY, type CatalogSuggestion } from "@/lib/catalog/schema";
import { compressImage, ImageProcessingError } from "@/lib/image/compress";
import { cropImage } from "@/lib/image/crop";
import { COLORS } from "@/lib/recommendation/colors";
import { savePhoto } from "@/lib/storage/photos";
import { garmentsStore, newId, wardrobeSourceStore } from "@/lib/store/appStore";
import { GARMENT_CATEGORIES, type Garment, type GarmentCategory } from "@/types/wardrobe";
import { GarmentIllustration } from "../GarmentIllustration";
import { Sheet } from "../Sheet";
import { StatusBadge } from "../StatusBadge";
import { useToast } from "../Toast";

interface DetectedItem {
  suggestion: CatalogSuggestion;
  include: boolean;
  crop?: { blob: Blob; url: string };
}

type Status = { busy: boolean; message?: string; error?: boolean };

/**
 * One photo in, several garments out: the user reviews what the AI found
 * and adds the selected items, each with its own crop as photo.
 */
export function PhotoImportSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [items, setItems] = useState<DetectedItem[]>([]);
  const [status, setStatus] = useState<Status>({ busy: false });
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetchCatalogEnabled().then((value) => !cancelled && setEnabled(value));
    const created = urls.current;
    return () => {
      cancelled = true;
      created.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const track = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    urls.current.push(url);
    return url;
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setItems([]);
    setStatus({ busy: true, message: copy.garmentForm.processing });
    try {
      const blob = await compressImage(file);
      setPhoto({ blob, url: track(blob) });
      setStatus({ busy: false });
    } catch (error) {
      const notImage = error instanceof ImageProcessingError && error.code === "notImage";
      setStatus({ busy: false, error: true, message: notImage ? copy.garmentForm.photoNotImage : copy.garmentForm.photoUnreadable });
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const detect = async () => {
    if (!photo) return;
    setItems([]);
    setStatus({ busy: true, message: copy.photoImport.detecting });
    const result = await requestCatalog(photo.blob);
    if (!result.ok) {
      setStatus({ busy: false, error: true, message: copy.garmentForm.aiErrors[result.code] });
      return;
    }
    // Crops are made on the device from the same image the model saw.
    const detected = await Promise.all(
      result.items.map(async (suggestion): Promise<DetectedItem> => {
        if (!suggestion.box) return { suggestion, include: true };
        try {
          const blob = await cropImage(photo.blob, suggestion.box);
          return { suggestion, include: true, crop: { blob, url: track(blob) } };
        } catch {
          return { suggestion, include: true };
        }
      }),
    );
    setItems(detected);
    setStatus({ busy: false, message: copy.photoImport.found(detected.length) });
  };

  const update = (index: number, change: Partial<DetectedItem> | ((s: CatalogSuggestion) => CatalogSuggestion)) =>
    setItems((list) =>
      list.map((item, i) =>
        i !== index ? item : typeof change === "function" ? { ...item, suggestion: change(item.suggestion) } : { ...item, ...change },
      ),
    );

  const selected = items.filter((i) => i.include && i.suggestion.name.trim());

  const save = async () => {
    setSaving(true);
    const now = new Date().toISOString();
    const garments: Garment[] = [];
    for (const { suggestion, crop } of selected) {
      let photoId: string | undefined;
      if (crop) {
        photoId = newId("photo");
        await savePhoto(photoId, crop.blob);
      }
      const { box: _box, ...fields } = suggestion;
      void _box;
      garments.push({
        ...fields,
        name: fields.name.trim(),
        // A garment with no occasion would never be recommended.
        occasions: fields.occasions.length ? fields.occasions : ["casual"],
        photoId,
        id: newId("garment"),
        createdAt: now,
      });
    }
    garmentsStore.set((list) => [...garments, ...list]);
    wardrobeSourceStore.set("mine");
    setSaving(false);
    toast.show(copy.photoImport.added(garments.length));
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={copy.photoImport.title}>
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-muted">{copy.photoImport.intro}</p>
          {enabled !== null && <StatusBadge status={enabled ? "working" : "comingSoon"} />}
        </div>

        {enabled === false ? (
          <p className="rounded-2xl bg-sand p-4 text-sm text-muted">{copy.garmentForm.aiNote}</p>
        ) : (
          <>
            <div className="flex items-center gap-4">
              <div className="size-24 shrink-0 overflow-hidden rounded-2xl bg-sand ring-1 ring-line">
                {photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo.url} alt="" className="size-full object-cover" />
                )}
              </div>
              <div className="space-y-2">
                <input
                  ref={fileInput}
                  id="import-photo"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
                <label htmlFor="import-photo" className="btn btn-secondary cursor-pointer py-2 text-sm">
                  <Camera className="size-4" /> {photo ? copy.photoImport.change : copy.photoImport.pick}
                </label>
                <button
                  type="button"
                  className="btn btn-primary py-2 text-sm"
                  disabled={!photo || !enabled || status.busy || saving}
                  onClick={detect}
                >
                  {status.busy ? <Loader2 className="size-4 animate-spin" /> : <ScanSearch className="size-4" />}
                  {copy.photoImport.detect}
                </button>
              </div>
            </div>
            {photo && !items.length && <p className="text-xs text-muted">{copy.photoImport.consent}</p>}
          </>
        )}

        {status.message && (
          <p className={`text-sm ${status.error ? "text-danger" : "text-muted"}`} role={status.error ? "alert" : "status"}>
            {status.message}
          </p>
        )}

        {items.length > 0 && (
          <>
            <p className="text-xs text-muted">{copy.photoImport.review}</p>
            <ul className="space-y-3">
              {items.map((item, index) => {
                const s = item.suggestion;
                return (
                  <li
                    key={index}
                    className={`flex gap-3 rounded-2xl bg-surface p-3 ring-1 ring-line transition ${item.include ? "" : "opacity-50"}`}
                  >
                    <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-sand">
                      {item.crop ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.crop.url} alt="" className="size-full object-cover" />
                      ) : (
                        <GarmentIllustration kind={s.kind} category={s.category} color={s.color} className="size-full p-2" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={item.include}
                          onChange={(e) => update(index, { include: e.target.checked })}
                          aria-label={copy.photoImport.include(s.name)}
                          className="size-5 shrink-0 accent-ink"
                        />
                        <input
                          className="field !py-1.5 text-sm"
                          value={s.name}
                          maxLength={60}
                          aria-label={copy.photoImport.name}
                          onChange={(e) => update(index, (prev) => ({ ...prev, name: e.target.value }))}
                        />
                      </div>
                      <select
                        className="field !py-1.5 text-sm"
                        value={s.category}
                        aria-label={copy.photoImport.category}
                        onChange={(e) =>
                          update(index, (prev) => {
                            const category = e.target.value as GarmentCategory;
                            return { ...prev, category, kind: KINDS_FOR_CATEGORY[category][0] };
                          })
                        }
                      >
                        {GARMENT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {categoryLabels[c].singular}
                          </option>
                        ))}
                      </select>
                      <p className="flex items-center gap-1.5 text-xs text-muted">
                        <span className="size-2.5 rounded-full ring-1 ring-black/15" style={{ backgroundColor: COLORS[s.color].hex }} aria-hidden="true" />
                        {colorLabels[s.color]} · {warmthLabels[s.warmth]} · F{s.formality}
                      </p>
                      {!item.crop && <p className="text-[11px] text-muted">{copy.photoImport.noPhotoThumb}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="sticky bottom-0 -mx-5 flex gap-2 bg-paper px-5 pt-2">
              <button type="button" className="btn btn-secondary flex-1" onClick={onClose}>
                {copy.common.cancel}
              </button>
              <button type="button" className="btn btn-primary flex-1" disabled={selected.length === 0 || saving} onClick={save}>
                {saving ? copy.photoImport.adding : copy.photoImport.add(selected.length)}
              </button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}
