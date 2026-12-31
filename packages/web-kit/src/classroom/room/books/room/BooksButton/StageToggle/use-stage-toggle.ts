import { useHideOrShow, type StageOffer } from '@ab/client-core/books';
import type { RoomIconName } from '@ab/web-kit/classroom/room/components/room-icons';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { StageToggleProps } from './StageToggle.types';

const T = t.bookRoom.toggle;
const LABELS = {
  hide: { book: T.hideBook, quran: T.hideQuran },
  show: { book: T.showBook, quran: T.showQuran },
};
/** Below `sm` the icon stands alone, so it is never the books button's own (docs/82 §4). */
const ICONS: Readonly<Record<StageOffer['does'], RoomIconName>> = { hide: 'stop', show: 'eye' };

export function useStageToggle({ books, access, mushaf }: StageToggleProps) {
  const quranOn = mushaf.canShare;
  const toggle = useHideOrShow({
    books: books.store,
    mushaf: mushaf.mushaf,
    access,
    quranOn,
    onRefused: books.refused.show,
  });
  return (
    toggle && {
      label: LABELS[toggle.does][toggle.what],
      icon: ICONS[toggle.does],
      press: toggle.press,
    }
  );
}
