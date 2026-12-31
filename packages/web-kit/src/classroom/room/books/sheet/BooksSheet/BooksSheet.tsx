import { QueryState } from '@ab/web-kit/components/ui/display/query-state';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { SearchInput } from '@ab/web-kit/components/ui/form/SearchInput';
import { Drawer } from '@ab/web-kit/components/ui/overlay/Drawer';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { BookList } from './BookList';
import type { BooksSheetProps } from './BooksSheet.types';
import { BookUploadLine } from './BookUploadLine';
import { OwnUploads } from './OwnUploads';
import { QuranRow } from './QuranRow';
import { SheetRetry } from './SheetRetry';
import { useBooksSheet } from './use-books-sheet';

/** Each row names what goes on the stage; the one shown now is pressed and says so. */
export function BooksSheet(props: BooksSheetProps) {
  const s = useBooksSheet(props);
  return (
    <Drawer title={t.bookRoom.sheet.title} onClose={props.books.sheet.hide}>
      {s.quran && <QuranRow on={s.quranOn} onPick={s.showQuran} />}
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
        error={
          s.refused ? (
            <p className="text-sm text-ink-3">{t.bookRoom.sheet.teacherOnly}</p>
          ) : (
            <SheetRetry onRetry={s.retry} />
          )
        }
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
      <OwnUploads books={s.own} />
      {s.uploads && (
        <BookUploadLine
          books={props.books}
          access={props.access}
          list={s.read.data}
          toLibrary={s.toLibrary}
        />
      )}
    </Drawer>
  );
}
