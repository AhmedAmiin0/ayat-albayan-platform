import type { Palette } from '../../../theme';
import type { BarLook, ShownPhase } from './BarCard.types';

/** The card's wash and its dots per phase, from the approved bar design. */
export function barLook(phase: ShownPhase, color: Palette): BarLook {
  if (phase === 'connected') return { bg: color.okSoft, ink: color.coverInk, dots: color.ok };
  if (phase === 'check') return { bg: color.actSoft, ink: color.ink2, dots: color.act };
  return { bg: color.neutralSoft, ink: color.ink2, dots: color.gold };
}
