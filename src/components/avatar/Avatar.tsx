import { useId } from "react";
import { COLORS } from "@/lib/recommendation/colors";
import { PatternDef } from "../PatternFill";
import { BODY_METRICS, VIEWBOX, bodyPaths, garmentShape, hairPaths } from "@/lib/avatar/geometry";
import type { AvatarLayer } from "@/lib/avatar/layers";
import { DEFAULT_AVATAR, HAIR_HEX, SKIN_HEX, type AvatarSettings } from "@/lib/avatar/settings";

const OUTLINE = "rgba(0,0,0,.30)";
const DETAIL = "rgba(0,0,0,.26)";

/** Neutral placeholder outfit shown before there is a recommendation. */
const GHOST: { kind: "tshirt" | "pants" | "sneakers" }[] = [{ kind: "pants" }, { kind: "sneakers" }, { kind: "tshirt" }];

/**
 * Flat 2D figure wearing the given layers. Purely presentational: layering
 * rules live in `avatarLayers`, geometry in `src/lib/avatar/geometry.ts`.
 */
export function Avatar({
  layers,
  settings = DEFAULT_AVATAR,
  ghost = false,
  className,
  title,
}: {
  layers: AvatarLayer[];
  settings?: AvatarSettings;
  /** Draws a dashed neutral outfit instead of the layers. */
  ghost?: boolean;
  className?: string;
  /** Accessible description; omit to hide the drawing from screen readers. */
  title?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const m = BODY_METRICS[settings.body];
  const body = bodyPaths(m);
  const hair = hairPaths(settings.hair);
  const skin = SKIN_HEX[settings.skin];
  const hairColor = HAIR_HEX[settings.hairColor];
  const skinStroke = { fill: skin, stroke: "rgba(0,0,0,.18)", strokeWidth: 1.2, strokeLinejoin: "round" as const };

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX.width} ${VIEWBOX.height}`}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <ellipse cx={100} cy={378} rx={48} ry={5} fill="rgba(0,0,0,.07)" />

      {hair.back && <path d={hair.back} fill={hairColor} />}
      <path d={body.arms} {...skinStroke} />
      {body.hands.map((h, i) => <ellipse key={i} {...h} {...skinStroke} />)}
      <path d={body.legs} {...skinStroke} />
      <path d={body.feet} {...skinStroke} />
      <path d={body.neck} {...skinStroke} />
      <path d={body.torso} {...skinStroke} />
      <ellipse {...body.head} {...skinStroke} />
      {hair.front && <path d={hair.front} fill={hairColor} />}
      {hair.bun && <circle {...hair.bun} fill={hairColor} />}

      {ghost
        ? GHOST.map(({ kind }) => {
            const s = garmentShape(kind, m);
            return (
              <path
                key={kind}
                d={s.fill}
                fill="var(--color-sand)"
                fillOpacity={0.92}
                stroke="var(--color-muted)"
                strokeOpacity={0.5}
                strokeWidth={1.3}
                strokeDasharray="4 3"
                strokeLinejoin="round"
              />
            );
          })
        : layers.map((layer) => {
            const s = garmentShape(layer.kind, m);
            const hex = COLORS[layer.color].hex;
            const patternId = `p${uid}${layer.slot}`;
            const patterned = layer.pattern && layer.pattern !== "solid";
            return (
              <g key={`${layer.slot}-${layer.garmentId}`} className="animate-fade">
                {patterned && (
                  <defs>
                    <PatternDef id={patternId} pattern={layer.pattern} hex={hex} size={9} />
                  </defs>
                )}
                <path d={s.fill} fill={hex} stroke={OUTLINE} strokeWidth={1.4} strokeLinejoin="round" />
                {patterned && <path d={s.fill} fill={`url(#${patternId})`} />}
                <path d={s.details} fill="none" stroke={DETAIL} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
    </svg>
  );
}
