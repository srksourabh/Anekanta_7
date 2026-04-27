"use client";

import { useId } from "react";
import {
  getHeptagonPoints,
  getSubFacets,
  getFacetGradientAngle,
  pointsToSvgString,
  type Point,
} from "./heptagon-utils";

const GEM_DEEP = "#0F2557";
const GEM_MID = "#1E40AF";
const GEM_BRIGHT = "#3B82F6";
const GEM_ICE = "#93C5FD";

const NUM_SIDES = 7;

function buildSlicePath(center: Point, p1: Point, p2: Point): string {
  return `M ${center.x} ${center.y} L ${p1.x} ${p1.y} L ${p2.x} ${p2.y} Z`;
}

export interface HeptagonJewelProps {
  size?: number;
  className?: string;
}

export function HeptagonJewel({ size = 56, className = "" }: HeptagonJewelProps) {
  const uid = useId().replace(/:/g, "");
  const center: Point = { x: size / 2, y: size / 2 };
  const radius = (size / 2) * 0.82;
  const points = getHeptagonPoints(center.x, center.y, radius);
  const facets = Array.from({ length: NUM_SIDES }, (_, i) => i);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
      style={{ display: "block", overflow: "visible" }}
    >
      <defs>
        {facets.map((i) => {
          const angle = getFacetGradientAngle(i);
          const rad = (angle * Math.PI) / 180;
          const x1 = 50 - 50 * Math.cos(rad);
          const y1 = 50 - 50 * Math.sin(rad);
          const x2 = 50 + 50 * Math.cos(rad);
          const y2 = 50 + 50 * Math.sin(rad);
          return (
            <linearGradient
              key={i}
              id={`${uid}-fg-${i}`}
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

        {facets.map((i) => (
          <linearGradient key={i} id={`${uid}-sf-${i}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={GEM_BRIGHT} stopOpacity={0.6} />
            <stop offset="100%" stopColor={GEM_ICE} stopOpacity={0.3} />
          </linearGradient>
        ))}

        <filter id={`${uid}-glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur in="SourceGraphic" stdDeviation={size * 0.025} result="blur" />
          <feColorMatrix
            in="blur"
            type="matrix"
            values="0 0 0 0 0.23  0 0 0 0 0.51  0 0 0 0 0.96  0 0 0 0.8 0"
            result="colorBlur"
          />
          <feMerge>
            <feMergeNode in="colorBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <radialGradient id={`${uid}-hl`} cx="35%" cy="30%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.35} />
          <stop offset="60%" stopColor="#FFFFFF" stopOpacity={0.08} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>

        <clipPath id={`${uid}-clip`}>
          <polygon points={pointsToSvgString(points)} />
        </clipPath>
      </defs>

      {/* Outer glow */}
      <g filter={`url(#${uid}-glow)`}>
        <polygon
          points={pointsToSvgString(points)}
          fill={GEM_MID}
          fillOpacity={0.2}
          stroke="none"
        />
      </g>

      {/* Faceted gem body */}
      <g clipPath={`url(#${uid}-clip)`}>
        {facets.map((i) => {
          const p1 = points[i];
          const p2 = points[(i + 1) % NUM_SIDES];
          const subFacets = getSubFacets(center, p1, p2);
          return (
            <g key={i}>
              <path
                d={buildSlicePath(center, p1, p2)}
                fill={`url(#${uid}-fg-${i})`}
                fillOpacity={1}
                stroke="none"
              />
              {subFacets.map((sf, si) => (
                <polygon
                  key={si}
                  points={pointsToSvgString(sf.points)}
                  fill={`url(#${uid}-sf-${i})`}
                  fillOpacity={0.4}
                  stroke={GEM_ICE}
                  strokeOpacity={0.5}
                  strokeWidth={0.4}
                  style={{ pointerEvents: "none" }}
                />
              ))}
            </g>
          );
        })}

        {/* Light reflection overlay */}
        <polygon
          points={pointsToSvgString(points)}
          fill={`url(#${uid}-hl)`}
          fillOpacity={0.9}
          stroke="none"
          style={{ pointerEvents: "none" }}
        />
      </g>

      {/* Edge outlines */}
      {facets.map((i) => {
        const p1 = points[i];
        const p2 = points[(i + 1) % NUM_SIDES];
        return (
          <line
            key={`e-${i}`}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={GEM_ICE}
            strokeOpacity={0.9}
            strokeWidth={0.6}
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}
