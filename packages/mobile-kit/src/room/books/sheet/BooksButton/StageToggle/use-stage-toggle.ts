import { useHideOrShow } from '@ab/client-core/books';
import { t } from '../../../../../lib/i18n/i18n';
import { EyeIcon, StopIcon } from '../../../../live/room-icons';
import type { StageToggleProps } from './StageToggle.types';

const ICONS = { hide: StopIcon, show: EyeIcon };

/** Read when it shows: `t` gets the admins' overrides after this module loads. */
const wordsNow = () => {
  const T = t.bookRoom.toggle;
  return {
    hide: {
      book: { label: T.hide, spoken: T.hideBook },
      quran: { label: T.hide, spoken: T.hideQuran },
    },
    show: {
      book: { label: T.showBookShort, spoken: T.showBook },
      quran: { label: T.showQuranShort, spoken: T.showQuran },
    },
  };
};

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
      ...wordsNow()[toggle.does][toggle.what],
      Icon: ICONS[toggle.does],
      press: toggle.press,
    }
  );
}
