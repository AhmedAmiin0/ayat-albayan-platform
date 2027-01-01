interface ShrinkingPart {
  /** The height it takes with room enough. */
  full: number;
  minHeight: number;
  flexShrink: number;
}

const sum = (parts: readonly ShrinkingPart[], of: (part: ShrinkingPart) => number) =>
  parts.reduce((total, part) => total + of(part), 0);
const weightOf = (part: ShrinkingPart) => part.flexShrink * part.full;

/**
 * How React Native shares out a column's missing height (Yoga's resolveFlexibleLength): two passes
 * only, unlike CSS. The first sets the parts that reach their least height aside; where that alone
 * leaves nothing missing, the second shrinks nothing at all. Jest itself lays nothing out.
 */
export function shrunk(parts: readonly ShrinkingPart[], room: number): number[] {
  const missing = sum(parts, (part) => part.full) - room;
  let weight = sum(parts, weightOf);
  let left = missing;
  for (const part of parts) {
    if (part.full - (missing * weightOf(part)) / weight >= part.minHeight) continue;
    left -= part.full - part.minHeight;
    weight -= weightOf(part);
  }
  const height = (part: ShrinkingPart) =>
    Math.max(part.minHeight, part.full - (left * weightOf(part)) / (weight || 1));
  return parts.map((part) => (left > 0 ? height(part) : part.full));
}
