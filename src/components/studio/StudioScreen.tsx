"use client";

import Link from "next/link";
import { Loader2, Plus, ScanSearch, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { copy } from "@/copy/es-AR";
import { fetchRecommendEnabled, getRecommender, pickNextOutfit, type RecommendationResult } from "@/lib/recommendation";
import { newId, savedOutfitsStore, useAvatarSettings, useMyGarments, useSavedOutfits } from "@/lib/store/appStore";
import { useWeather } from "@/lib/weather/useWeather";
import type { SavedOutfit, ScoredOutfit } from "@/types/outfit";
import type { Occasion } from "@/types/wardrobe";
import type { WeatherSnapshot } from "@/types/weather";
import { useToast } from "../Toast";
import { WeatherChip } from "../WeatherChip";
import { ColdStartNotice } from "./ColdStartNotice";
import { OccasionChat } from "./OccasionChat";
import { OccasionPicker } from "./OccasionPicker";
import { OutfitResult } from "./OutfitResult";
import { AvatarStage } from "../avatar/AvatarStage";
import { AvatarEditorSheet } from "../avatar/AvatarEditorSheet";

function weatherKey(w: WeatherSnapshot | null): string {
  if (!w) return "none";
  return [w.source, w.morning.temperature, w.afternoon.temperature, w.precipitationProbability, w.location?.latitude].join("|");
}

const sameLocalDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

interface Generated {
  key: string;
  result: RecommendationResult;
  current: ScoredOutfit | null;
  shown: Set<string>;
}

export function StudioScreen() {
  const toast = useToast();
  const weather = useWeather();
  const garments = useMyGarments();
  const saved = useSavedOutfits();
  const avatar = useAvatarSettings();
  const [editingAvatar, setEditingAvatar] = useState(false);
  const closeAvatarEditor = useCallback(() => setEditingAvatar(false), []);

  const [occasion, setOccasion] = useState<Occasion>("office");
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

  // AI only after the notice about what is sent is on screen.
  const recommender = useMemo(() => getRecommender({ ai: aiEnabled === true }), [aiEnabled]);

  const inputKey = `${occasion}|${garments.map((g) => g.id).join(",")}|${weatherKey(weather.weather)}|${note.trim()}`;

  const generate = async (forOccasion = occasion, forKey = inputKey) => {
    if (!weather.weather) return;
    setBusy(true);
    try {
      const result = await recommender.recommend({
        garments,
        occasion: forOccasion,
        weather: weather.weather,
        recentOutfits: saved,
        now: new Date(),
        note: note.trim() || undefined,
      });
      const current = result.status === "ok" ? result.outfits[0] : null;
      setGenerated({ key: forKey, result, current, shown: new Set(current ? [current.id] : []) });
    } finally {
      setBusy(false);
    }
  };

  const changeOccasion = (o: Occasion) => {
    setOccasion(o);
    // Keep the result in sync if the user already asked for one.
    if (generated) void generate(o, inputKey.replace(/^[^|]+/, o));
  };

  const tryAnother = () => {
    if (!generated || generated.result.status !== "ok") return;
    const { outfits } = generated.result;
    const next = pickNextOutfit(outfits, generated.shown, generated.current);
    if (!next) {
      toast.show(copy.studio.allShown);
      setGenerated({ ...generated, current: outfits[0], shown: new Set([outfits[0].id]) });
      return;
    }
    setGenerated({ ...generated, current: next, shown: new Set([...generated.shown, next.id]) });
  };

  const current = generated?.current ?? null;
  const isSaved = !!current && saved.some((s) => s.outfitKey === current.id && sameLocalDay(new Date(s.savedAt), new Date()));

  const save = () => {
    if (!current || !weather.weather) return;
    const w = weather.weather;
    const garmentsInOutfit = Object.values(current.pieces).filter((g) => g !== undefined);
    const entry: SavedOutfit = {
      id: newId("outfit"),
      outfitKey: current.id,
      garmentIds: garmentsInOutfit.map((g) => g.id),
      garments: garmentsInOutfit,
      occasion,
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

  const position = generated?.result.status === "ok" && current ? generated.result.outfits.indexOf(current) + 1 : 0;
  const stale = !!generated && generated.key !== inputKey;
  // Pinned while it is the next step; once an outfit is up to date, the
  // avatar's own actions take over and the button goes back in the flow.
  const pinButton = generated?.result.status !== "ok" || stale;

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

      <AvatarStage
        outfit={generated?.result.status === "ok" ? current : null}
        position={position}
        total={generated?.result.status === "ok" ? generated.result.outfits.length : 0}
        busy={busy}
        settings={avatar}
        caption={
          garments.length === 0
            ? copy.studio.avatar.emptyWardrobe
            : generated?.result.status === "insufficient"
              ? copy.studio.avatar.insufficient
              : copy.studio.avatar.empty
        }
        isSaved={isSaved}
        onTryAnother={tryAnother}
        onSave={save}
        onCustomize={() => setEditingAvatar(true)}
      />
      <AvatarEditorSheet open={editingAvatar} onClose={closeAvatarEditor} />

      <OccasionChat aiEnabled={aiEnabled} note={note} onNoteChange={setNote} onDetected={changeOccasion} />
      <OccasionPicker value={occasion} onChange={changeOccasion} />

      {generated?.result.status === "insufficient" && (
        <ColdStartNotice
          occasion={generated.result.occasion}
          missing={generated.result.missing}
        />
      )}

      {generated?.result.status === "ok" && current && (
        <OutfitResult
          outfit={current}
          stale={stale}
          engine={generated.result.engine}
          fallbackReason={generated.result.fallbackReason}
        />
      )}

      {/* When pinned, sticks above the bottom nav on phones. */}
      <div
        className={`space-y-2 ${pinButton ? "sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 -mx-4 bg-paper/90 px-4 py-3 backdrop-blur sm:bottom-0" : ""}`}
      >
        <button
          type="button"
          className="btn btn-primary w-full py-4 text-base shadow-lg shadow-ink/10"
          onClick={() => generate()}
          disabled={!weather.weather || busy}
        >
          {busy ? <Loader2 className="size-5 animate-spin" /> : <Sparkles className="size-5" />}
          {busy ? copy.studio.thinking : copy.studio.generate}
        </button>
        {aiEnabled && <p className="text-center text-xs text-muted">{copy.studio.aiConsent}</p>}
      </div>
    </div>
  );
}
