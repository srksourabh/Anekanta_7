"use client";

import {
  getHeptagonPoints,
  getFacetGradientAngle,
  pointsToSvgString,
  type Point,
} from "./heptagon-utils";

// ─── Gem color palette (matches full heptagon) ──────────────────────────────

const GEM_DEEP = "#0F2557";
const GEM_MID = "#1E40AF";
const GEM_BRIGHT = "#3B82F6";
const GEM_ICE = "#93C5FD";

const GHOST_OPACITY = 0.07;
const MIN_REVEAL = 0.3;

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

function revealOpacity(count: number, max: number): number {
  if (count === 0 || max === 0) return 0;
  const ratio = Math.min(count / max, 1);
  return MIN_REVEAL + ratio * (1 - MIN_REVEAL);
}

function buildSlicePath(center: Point, p1: Point, p2: Point): string {
  return `M ${center.x} ${center.y} L ${p1.x} ${p1.y} L ${p2.x} ${p2.y} Z`;
}

// ─── Component ───────────────────────────────────────────────────────────────

export function HeptagonMini({
  lensData,
  size = 48,
  className = "",
}: HeptagonMiniProps) {
  const NUM_SIDES = 7;
  const center: Point = { x: size / 2, y: size / 2 };
  const radius = (size / 2) * 0.82;
  const points = getHeptagonPoints(center.x, center.y, radius);

  const effectiveMax = Math.max(
    ...lensData.map((d) => d.contributorCount),
    1
  );

  // Average reveal for glow intensity
  const avgReveal =
    lensData.reduce((sum, l) => sum + revealOpacity(l.contributorCount, effectiveMax), 0) /
    NUM_SIDES;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
      style={{ display: "block" }}
    >
      <defs>
        {/* Per-facet gradients */}
        {lensData.map((_, i) => {
          const angle = getFacetGradientAngle(i);
          const rad = (angle * Math.PI) / 180;
          const x1 = 50 - 50 * Math.cos(rad);
          const y1 = 50 - 50 * Math.sin(rad);
          const x2 = 50 + 50 * Math.cos(rad);
          const y2 = 50 + 50 * Math.sin(rad);

          return (
            <linearGradient
              key={`mini-grad-${i}`}
              id={`mini-grad-${i}`}
              x1={`${x1}%`}
              y1={`${y1}%`}
              x2={`${x2}%`}
              y2={`${y2}%`}
            >
              <stop offset="0%" stopColor={GEM_DEEP} />
              <stop offset="50%" stopColor={GEM_MID} />
              <stop offset="100%" stopColor={GEM_BRIGHT} />
            </linearGradient>
          );
        })}

        {/* Light highlight */}
        <radialGradient id="mini-highlight" cx="35%" cy="30%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.3} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>

        {/* Clip to heptagon */}
        <clipPath id="mini-clip">
          <polygon points={pointsToSvgString(points)} />
        </clipPath>
      </defs>

      {/* Filled facets */}
      <g clipPath="url(#mini-clip)">
        {lensData.map((lens, i) => {
          const p1 = points[i];
          const p2 = points[(i + 1) % NUM_SIDES];
          const isPopulated = lens.contributorCount > 0;

          const facetOpacity = isPopulated
            ? revealOpacity(lens.contributorCount, effectiveMax)
            : GHOST_OPACITY;

          return (
            <path
              key={lens.lensId}
              d={buildSlicePath(center, p1, p2)}
              fill={`url(#mini-grad-${i})`}
              fillOpacity={facetOpacity}
              stroke="none"
            />
          );
        })}

        {/* Light reflection overlay */}
        <polygon
          points={pointsToSvgString(points)}
          fill="url(#mini-highlight)"
          fillOpacity={0.5 + avgReveal * 0.4}
          stroke="none"
        />
      </g>

      {/* Edge outlines */}
      {lensData.map((lens, i) => {
        const p1 = points[i];
        const p2 = points[(i + 1) % NUM_SIDES];
        const isPopulated = lens.contributorCount > 0;
        const edgeOpacity = isPopulated
          ? 0.3 + revealOpacity(lens.contributorCount, effectiveMax) * 0.5
          : 0.1;

        return (
          <line
            key={`edge-${i}`}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={GEM_ICE}
            strokeOpacity={edgeOpacity}
            strokeWidth={0.75}
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}
