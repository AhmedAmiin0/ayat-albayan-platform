import type { ViewStyle } from 'react-native';
import { shape, type, type Palette } from '../../../theme';
import type { ShownPhase } from './BarCard.types';

export const TITLE = type.size.sm;

export const HINT = type.size.xs;

/** The dots and the badge sit in a box one title line high, so they centre on the first line. */
export const LINE = type.lineHeight(TITLE);

/** The card's wash and its dots per phase (approved design, 2026-10-26). */
export function barLook(phase: ShownPhase, color: Palette) {
  if (phase === 'connected') return { bg: color.okSoft, ink: color.coverInk, dots: color.ok };
  if (phase === 'check') return { bg: color.actSoft, ink: color.ink2, dots: color.act };
  return { bg: color.neutralSoft, ink: color.ink2, dots: color.gold };
}

export function cardStyle(phase: ShownPhase, gutter: number, bg: string): ViewStyle {
  return {
    marginTop: 12,
    marginHorizontal: gutter,
    borderRadius: shape.radius.lg,
    paddingVertical: 9,
    paddingHorizontal: 14,
    flexDirection: 'row',
    gap: 10,
    alignItems: phase === 'check' ? 'flex-start' : 'center',
    backgroundColor: bg,
  };
}
