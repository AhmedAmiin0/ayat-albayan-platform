import { currentServerNow } from '@ab/client-core';
import { shape, space, t, type, useTheme } from '@ab/mobile-kit';
import type { TextStyle } from 'react-native';
import type { DeadlineChipProps } from './DeadlineChip.types';
import { deadlineHours } from './deadline-chip.helpers';

/**
 * Read by the server's clock each time the row draws (a poll or a live change redraws it): the
 * list keeps one clock, no timer per row.
 */
export function useDeadlineChip({ thread }: DeadlineChipProps) {
  const { color } = useTheme();
  const hours = deadlineHours(thread, currentServerNow().toISOString());
  return {
    hours,
    text: t.crm.inbox.window.chip.replace('{hours}', String(hours ?? 0)),
    style: {
      paddingHorizontal: space[2],
      borderRadius: shape.radius.pill,
      overflow: 'hidden',
      backgroundColor: color.actSoft,
      color: color.act,
      fontFamily: type.ui[600],
      fontSize: type.size['2xs'],
      lineHeight: type.lineHeight(type.size['2xs']),
    } satisfies TextStyle,
  };
}
