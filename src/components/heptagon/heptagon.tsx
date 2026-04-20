"use client";

import { useEffect, useRef, useState } from "react";
import {
  getHeptagonPoints,
  getEdgeMidpoint,
  getLensLabelPosition,
  getSubFacets,
  getFacetGradientAngle,
  pointsToSvgString,
  type Point,
} from "./heptagon-utils";

// ─── Gem color palette ──────────────────────────────────────────────────────

const GEM_DEEP = "#0F2557";       // Deep sapphire base
const GEM_MID = "#1E40AF";        // Royal blue
const GEM_BRIGHT = "#3B82F6";     // Bright blue
const GEM_ICE = "#93C5FD";        // Ice blue highlight
const GEM_SHIMMER = "#DBEAFE";    // Near-white shimmer
const COLOR_TEAL = "#2B6B5E";     // Active/hover accent
const COLOR_CHARCOAL = "#1A1A1A";

const GHOST_OPACITY = 0.07;       // Unrevealed facet
const MIN_REVEAL = 0.3;           // Minimum opacity when any comments exist
const ANIMATION_DURATION_MS = 600;
const ANIMATION_STAGGER_MS = 120;

// ─── Types ───────────────────────────────────────────────────────────────────

interface LensDatum {
  lensId: number;
  name: string;
  contributorCount: number;
  hasFeatured: boolean;
}

export interface HeptagonProps {
  lensData: LensDatum[];
  maxContributors?: number;
  onLensClick?: (lensId: number) => void;
  activeLens?: number | null;
  isArchived?: boolean;
  size?: number;
  className?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildSlicePath(center: Point, p1: Point, p2: Point): string {
  return `M ${center.x} ${center.y} L ${p1.x} ${p1.y} L ${p2.x} ${p2.y} Z`;
}

function revealOpacity(count: number, max: number): number {
  if (count === 0 || max === 0) return 0;
  const ratio = Math.min(count / max, 1);
  return MIN_REVEAL + ratio * (1 - MIN_REVEAL);
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// ─── Component ───────────────────────────────────────────────────────────────

export function Heptagon({
  lensData,
  maxContributors,
  onLensClick,
  activeLens = null,
  isArchived = false,
  size = 400,
  className = "",
}: HeptagonProps) {
  const NUM_SIDES = 7;

  const skipAnimation = prefersReducedMotion() || isArchived;
  const [animatedSides, setAnimatedSides] = useState<boolean[]>(
    () => Array(NUM_SIDES).fill(skipAnimation)
  );
  const [hoveredSide, setHoveredSide] = useState<number | null>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (skipAnimation || hasAnimated.current) return;
    hasAnimated.current = true;

    const timers: ReturnType<typeof setTimeout>[] = [];
    lensData.forEach((_, i) => {
      const delay = i * ANIMATION_STAGGER_MS + ANIMATION_DURATION_MS;
      timers.push(
        setTimeout(() => {
          setAnimatedSides((prev) => {
            const next = [...prev];
            next[i] = true;
            return next;
          });
        }, delay)
      );
    });

    return () => timers.forEach(clearTimeout);
  }, [lensData, skipAnimation]);

  const viewBox = `0 0 ${size} ${size}`;
  const center: Point = { x: size / 2, y: size / 2 };
  const radius = (size / 2) * 0.62;
  const points = getHeptagonPoints(center.x, center.y, radius);

  const effectiveMax =
    maxContributors ??
    Math.max(...lensData.map((d) => d.contributorCount), 1);

  // Overall glow intensity: average reveal across all facets
  const avgReveal =
    lensData.reduce((sum, l) => sum + revealOpacity(l.contributorCount, effectiveMax), 0) /
    NUM_SIDES;

  const transitionStyle = skipAnimation
    ? "none"
    : `opacity ${ANIMATION_DURATION_MS}ms ease-out, fill-opacity ${ANIMATION_DURATION_MS}ms ease-out`;

  return (
    <svg
      viewBox={viewBox}
      width={size}
      height={size}
      aria-label="Jewel heptagon showing 7 lenses of dialogue"
      role="img"
      className={className}
      style={{ display: "block", overflow: "visible" }}
    >
      {/* ── SVG Definitions: gradients, filters ── */}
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
              key={`facet-grad-${i}`}
              id={`facet-grad-${i}`}
              x1={`${x1}%`}
              y1={`${y1}%`}
              x2={`${x2}%`}
              y2={`${y2}%`}
            >
              <stop offset="0%" stopColor={GEM_DEEP} />
              <stop offset="35%" stopColor={GEM_MID} />
              <stop offset="70%" stopColor={GEM_BRIGHT} />
              <stop offset="100%" stopColor={GEM_ICE} />
            </linearGradient>
          );
        })}

        {/* Sub-facet highlight gradients (lighter shade for inner triangles) */}
        {lensData.map((_, i) => (
          <linearGradient
            key={`subfacet-grad-${i}`}
            id={`subfacet-grad-${i}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor={GEM_BRIGHT} stopOpacity={0.6} />
            <stop offset="100%" stopColor={GEM_ICE} stopOpacity={0.3} />
          </linearGradient>
        ))}

        {/* Outer glow filter */}
        <filter id="gem-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur in="SourceGraphic" stdDeviation={4 + avgReveal * 8} result="blur" />
          <feColorMatrix
            in="blur"
            type="matrix"
            values={`0 0 0 0 0.23  0 0 0 0 0.51  0 0 0 0 0.96  0 0 0 ${0.3 + avgReveal * 0.5} 0`}
            result="colorBlur"
          />
          <feMerge>
            <feMergeNode in="colorBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Light reflection overlay gradient */}
        <radialGradient id="gem-highlight" cx="35%" cy="30%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.35} />
          <stop offset="60%" stopColor="#FFFFFF" stopOpacity={0.08} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>

        {/* Clip path for the heptagon shape */}
        <clipPath id="heptagon-clip">
          <polygon points={pointsToSvgString(points)} />
        </clipPath>
      </defs>

      {/* ── Outer glow layer (behind everything) ── */}
      <g filter={avgReveal > 0.05 ? "url(#gem-glow)" : undefined}>
        <polygon
          points={pointsToSvgString(points)}
          fill={GEM_MID}
          fillOpacity={avgReveal * 0.15}
          stroke="none"
        />
      </g>

      {/* ── Main faceted gem ── */}
      <g clipPath="url(#heptagon-clip)">
        {lensData.map((lens, i) => {
          const p1 = points[i];
          const p2 = points[(i + 1) % NUM_SIDES];

          const isPopulated = lens.contributorCount > 0;
          const isAnimated = animatedSides[i];
          const isActive = activeLens === lens.lensId;
          const isHovered = hoveredSide === i;
          const showRevealed = isPopulated && isAnimated;

          // Facet opacity
          let facetOpacity = GHOST_OPACITY;
          if (showRevealed) {
            facetOpacity = revealOpacity(lens.contributorCount, effectiveMax);
            if (isHovered && !isArchived) facetOpacity = Math.min(facetOpacity + 0.15, 1);
          }

          // Active lens override
          const fillUrl = isActive
            ? COLOR_TEAL
            : `url(#facet-grad-${i})`;
          const fillOpacity = isActive
            ? 0.7
            : facetOpacity;

          // Sub-facets for gem cut look
          const subFacets = getSubFacets(center, p1, p2);

          const interactiveProps =
            !isArchived && onLensClick
              ? {
                  onClick: () => onLensClick(lens.lensId),
                  onMouseEnter: () => setHoveredSide(i),
                  onMouseLeave: () => setHoveredSide(null),
                  style: { cursor: "pointer" as const, transition: transitionStyle },
                }
              : { style: { transition: transitionStyle } };

          return (
            <g key={lens.lensId} role="group" aria-label={lens.name}>
              {/* Main slice fill */}
              <path
                d={buildSlicePath(center, p1, p2)}
                fill={fillUrl}
                fillOpacity={fillOpacity}
                stroke="none"
                {...interactiveProps}
              />

              {/* Sub-facet dividing lines (gem cut effect) — only when revealed */}
              {showRevealed && (
                <g style={{ pointerEvents: "none", transition: transitionStyle }}>
                  {subFacets.map((sf, si) => (
                    <polygon
                      key={si}
                      points={pointsToSvgString(sf.points)}
                      fill={`url(#subfacet-grad-${i})`}
                      fillOpacity={facetOpacity * 0.4}
                      stroke={GEM_ICE}
                      strokeOpacity={facetOpacity * 0.5}
                      strokeWidth={0.5}
                    />
                  ))}
                </g>
              )}

              {/* Sparkle dot for featured statements */}
              {lens.hasFeatured && showRevealed && (
                <circle
                  cx={getEdgeMidpoint(p1, p2).x}
                  cy={getEdgeMidpoint(p1, p2).y}
                  r={3}
                  fill={GEM_SHIMMER}
                  style={{ pointerEvents: "none" }}
                />
              )}
            </g>
          );
        })}

        {/* Light reflection overlay — clipped to heptagon shape */}
        <polygon
          points={pointsToSvgString(points)}
          fill="url(#gem-highlight)"
          fillOpacity={0.6 + avgReveal * 0.3}
          stroke="none"
          style={{ pointerEvents: "none" }}
        />
      </g>

      {/* ── Edge outlines (gem border) ── */}
      {lensData.map((lens, i) => {
        const p1 = points[i];
        const p2 = points[(i + 1) % NUM_SIDES];
        const isPopulated = lens.contributorCount > 0;
        const isAnimated = animatedSides[i];
        const showRevealed = isPopulated && isAnimated;
        const isActive = activeLens === lens.lensId;

        const edgeOpacity = isActive
          ? 1
          : showRevealed
          ? 0.4 + revealOpacity(lens.contributorCount, effectiveMax) * 0.6
          : 0.12;

        return (
          <line
            key={`edge-${i}`}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={isActive ? COLOR_TEAL : GEM_ICE}
            strokeOpacity={edgeOpacity}
            strokeWidth={isActive ? 2.5 : 1}
            strokeLinecap="round"
            style={{ pointerEvents: "none", transition: transitionStyle }}
          />
        );
      })}

      {/* ── Labels outside each edge ── */}
      {lensData.map((lens, i) => {
        const labelPos = getLensLabelPosition(center.x, center.y, radius, i, 22);
        const isActive = activeLens === lens.lensId;
        const isPopulated = lens.contributorCount > 0;
        const isAnimated = animatedSides[i];
        const showRevealed = isPopulated && isAnimated;

        const labelIsRight = labelPos.x > center.x + 10;
        const labelIsLeft = labelPos.x < center.x - 10;
        const textAnchor = labelIsRight ? "start" : labelIsLeft ? "end" : "middle";

        return (
          <text
            key={`label-${lens.lensId}`}
            x={labelPos.x}
            y={labelPos.y}
            textAnchor={textAnchor}
            dominantBaseline="middle"
            fontSize={size < 300 ? 9 : 11}
            fontFamily="Inter, system-ui, sans-serif"
            fill={isActive ? COLOR_TEAL : COLOR_CHARCOAL}
            fillOpacity={isActive ? 1 : showRevealed ? 0.85 : 0.35}
            fontWeight={isActive ? 600 : 400}
            style={{
              pointerEvents: "none",
              userSelect: "none",
              transition: transitionStyle,
            }}
          >
            {lens.name}
          </text>
        );
      })}
    </svg>
  );
}
