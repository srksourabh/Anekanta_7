"use client";

import { getHeptagonPoints } from "./heptagon-utils";

// ─── Design tokens ───────────────────────────────────────────────────────────

const COLOR_TEAL = "#2B6B5E";
const COLOR_CHARCOAL = "#1A1A1A";

const OPACITY_EMPTY = 0.15;
const OPACITY_MIN_POPULATED = 0.4;
const STROKE_WIDTH = 1.5;

// ─── Types ───────────────────────────────────────────────────────────────────

interface MiniLensDatum {
  lensId: number;
  contributorCount: number;
}

export interface HeptagonMiniProps {
  lensData: MiniLensDatum[];
  size?: number;
  className?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function contributorOpacity(count: number, max: number): number {
  if (count === 0 || max === 0) return 0;
  const ratio = Math.min(count / max, 1);
  return OPACITY_MIN_POPULATED + ratio * (1 - OPACITY_MIN_POPULATED);
}

// ─── Component ───────────────────────────────────────────────────────────────

/**
 * Compact heptagon for topic cards. No labels, no animation, no interaction.
 * Renders the 7-sided shape with sides colored by contributor density.
 */
export function HeptagonMini({
  lensData,
  size = 48,
  className = "",
}: HeptagonMiniProps) {
  const NUM_SIDES = 7;
  const center = { x: size / 2, y: size / 2 };
  const radius = (size / 2) * 0.8;
  const points = getHeptagonPoints(center.x, center.y, radius);

  const effectiveMax = Math.max(
    ...lensData.map((d) => d.contributorCount),
    1
  );

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
      style={{ display: "block" }}
    >
      {lensData.map((lens, i) => {
        const p1 = points[i];
        const p2 = points[(i + 1) % NUM_SIDES];
        const isPopulated = lens.contributorCount > 0;

        const strokeColor = isPopulated ? COLOR_TEAL : COLOR_CHARCOAL;
        const strokeOpacity = isPopulated
          ? contributorOpacity(lens.contributorCount, effectiveMax)
          : OPACITY_EMPTY;
        const strokeDash = isPopulated ? "none" : "2 2";

        return (
          <line
            key={lens.lensId}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={strokeColor}
            strokeOpacity={strokeOpacity}
            strokeWidth={STROKE_WIDTH}
            strokeDasharray={strokeDash}
            strokeLinecap="square"
          />
        );
      })}
    </svg>
  );
}
