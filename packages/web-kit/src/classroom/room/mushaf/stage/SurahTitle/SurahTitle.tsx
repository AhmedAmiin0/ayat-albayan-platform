import { surahName } from '@ab/shared';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import type { SurahTitleProps } from './SurahTitle.types';

/** The framed surah heading of the printed page (gold is ornament here, never an action). */
export function SurahTitle({ surah }: SurahTitleProps) {
  const title = t.mushaf.surahTitle.replace('{name}', surahName(surah, locale));
  return (
    <h3 className="rounded-md border-2 border-gold py-1 text-center font-mushaf text-h3 text-gold-on-cover sm:text-h2">
      {title}
    </h3>
  );
}
