import { closingSpec } from '@ab/web-kit/classroom/closing/closing-kinds';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { RoomClosingProps } from './RoomClosing.types';

const againWords = (reload?: boolean): string =>
  reload ? t.classroom.reload : t.classroom.rejoin;

/**
 * The screen's icon, a rejoin only where rejoining can work and what its button says, whether one
 * is under way, and the reopen window of a room ended for everyone (kind final).
 */
export function closingView(props: RoomClosingProps) {
  const { kind, variant, onRejoin, rejoin, ended } = props;
  const spec = closingSpec(kind, variant);
  return {
    icon: spec.icon,
    again: spec.rejoin ? onRejoin : undefined,
    words: againWords(props.reload),
    busy: rejoin?.busy ?? false,
    ended: kind === 'final' ? (ended ?? null) : null,
  };
}
