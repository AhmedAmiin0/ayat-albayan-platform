import { bookTool } from '@ab/client-core/books';
import { bandColor, markKind } from '@ab/shared';
import { z } from 'zod';
import { MARK_LOOK } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-look';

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

// A band is a translucent fill over the always-light page image, so the print stays readable.
export const BAND_FILL = z.record(bandColor, z.string()).readonly().decode({
  yellow: 'fill-mark-yellow',
  green: 'fill-mark-green',
  pink: 'fill-mark-pink',
});

export const BAND_SWATCH = z.record(bandColor, z.string()).readonly().decode({
  yellow: 'bg-mark-yellow',
  green: 'bg-mark-green',
  pink: 'bg-mark-pink',
});

/** The swatch beside each tool: a ring kind's own stroke look, a band's fill. */
export const BOOK_TOOL_SWATCH = z.record(bookTool, z.string()).readonly().decode({
  highlight: 'border-transparent bg-mark-yellow',
  mistake: MARK_LOOK.mistake,
  tajweed: MARK_LOOK.tajweed,
  note: MARK_LOOK.note,
  erase: 'border-rule-strong bg-page',
  point: 'border-lapis bg-lapis-wash',
});
