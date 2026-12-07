"use client";

import Link from "next/link";
import { CircleAlert, Plus, ScanSearch } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { copy } from "@/copy/es-AR";
import { fetchRecommendEnabled, getRecommender, type RecommendationResult } from "@/lib/recommendation";
import { newId, savedOutfitsStore, useAvatarSettings, useMyGarments, useSavedOutfits, useWorn, wornStore } from "@/lib/store/appStore";
import { isCompleteOutfit, localDay, resolveWorn, slotsFromPieces, wornKey, type WornSlots } from "@/lib/avatar/worn";
import { DressSheet } from "../avatar/DressSheet";
import { useWeather } from "@/lib/weather/useWeather";
import type { OutfitPieces, SavedOutfit } from "@/types/outfit";
import type { Occasion } from "@/types/wardrobe";
import type { WeatherSnapshot } from "@/types/weather";
import { useToast } from "../Toast";
import { WeatherChip } from "../WeatherChip";
import { ColdStartNotice } from "./ColdStartNotice";
import { OutfitResult } from "./OutfitResult";
import { PromptComposer } from "./PromptComposer";
import { AvatarStage } from "../avatar/AvatarStage";
import { AvatarEditorSheet } from "../avatar/AvatarEditorSheet";

function weatherKey(w: WeatherSnapshot | null): string {
  if (!w) return "none";
  return [w.source, w.morning.temperature, w.afternoon.temperature, w.precipitationProbability, w.location?.latitude].join("|");
}

const sameLocalDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

const dayFormat = new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric" });
/** "sábado 6" for a stored YYYY-MM-DD day. */
function dayLabel(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return dayFormat.format(new Date(y, m - 1, d));
}

interface Generated {
  /** Inputs it was asked with, to tell when it is out of date. */
  key: string;
  result: RecommendationResult;
}

export function StudioScreen() {
  const toast = useToast();
  const weather = useWeather();
  const garments = useMyGarments();
  const saved = useSavedOutfits();
  const avatar = useAvatarSettings();
  const [editingAvatar, setEditingAvatar] = useState(false);
  const closeAvatarEditor = useCallback(() => setEditingAvatar(false), []);
  const [dressing, setDressing] = useState(false);
  const closeDressing = useCallback(() => setDressing(false), []);
  const worn = useWorn();
  const wornPieces = useMemo(() => resolveWorn(worn, garments), [worn, garments]);
  const wornSlots: WornSlots = worn && wornPieces ? worn.slots : {};
  const currentWornKey = wornKey(wornSlots);

  const [generated, setGenerated] = useState<Generated | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  /** null while checking; false means AI is not configured or unreachable. */
  const [aiEnabled, setAiEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchRecommendEnabled().then((enabled) => !cancelled && setAiEnabled(enabled));
    return () => {
      cancelled = true;
    };
  }, []);

  const recommender = useMemo(() => getRecommender(), []);

  const inputKey = `${garments.map((g) => g.id).join(",")}|${weatherKey(weather.weather)}|${note.trim()}`;

  /** Puts an outfit on the avatar and remembers it for the next visit. */
  const wear = (pieces: Partial<OutfitPieces>, origin: "recommendation" | "manual", occasion: Occasion) => {
    const slots = slotsFromPieces(pieces);
    wornStore.set(Object.keys(slots).length ? { slots, occasion, day: localDay(new Date()), origin } : null);
  };

  const dressManually = (slots: WornSlots) =>
    wornStore.set(
      Object.keys(slots).length
        ? { slots, occasion: worn?.occasion ?? "casual", day: localDay(new Date()), origin: "manual" }
        : null,
    );

  // Only sent after the notice of what is sent is on screen (aiEnabled).
  const generate = async () => {
    if (!weather.weather || !aiEnabled || busy) return;
    const key = inputKey;
    setBusy(true);
    try {
      const result = await recommender.recommend({
        garments,
        weather: weather.weather,
        recentOutfits: saved,
        now: new Date(),
        note: note.trim() || undefined,
      });
      setGenerated({ key, result });
      if (result.status === "ok") wear(result.outfits[0].pieces, "recommendation", result.occasion);
    } finally {
      setBusy(false);
    }
  };

  const result = generated?.result;
  const options = result?.status === "ok" ? result.outfits : [];
  const pickOption = (index: number) => {
    if (result?.status === "ok") wear(result.outfits[index].pieces, "recommendation", result.occasion);
  };

  // Only read the clock when there is a stored outfit: that never happens
  // during the static prerender, where `new Date()` is not allowed.
  const today = worn ? localDay(new Date()) : "";
  // The recommendation's reasons only apply while the avatar wears one of the options.
  const recommendationOn = options.find((o) => o.id === currentWornKey) ?? null;
  const canSave = isCompleteOutfit(wornPieces) && !!weather.weather;
  const isSaved =
    !!wornPieces && saved.some((s) => s.outfitKey === currentWornKey && sameLocalDay(new Date(s.savedAt), new Date()));

  const save = () => {
    if (!worn || !isCompleteOutfit(wornPieces) || !weather.weather) return;
    const w = weather.weather;
    const garmentsInOutfit = Object.values(wornPieces).filter((g) => g !== undefined);
    const entry: SavedOutfit = {
      id: newId("outfit"),
      outfitKey: currentWornKey,
      garmentIds: garmentsInOutfit.map((g) => g.id),
      garments: garmentsInOutfit,
      occasion: worn.occasion,
      weather: {
        temperatureNow: w.temperatureNow,
        min: w.min,
        max: w.max,
        precipitationProbability: w.precipitationProbability,
        source: w.source,
        locationName: weather.location?.kind === "geo" ? copy.weather.currentLocation : weather.location?.location.name,
      },
      savedAt: new Date().toISOString(),
    };
    savedOutfitsStore.set((prev) => [entry, ...prev]);
    toast.show(copy.studio.savedToast);
  };

  const stale = !!generated && generated.key !== inputKey;
  const wornIsOld = !!worn && !!wornPieces && worn.day !== today;

  const stageLabel = !wornPieces
    ? undefined
    : recommendationOn && result?.status === "ok"
      ? copy.studio.forOccasion(result.occasion)
      : wornIsOld && worn
        ? copy.studio.avatar.lastFrom(dayLabel(worn.day))
        : worn?.origin === "manual"
          ? copy.studio.avatar.manualLabel
          : copy.studio.avatar.todayLabel;
  const resultNote =
    !worn || recommendationOn
      ? undefined
      : wornIsOld
        ? copy.studio.avatar.lastNote(dayLabel(worn.day))
        : worn.origin === "manual"
          ? copy.studio.avatar.manualNote
          : copy.studio.avatar.todayNote;

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">{copy.studio.eyebrow}</p>
          <WeatherChip weather={weather} />
        </div>
        <h1 className="font-serif text-3xl leading-tight tracking-tight sm:text-5xl">{copy.studio.title}</h1>
        <p className="hidden max-w-prose text-muted sm:block">{copy.studio.subtitle}</p>
      </header>

      {garments.length === 0 && (
        <section className="rounded-3xl bg-accent-soft p-5">
          <h2 className="font-serif text-lg">{copy.studio.emptyWardrobe.title}</h2>
          <p className="mt-1 text-sm">{copy.studio.emptyWardrobe.body}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/wardrobe?detect=1" className="btn btn-primary">
              <ScanSearch className="size-4" /> {copy.photoImport.open}
            </Link>
            <Link href="/wardrobe?add=1" className="btn btn-secondary">
              <Plus className="size-4" /> {copy.wardrobe.add}
            </Link>
          </div>
        </section>
      )}

      <PromptComposer
        note={note}
        onNoteChange={setNote}
        onSubmit={() => void generate()}
        busy={busy}
        aiEnabled={aiEnabled}
        disabled={!weather.weather || garments.length === 0}
      />

      {result?.status === "error" && (
        <section role="alert" className="animate-rise rounded-3xl bg-warning-bg p-4 text-sm text-warning">
          <h2 className="flex items-center gap-2 font-medium">
            <CircleAlert className="size-4" /> {copy.studio.error.title}
          </h2>
          <p className="mt-1">{copy.studio.error[result.reason]}</p>
        </section>
      )}

      <AvatarStage
        pieces={wornPieces}
        outfitKey={currentWornKey}
        label={stageLabel}
        options={options.map((o) => ({ key: o.id, pieces: o.pieces }))}
        onPickOption={pickOption}
        canSave={canSave}
        canDress={garments.length > 0}
        onDress={() => setDressing(true)}
        busy={busy}
        settings={avatar}
        caption={
          garments.length === 0
            ? copy.studio.avatar.emptyWardrobe
            : result?.status === "insufficient"
              ? copy.studio.avatar.insufficient
              : copy.studio.avatar.empty
        }
        isSaved={isSaved}
        onSave={save}
        onCustomize={() => setEditingAvatar(true)}
      />
      <AvatarEditorSheet open={editingAvatar} onClose={closeAvatarEditor} />
      <DressSheet
        open={dressing}
        onClose={closeDressing}
        garments={garments}
        slots={wornSlots}
        pieces={wornPieces}
        settings={avatar}
        onChange={dressManually}
      />

      {recommendationOn && options.length === 1 && <p className="-mt-2 px-1 text-xs text-muted">{copy.studio.options.single}</p>}


      {result?.status === "insufficient" && <ColdStartNotice occasion={result.occasion} missing={result.missing} />}

      {wornPieces && (
        <OutfitResult
          pieces={wornPieces}
          note={resultNote}
          recommendation={
recommendationOn ? { outfit: recommendationOn, stale } : undefined
          }
        />
      )}

    </div>
  );
}
