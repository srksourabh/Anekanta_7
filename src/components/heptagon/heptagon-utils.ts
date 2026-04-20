// Geometry utilities for the jewel heptagon component.
// A regular heptagon has 7 sides and 7 vertices. All calculations use
// standard SVG coordinate space where (0,0) is top-left.

export interface Point {
  x: number;
  y: number;
}

/** A triangular sub-facet within a main slice, for the cut-gem look. */
export interface SubFacet {
  points: [Point, Point, Point];
}

/**
 * Returns the 7 vertex points of a regular heptagon.
 * The first point is at 12 o'clock (top center), rotating clockwise.
 *
 * @param centerX - SVG x-coordinate of the center
 * @param centerY - SVG y-coordinate of the center
 * @param radius  - Distance from center to each vertex
 */
export function getHeptagonPoints(
  centerX: number,
  centerY: number,
  radius: number
): Point[] {
  const numSides = 7;
  // Start at -90 degrees (12 o'clock) and step clockwise
  const startAngle = -Math.PI / 2;
  const angleStep = (2 * Math.PI) / numSides;

  return Array.from({ length: numSides }, (_, i) => {
    const angle = startAngle + i * angleStep;
    return {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle),
    };
  });
}

/**
 * Returns the midpoint between two vertices. Used to position
 * feature dots and calculate label placement.
 */
export function getEdgeMidpoint(point1: Point, point2: Point): Point {
  return {
    x: (point1.x + point2.x) / 2,
    y: (point1.y + point2.y) / 2,
  };
}

/**
 * Returns the position for a lens label outside the heptagon edge.
 * Labels are pushed outward from the center along the direction from
 * center → edge midpoint.
 *
 * @param centerX  - SVG x-coordinate of the center
 * @param centerY  - SVG y-coordinate of the center
 * @param radius   - Heptagon vertex radius
 * @param index    - Lens index (0–6), matches vertex order
 * @param padding  - Extra distance beyond the edge midpoint (default 20px)
 */
export function getLensLabelPosition(
  centerX: number,
  centerY: number,
  radius: number,
  index: number,
  padding: number = 20
): Point {
  const points = getHeptagonPoints(centerX, centerY, radius);
  const numSides = 7;

  // Edge connects vertex[index] to vertex[(index + 1) % 7]
  const p1 = points[index];
  const p2 = points[(index + 1) % numSides];
  const midpoint = getEdgeMidpoint(p1, p2);

  // Unit vector from center → midpoint
  const dx = midpoint.x - centerX;
  const dy = midpoint.y - centerY;
  const length = Math.sqrt(dx * dx + dy * dy);
  const ux = dx / length;
  const uy = dy / length;

  // Push the label beyond the edge midpoint by `padding` pixels
  return {
    x: midpoint.x + ux * padding,
    y: midpoint.y + uy * padding,
  };
}

/**
 * Splits a main triangular slice (center → p1 → p2) into 3 sub-facets
 * to create the cut-gem look. Returns an array of 3 triangles.
 */
export function getSubFacets(
  center: Point,
  p1: Point,
  p2: Point
): SubFacet[] {
  const mid12 = getEdgeMidpoint(p1, p2);
  const midC1 = getEdgeMidpoint(center, p1);
  const midC2 = getEdgeMidpoint(center, p2);

  return [
    // Top sub-facet (near the outer edge)
    { points: [mid12, p1, midC1] },
    // Right sub-facet
    { points: [mid12, p2, midC2] },
    // Inner sub-facet (near center)
    { points: [mid12, midC1, midC2] },
  ];
}

/**
 * Returns the SVG gradient angle (in degrees) for a facet at the given index.
 * Light comes from the top-right, so each facet gets a unique angle
 * based on its position around the heptagon.
 */
export function getFacetGradientAngle(index: number): number {
  // Base light direction: 135 degrees (top-right to bottom-left)
  // Each facet rotates by its position around the shape
  const baseAngle = 135;
  const step = 360 / 7;
  return (baseAngle + index * step) % 360;
}

/**
 * Builds an SVG polygon points string from an array of Point objects.
 */
export function pointsToSvgString(pts: Point[]): string {
  return pts.map((p) => `${p.x},${p.y}`).join(" ");
}
