import { closingSpec } from '@ab/web-kit/classroom/closing/closing-kinds';
import type { RoomClosingProps } from './RoomClosing.types';

/**
 * The screen's icon, a rejoin only where rejoining can work, whether one is under way, and the
 * reopen window of a room ended for everyone (kind final).
 */
export function closingView({ kind, variant, onRejoin, rejoin, ended }: RoomClosingProps) {
  const spec = closingSpec(kind, variant);
  return {
    icon: spec.icon,
    again: spec.rejoin ? onRejoin : undefined,
    busy: rejoin?.busy ?? false,
    ended: kind === 'final' ? (ended ?? null) : null,
  };
}
