import {
  Button,
  Cartouche,
  EmptyState,
  FormAlert,
  HeadActions,
  ListSkeleton,
  PageHead,
  t,
} from '@ab/web-kit';
import { AssignDialog } from './AssignDialog';
import { BookRow } from './BookRow';
import { RenameDialog } from './RenameDialog';
import { UploadDialog } from './UploadDialog';
import { useBookLibraryPage } from './use-book-library-page';

/** The lesson library (docs/74 «Library»): nothing is deleted; a book switched off is hidden. */
export function BookLibraryPage() {
  const v = useBookLibraryPage();
  return (
    <>
      <PageHead className="mb-2">
        <Cartouche>{t.bookLibrary.title}</Cartouche>
        <HeadActions
          primary={
            <Button type="button" onClick={v.openUpload}>
              {t.bookLibrary.upload}
            </Button>
          }
        />
      </PageHead>
      <p className="mb-4 max-w-prose text-body text-pretty text-ink-2">{t.bookLibrary.subtitle}</p>
      {v.failed && <FormAlert>{t.common.loadFailed}</FormAlert>}
      {v.loading && <ListSkeleton />}
      {v.empty && (
        <EmptyState
          title={t.bookLibrary.empty}
          action={
            <Button type="button" onClick={v.openUpload}>
              {t.bookLibrary.upload}
            </Button>
          }
        >
          {t.bookLibrary.emptyHint}
        </EmptyState>
      )}
      {v.books.length > 0 && (
        <ul aria-label={t.bookLibrary.listLabel} className="grid gap-3">
          {v.books.map((book) => (
            <BookRow key={book.id} book={book} onAssign={v.assign} onRename={v.rename} />
          ))}
        </ul>
      )}
      {v.uploading && <UploadDialog onClose={v.closeUpload} />}
      {v.assigning && <AssignDialog book={v.assigning} onClose={v.closeAssign} />}
      {v.renaming && <RenameDialog book={v.renaming} onClose={v.closeRename} />}
    </>
  );
}
