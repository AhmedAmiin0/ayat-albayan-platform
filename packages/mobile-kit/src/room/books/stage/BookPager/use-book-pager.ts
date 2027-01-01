import { useBookStatus } from '@ab/client-core/books';
import { t } from '../../../../lib/i18n/i18n';
import { space } from '../../../../theme';
import { mushafNumber } from '../../../mushaf/look';
import type { BookPagerProps } from './BookPager.types';

/** The leader turns the page for everyone; everyone sees where the book is. */
export function useBookPager({ room, count }: BookPagerProps) {
  const { page, leads } = useBookStatus(room.store);
  const last = count ?? page;
  // Whoever leads a meeting may be an admin or an assistant.
  const meeting = room.access?.target.kind === 'meeting';
  return {
    row: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: space[2],
      paddingHorizontal: space[3],
    },
    leads,
    turn: leads ? ('flex' as const) : ('none' as const),
    follow: meeting ? t.bookRoom.followMeeting : t.bookRoom.follow,
    where: t.bookRoom.where
      .replace('{page}', mushafNumber(page))
      .replace('{count}', mushafNumber(last)),
    canPrev: page > 1,
    canNext: page < last,
    prev: () => room.store.prev(),
    next: () => room.store.next(),
  };
}
