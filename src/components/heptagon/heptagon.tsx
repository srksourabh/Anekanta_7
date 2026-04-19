"use client";

import { useEffect, useRef, useState } from "react";
import {
  getHeptagonPoints,
  getEdgeMidpoint,
  getLensLabelPosition,
  type Point,
} from "./heptagon-utils";

// ─── Design tokens (kept as constants, not hardcoded magic strings) ──────────

const COLOR_TEAL = "#2B6B5E";
const COLOR_TEAL_LIGHT = "#E8F0EE";
const COLOR_CHARCOAL = "#1A1A1A";

const OPACITY_EMPTY = 0.15;
const OPACITY_MIN_POPULATED = 0.4;
const STROKE_WIDTH = 1.5;
const FEATURE_DOT_RADIUS = 4;
const ANIMATION_DURATION_MS = 700;
const ANIMATION_STAGGER_MS = 100;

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

/** Build an SVG path string for the triangular slice from center to one edge. */
function buildSlicePath(center: Point, p1: Point, p2: Point): string {
  return `M ${center.x} ${center.y} L ${p1.x} ${p1.y} L ${p2.x} ${p2.y} Z`;
}

/** Build an SVG path string for a single edge between two vertices. */
function buildEdgePath(p1: Point, p2: Point): string {
  return `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
}

/**
 * Scale a contributor count to a stroke opacity in [0.4, 1.0].
 * When there are no contributors, returns 0 (caller decides what to do).
 */
function contributorOpacity(count: number, max: number): number {
  if (count === 0 || max === 0) return 0;
  const ratio = Math.min(count / max, 1);
  return OPACITY_MIN_POPULATED + ratio * (1 - OPACITY_MIN_POPULATED);
}

/** Detect the user's prefers-reduced-motion preference. */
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

  // Track which sides have completed their entrance animation.
  // Index i = true means side i is showing its final populated state.
  const skipAnimation = prefersReducedMotion() || isArchived;
  const [animatedSides, setAnimatedSides] = useState<boolean[]>(
    () => Array(NUM_SIDES).fill(skipAnimation)
  );

  // Track which side is being hovered (only in interactive mode).
  const [hoveredSide, setHoveredSide] = useState<number | null>(null);

  const hasAnimated = useRef(false);

  useEffect(() => {
    if (skipAnimation || hasAnimated.current) return;
    hasAnimated.current = true;

    lensData.forEach((_, i) => {
      const delay = i * ANIMATION_STAGGER_MS + ANIMATION_DURATION_MS;
      const timerId = setTimeout(() => {
        setAnimatedSides((prev) => {
          const next = [...prev];
          next[i] = true;
          return next;
        });
      }, delay);

      // Cleanup if component unmounts during animation
      return () => clearTimeout(timerId);
    });
  }, [lensData, skipAnimation]);

  // Derived geometry
  const viewBox = `0 0 ${size} ${size}`;
  const center: Point = { x: size / 2, y: size / 2 };
  // Leave room for labels outside the heptagon
  const radius = (size / 2) * 0.62;
  const points = getHeptagonPoints(center.x, center.y, radius);

  // The effective max for opacity normalization
  const effectiveMax =
    maxContributors ??
    Math.max(...lensData.map((d) => d.contributorCount), 1);

  return (
    <svg
      viewBox={viewBox}
      width={size}
      height={size}
      aria-label="Heptagon showing 7 lenses of dialogue"
      role="img"
      className={className}
      style={{ display: "block", overflow: "visible" }}
    >
      {lensData.map((lens, i) => {
        const p1 = points[i];
        const p2 = points[(i + 1) % NUM_SIDES];
        const midpoint = getEdgeMidpoint(p1, p2);
        const labelPos = getLensLabelPosition(
          center.x,
          center.y,
          radius,
          i,
          22
        );

        const isPopulated = lens.contributorCount > 0;
        const isAnimated = animatedSides[i];
        const isActive = activeLens === lens.lensId;
        const isHovered = hoveredSide === i;

        // The side shows its final state once animated; otherwise shows base empty state.
        const showPopulated = isPopulated && isAnimated;

        // Stroke properties
        const strokeColor = showPopulated ? COLOR_TEAL : COLOR_CHARCOAL;
        const strokeOpacity = showPopulated
          ? contributorOpacity(lens.contributorCount, effectiveMax)
          : OPACITY_EMPTY;
        const strokeDash = showPopulated ? "none" : "4 4";
        // Brighten on hover (not in archive mode)
        const strokeOpacityFinal =
          !isArchived && isHovered && showPopulated
            ? Math.min(strokeOpacity + 0.2, 1)
            : strokeOpacity;

        // Slice fill for active selection — strong contrast when clicked
        const sliceFill = isActive ? COLOR_TEAL : isHovered ? COLOR_TEAL_LIGHT : "transparent";
        const sliceFillOpacity = isActive ? 0.25 : isHovered ? 0.4 : 0;

        // Text anchor based on which quadrant the label falls in
        const labelIsRight = labelPos.x > center.x + 10;
        const labelIsLeft = labelPos.x < center.x - 10;
        const textAnchor = labelIsRight
          ? "start"
          : labelIsLeft
          ? "end"
          : "middle";

        const interactiveProps =
          !isArchived && onLensClick
            ? {
                onClick: () => onLensClick(lens.lensId),
                onMouseEnter: () => setHoveredSide(i),
                onMouseLeave: () => setHoveredSide(null),
                style: { cursor: "pointer" },
              }
            : {};

        return (
          <g key={lens.lensId} role="group" aria-label={lens.name}>
            {/* Clickable slice — transparent fill that covers the whole triangle */}
            <path
              d={buildSlicePath(center, p1, p2)}
              fill={sliceFill}
              fillOpacity={sliceFillOpacity}
              stroke="none"
              {...interactiveProps}
              style={{
                ...interactiveProps.style,
                transition: skipAnimation
                  ? "none"
                  : `fill-opacity ${ANIMATION_DURATION_MS}ms ease`,
              }}
            />

            {/* Edge line */}
            <path
              d={buildEdgePath(p1, p2)}
              stroke={isActive ? COLOR_TEAL : strokeColor}
              strokeOpacity={isActive ? 1 : strokeOpacityFinal}
              strokeWidth={isActive ? 3.5 : STROKE_WIDTH}
              strokeDasharray={isActive ? "none" : strokeDash}
              strokeLinecap="square"
              fill="none"
              style={{
                transition: skipAnimation
                  ? "none"
                  : `stroke ${ANIMATION_DURATION_MS}ms ease, stroke-opacity ${ANIMATION_DURATION_MS}ms ease`,
                pointerEvents: "none",
              }}
            />

            {/* Featured dot on the edge midpoint */}
            {lens.hasFeatured && showPopulated && (
              <circle
                cx={midpoint.x}
                cy={midpoint.y}
                r={FEATURE_DOT_RADIUS}
                fill={COLOR_TEAL}
                style={{ pointerEvents: "none" }}
              />
            )}

            {/* Lens label outside the edge */}
            <text
              x={labelPos.x}
              y={labelPos.y}
              textAnchor={textAnchor}
              dominantBaseline="middle"
              fontSize={size < 300 ? 9 : 11}
              fontFamily="Inter, system-ui, sans-serif"
              fill={isActive ? COLOR_TEAL : COLOR_CHARCOAL}
              fillOpacity={isActive ? 1 : showPopulated ? 0.8 : 0.4}
              fontWeight={isActive ? 600 : 400}
              style={{
                pointerEvents: "none",
                userSelect: "none",
                transition: skipAnimation
                  ? "none"
                  : `fill-opacity ${ANIMATION_DURATION_MS}ms ease`,
              }}
            >
              {lens.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
