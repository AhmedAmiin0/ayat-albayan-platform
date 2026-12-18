import { bandColor, markKind } from '@ab/shared';
import { z } from 'zod';

// A ring's kind shows in its stroke style as well as its colour (docs/73: mistake solid, tajweed
// dashed, note dotted), so no kind rests on colour alone; a band's colour is also named.
const ringTone = z.enum(['bad', 'act', 'read']);
export const RING_TONE = z.record(markKind, ringTone).readonly().decode({
  mistake: 'bad',
  tajweed: 'act',
  note: 'read',
});

/** The dash of each ring kind as shares of the page width; null draws a solid ring. */
export const RING_DASH = z
  .record(markKind, z.tuple([z.number(), z.number()]).nullable())
  .readonly()
  .decode({
    mistake: null,
    tajweed: [0.008, 0.005],
    note: [0.002, 0.005],
  });

const bandTone = z.enum(['markYellow', 'markGreen', 'markPink']);
export const BAND_TONE = z.record(bandColor, bandTone).readonly().decode({
  yellow: 'markYellow',
  green: 'markGreen',
  pink: 'markPink',
});

/** A ring's radius and stroke, a pointer's radius, as shares of the page width (the web's). */
export const RING_RADIUS = 0.025;
export const RING_STROKE = 0.005;
export const POINTER_RADIUS = 0.012;
/** Translucent enough that black print under any band keeps 4.5:1 (no blend mode on phones). */
export const BAND_OPACITY = 0.35;
