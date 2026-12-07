import { z } from "zod";
import { COLOR_IDS, GARMENT_CATEGORIES, GARMENT_KINDS, OCCASIONS, WARMTH_LEVELS, type Formality } from "@/types/wardrobe";
import type { RecommendationInput, StylistRequest } from "../types";

/** Bounds for /api/recommend (protection 4): every list and string is capped. */
export const MAX_GARMENTS = 120;
export const MAX_RECENT = 60;
export const MAX_NOTE_LENGTH = 200;
export const MAX_BODY_BYTES = 64 * 1024;

const GarmentSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(60),
  category: z.enum(GARMENT_CATEGORIES),
  kind: z.enum(GARMENT_KINDS).optional(),
  color: z.enum(COLOR_IDS),
  warmth: z.enum(WARMTH_LEVELS),
  formality: z.number().int().min(1).max(5),
  occasions: z.array(z.enum(OCCASIONS)).max(OCCASIONS.length),
  rainFriendly: z.boolean(),
});

const temperature = z.number().min(-60).max(60);
const point = z.object({ hour: z.number().int().min(0).max(23), temperature });

const WeatherSchema = z.object({
  source: z.enum(["live", "manual"]),
  temperatureNow: temperature,
  min: temperature,
  max: temperature,
  morning: point,
  afternoon: point,
  precipitationProbability: z.number().min(0).max(100),
  weatherCode: z.number().int().optional(),
});

const RecentSchema = z.object({
  outfitKey: z.string().max(900),
  garmentIds: z.array(z.string().max(80)).max(5),
  savedAt: z.string().max(40),
});

export const RecommendRequestSchema = z.object({
  garments: z.array(GarmentSchema).max(MAX_GARMENTS),
  weather: WeatherSchema,
  recentOutfits: z.array(RecentSchema).max(MAX_RECENT),
  note: z.string().max(MAX_NOTE_LENGTH).optional(),
});

export type RecommendRequest = z.infer<typeof RecommendRequestSchema>;

/** Strips client-only fields (photos, dates) before anything leaves the device. */
export function toRecommendRequest(input: StylistRequest): RecommendRequest {
  return {
    garments: input.garments.map((g) => ({
      id: g.id,
      name: g.name,
      category: g.category,
      kind: g.kind,
      color: g.color,
      warmth: g.warmth,
      formality: g.formality,
      occasions: g.occasions,
      rainFriendly: g.rainFriendly,
    })),
    weather: {
      source: input.weather.source,
      temperatureNow: input.weather.temperatureNow,
      min: input.weather.min,
      max: input.weather.max,
      morning: input.weather.morning,
      afternoon: input.weather.afternoon,
      precipitationProbability: input.weather.precipitationProbability,
      weatherCode: input.weather.weatherCode,
    },
    recentOutfits: input.recentOutfits.slice(0, MAX_RECENT),
    note: normalizeNote(input.note),
  };
}

export function normalizeNote(note: string | undefined): string | undefined {
  const clean = (note ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_NOTE_LENGTH);
  return clean || undefined;
}

/**
 * Server side: rebuilds the rules input from a validated body. The occasion
 * is not part of it: the rules run once per occasion and the AI chooses.
 */
export function fromRecommendRequest(body: RecommendRequest, now: Date): Omit<RecommendationInput, "occasion"> {
  const note = normalizeNote(body.note);
  return {
    garments: body.garments.map((g) => ({
      ...g,
      formality: g.formality as Formality,
      createdAt: now.toISOString(),
    })),
    weather: { ...body.weather, fetchedAt: now.toISOString() },
    recentOutfits: body.recentOutfits,
    now,
    note,
    // Only widen the pool when the user said something the weather may not show.
    optionalOuterwear: Boolean(note),
  };
}
