import { markKind } from '@ab/shared';
import { z } from 'zod';

// A ring's kind shows in its stroke style as well as its colour, as the mushaf marks do (docs/73
// canvas: mistake solid, tajweed dashed, note dotted), so no kind rests on colour alone.
export const RING_LOOK = z.record(markKind, z.string()).readonly().decode({
  mistake: 'stroke-danger',
  tajweed: 'stroke-act',
  note: 'stroke-read',
});

export const RING_DASH = z.record(markKind, z.string().nullable()).readonly().decode({
  mistake: null,
  tajweed: '6 4',
  note: '1.5 4',
});
