import { bandColor, markKind, type BandColor, type MarkKind } from '@ab/shared';
import { z } from 'zod';
import { palette } from '../../../../theme';

// The page image stays light in a dark scheme, so its marks keep the light palette's contrast.
const onPage = palette.light;

/** A ring's radius and stroke as parts of the page's width, as the web stage draws them. */
const RING_RADIUS = 0.025;
const RING_STROKE = 0.005;
/** A band is translucent, so the print under it stays readable. */
export const BAND_OPACITY = 0.35;

const RING_TONE = z
  .record(markKind, z.enum(['bad', 'act', 'read']))
  .readonly()
  .decode({
    mistake: 'bad',
    tajweed: 'act',
    note: 'read',
  });

// A ring's kind shows in its stroke style as well as its colour (docs/73 canvas: mistake solid,
// tajweed dashed, note dotted), so no kind rests on colour alone. Lengths are in stroke widths.
const RING_DASH = z
  .record(markKind, z.array(z.number()).nullable())
  .readonly()
  .decode({ mistake: null, tajweed: [3, 2], note: [0.5, 1.5] });

const BAND_TONE = z
  .record(bandColor, z.enum(['markYellow', 'markGreen', 'markPink']))
  .readonly()
  .decode({ yellow: 'markYellow', green: 'markGreen', pink: 'markPink' });

/** A ring's stroke on a page `width` units wide (the SVG layer's viewBox is the page's size). */
export function ringLook(kind: MarkKind, width: number) {
  const strokeWidth = RING_STROKE * width;
  return {
    r: RING_RADIUS * width,
    stroke: onPage[RING_TONE[kind]],
    strokeWidth,
    strokeDasharray: RING_DASH[kind]?.map((n) => n * strokeWidth),
  };
}

export const bandFill = (color: BandColor): string => onPage[BAND_TONE[color]];
