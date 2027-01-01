import { markKind } from '@ab/shared';
import { z } from 'zod';

// A marked letter keeps the word's shape: only its colour changes, with an underline whose style
// names the kind (mistake solid, tajweed dashed, note dotted), so no kind rests on colour alone.
export const LETTER_LOOK = z.record(markKind, z.string()).readonly().decode({
  mistake: 'text-danger underline decoration-solid decoration-2',
  tajweed: 'text-act underline decoration-dashed decoration-2',
  note: 'text-read underline decoration-dotted decoration-2',
});

/** A verse half: the mushaf face, airy lines, always right to left (docs/74 Phase 2). */
export const HALF_TEXT = 'font-mushaf text-h3 leading-loose text-ink sm:text-h2';
