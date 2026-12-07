import type { GarmentPattern } from "@/types/wardrobe";
import { patternInk } from "@/lib/avatar/patterns";

/**
 * `<pattern>` definition for a garment's surface. `size` is the tile in the
 * drawing's own units, so the same marks look right at any scale. Returns
 * null for solid garments.
 */
export function PatternDef({ id, pattern, hex, size }: { id: string; pattern: GarmentPattern | undefined; hex: string; size: number }) {
  if (!pattern || pattern === "solid") return null;
  const ink = patternInk(hex);
  const s = size;
  return (
    <pattern id={id} width={s} height={s} patternUnits="userSpaceOnUse">
      {pattern === "striped" && <rect y={s * 0.15} width={s} height={s * 0.35} fill={ink} />}
      {pattern === "checked" && (
        <>
          <rect width={s * 0.5} height={s} fill={ink} opacity={0.7} />
          <rect width={s} height={s * 0.5} fill={ink} opacity={0.7} />
        </>
      )}
      {pattern === "dotted" && <circle cx={s / 2} cy={s / 2} r={s * 0.2} fill={ink} />}
      {pattern === "print" && (
        <>
          <circle cx={s * 0.25} cy={s * 0.3} r={s * 0.14} fill={ink} />
          <circle cx={s * 0.72} cy={s * 0.72} r={s * 0.1} fill={ink} />
          <path d={`M${s * 0.6} ${s * 0.12} l${s * 0.14} ${s * 0.14} l-${s * 0.14} ${s * 0.14} l-${s * 0.14} -${s * 0.14} Z`} fill={ink} />
        </>
      )}
    </pattern>
  );
}
