/** How the avatar looks. Stored only on the device. */
export const SKIN_TONES = ["light", "lightMedium", "medium", "tan", "deep"] as const;
export type SkinTone = (typeof SKIN_TONES)[number];

export const HAIR_STYLES = ["short", "long", "bun", "none"] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];

export const HAIR_COLORS = ["black", "brown", "blond", "red", "gray"] as const;
export type HairColor = (typeof HAIR_COLORS)[number];

/** Neutral silhouettes; they say nothing about gender. */
export const BODY_SHAPES = ["straight", "curvy", "broad"] as const;
export type BodyShape = (typeof BODY_SHAPES)[number];

export interface AvatarSettings {
  skin: SkinTone;
  hair: HairStyle;
  hairColor: HairColor;
  body: BodyShape;
}

export const DEFAULT_AVATAR: AvatarSettings = {
  skin: "medium",
  hair: "short",
  hairColor: "brown",
  body: "straight",
};

export const SKIN_HEX: Record<SkinTone, string> = {
  light: "#f1d3bd",
  lightMedium: "#deb08e",
  medium: "#c48c63",
  tan: "#a06a45",
  deep: "#6b442f",
};

export const HAIR_HEX: Record<HairColor, string> = {
  black: "#272220",
  brown: "#5a3a26",
  blond: "#c9a35c",
  red: "#93421f",
  gray: "#a3a19c",
};

function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

/** Accepts anything read from storage; unknown fields fall back to defaults. */
export function parseAvatarSettings(value: unknown): AvatarSettings {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return {
    skin: isOneOf(SKIN_TONES, v.skin) ? v.skin : DEFAULT_AVATAR.skin,
    hair: isOneOf(HAIR_STYLES, v.hair) ? v.hair : DEFAULT_AVATAR.hair,
    hairColor: isOneOf(HAIR_COLORS, v.hairColor) ? v.hairColor : DEFAULT_AVATAR.hairColor,
    body: isOneOf(BODY_SHAPES, v.body) ? v.body : DEFAULT_AVATAR.body,
  };
}

/** True only for a complete, valid settings object (as written by the app). */
export function isAvatarSettings(value: unknown): value is AvatarSettings {
  if (!value || typeof value !== "object") return false;
  const parsed = parseAvatarSettings(value);
  const v = value as Record<string, unknown>;
  return (Object.keys(parsed) as (keyof AvatarSettings)[]).every((k) => v[k] === parsed[k]);
}
