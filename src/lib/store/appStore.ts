"use client";

import { useSyncExternalStore } from "react";
import { createPersistentStore, type PersistentStore } from "@/lib/storage/local";
import type { SavedOutfit } from "@/types/outfit";
import type { Garment } from "@/types/wardrobe";
import type { WeatherLocation } from "@/types/weather";
import { DEFAULT_AVATAR, isAvatarSettings, type AvatarSettings } from "@/lib/avatar/settings";
import { isWornOutfit, type WornOutfit } from "@/lib/avatar/worn";

const KEY_PREFIX = "smart-closet:v1:";

const isArray = <T,>(v: unknown): v is T[] => Array.isArray(v);

export const garmentsStore = createPersistentStore<Garment[]>(`${KEY_PREFIX}garments`, [], isArray<Garment>);
export const savedOutfitsStore = createPersistentStore<SavedOutfit[]>(`${KEY_PREFIX}saved`, [], isArray<SavedOutfit>);

function useStore<T>(store: PersistentStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.getServerSnapshot);
}

export const useMyGarments = () => useStore(garmentsStore);
export const useSavedOutfits = () => useStore(savedOutfitsStore);

/** How the avatar looks; device only, never sent anywhere. */
export const avatarStore = createPersistentStore<AvatarSettings>(`${KEY_PREFIX}avatar`, DEFAULT_AVATAR, isAvatarSettings);
export const useAvatarSettings = () => useStore(avatarStore);

/** What the avatar has on, so it is still dressed on the next visit. */
export const wornStore = createPersistentStore<WornOutfit | null>(`${KEY_PREFIX}worn`, null, isWornOutfit);
export const useWorn = () => useStore(wornStore);


export function newId(prefix: string): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

const isLocation = (v: unknown): v is WeatherLocation | null =>
  v === null ||
  (typeof v === "object" && v !== null && "latitude" in v && "longitude" in v && "name" in v);

/** City picked with the search box; null means "use geolocation". */
export const chosenLocationStore = createPersistentStore<WeatherLocation | null>(
  `${KEY_PREFIX}location`,
  null,
  isLocation,
);
