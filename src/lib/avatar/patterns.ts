/**
 * Ink for pattern marks: dark on light fabrics, light on dark ones, so
 * stripes and dots stay visible on any garment color.
 */
export function patternInk(hex: string): string {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  if (!Number.isFinite(n)) return "rgba(0,0,0,.3)";
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  // Relative luminance approximation (sRGB weights), 0-255.
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 140 ? "rgba(0,0,0,.30)" : "rgba(255,255,255,.55)";
}
