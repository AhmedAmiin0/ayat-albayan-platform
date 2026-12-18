import { z } from 'zod';

/** A spot on the page image, 0–1 from its left and top edges, so it lands alike on any screen. */
export const pageUnit = z.number().min(0).max(1);

/** The highlighter's colours (docs/78 Part 1). */
export const BAND_COLORS = ['yellow', 'green', 'pink'] as const;
export const bandColor = z.enum(BAND_COLORS);
export type BandColor = z.infer<typeof bandColor>;

/** A band is at least this tall in page units, so a flat drag still covers a line. */
export const BAND_MIN_H = 0.02;

export const bandWidth = pageUnit.gt(0);
export const bandHeight = pageUnit.min(BAND_MIN_H);

// Rounded page units may add up a hair past 1.
const EDGE = 1 + 1e-9;

/** A band stays on the page: it ends at the right and bottom edges at the latest. */
export const fitsPage = (b: { x: number; y: number; w: number; h: number }): boolean =>
  b.x + b.w <= EDGE && b.y + b.h <= EDGE;

export const BAND_OFF_PAGE = 'band_off_page';
