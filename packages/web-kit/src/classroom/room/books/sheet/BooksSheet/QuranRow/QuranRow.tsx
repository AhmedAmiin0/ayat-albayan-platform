import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { SHEET_ROW, SHOWN_TAG } from '@ab/web-kit/classroom/room/books/sheet/sheet-look';
import type { QuranRowProps } from './QuranRow.types';

/** The Quran at the head of the sheet: the shared mushaf page instead of a book. */
export function QuranRow({ on, onPick }: QuranRowProps) {
  return (
    <Button
      type="button"
      variant="secondary"
      aria-pressed={on}
      data-testid="books-sheet-quran"
      className={SHEET_ROW}
      onClick={onPick}
    >
      <span className="font-semibold">{t.bookRoom.sheet.quran}</span>
      <span className="flex items-center gap-2 text-2xs text-ink-3">
        {on && <span className={SHOWN_TAG}>{t.bookRoom.sheet.shown}</span>}
        {t.bookRoom.sheet.quranNote}
      </span>
    </Button>
  );
}
