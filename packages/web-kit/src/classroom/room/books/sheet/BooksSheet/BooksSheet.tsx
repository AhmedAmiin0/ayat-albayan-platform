import { QueryState } from '@ab/web-kit/components/ui/display/query-state';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { SearchInput } from '@ab/web-kit/components/ui/form/SearchInput';
import { Drawer } from '@ab/web-kit/components/ui/overlay/Drawer';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { SHEET_ROW } from '@ab/web-kit/classroom/room/books/sheet/sheet-look';
import { BookList } from './BookList';
import type { BooksSheetProps } from './BooksSheet.types';
import { BookUploadLine } from './BookUploadLine';
import { useBooksSheet } from './use-books-sheet';

/** Each row names what goes on the stage; the one shown now is pressed, not only coloured. */
export function BooksSheet(props: BooksSheetProps) {
  const s = useBooksSheet(props);
  return (
    <Drawer title={t.bookRoom.sheet.title} onClose={props.books.sheet.hide}>
      {s.quran && (
        <Button
          type="button"
          variant="secondary"
          aria-pressed={s.quranOn}
          data-testid="books-sheet-quran"
          className={SHEET_ROW}
          onClick={s.showQuran}
        >
          <span className="font-semibold">{t.bookRoom.sheet.quran}</span>
          <span className="text-2xs text-ink-3">{t.bookRoom.sheet.quranNote}</span>
        </Button>
      )}
      {s.list.search && (
        <SearchInput
          aria-label={t.bookRoom.sheet.search}
          placeholder={t.bookRoom.sheet.search}
          value={s.query}
          onChange={(e) => s.setQuery(e.target.value)}
        />
      )}
      <QueryState
        query={s.read}
        errorText={t.bookRoom.sheet.failed}
        isEmpty={s.isEmpty}
        empty={<p className="text-sm text-ink-3">{t.bookRoom.sheet.empty}</p>}
      >
        {() => <BookList books={s.list.books} shownId={s.shownId} onPick={s.showBook} />}
      </QueryState>
      {s.anyShown && (
        <Button type="button" variant="secondary" className="min-h-11" onClick={s.stop}>
          {t.bookRoom.sheet.stop}
        </Button>
      )}
      {props.books.canUpload && <BookUploadLine books={props.books} access={props.access} />}
    </Drawer>
  );
}
