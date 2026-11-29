import type { ViewStyle } from 'react-native';
import { shape, space } from '../../../theme';
import type { HoldPlaceInput, HoldSide } from './HoldMenu.types';

/** Clear of the status bar at the top and of the home indicator at the bottom. */
const EDGE = 48;
/** The reaction row (a 44 px target in 6 px padding) and the gap under it. */
const LEAD = shape.control.touch + 12 + space[2];

/**
 * The column's top, so the preview lands on the held element; pushed down or up to stay on
 * screen. Null centres it (no touch point).
 */
export function holdTop({ at, height, windowHeight, lead }: HoldPlaceInput): number | null {
  if (at === null) return null;
  const wanted = at - (lead ? LEAD : 0);
  const lowest = Math.max(EDGE, windowHeight - height - EDGE);
  return Math.min(Math.max(EDGE, wanted), lowest);
}

const ALIGN: Record<HoldSide, ViewStyle['alignItems']> = { start: 'flex-start', end: 'flex-end' };

export function holdColumn(top: number | null, side: HoldSide): ViewStyle {
  const base: ViewStyle = { gap: space[2], paddingHorizontal: space[3], alignItems: ALIGN[side] };
  const place: ViewStyle =
    top === null ? { flex: 1, justifyContent: 'center' } : { position: 'absolute', top };
  return { ...base, ...place, start: 0, end: 0 };
}
