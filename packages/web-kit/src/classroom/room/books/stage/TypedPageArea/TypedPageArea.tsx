import { t } from '@ab/web-kit/lib/i18n/i18n';
import { BookPager } from '@ab/web-kit/classroom/room/books/stage/BookPager';
import { BookPageStatus } from '@ab/web-kit/classroom/room/books/stage/BookPageStatus';
import { TypedItems } from '@ab/web-kit/classroom/room/books/typed/TypedItems';
import { TypedSource } from '@ab/web-kit/classroom/room/books/typed/TypedSource';
import { LetterDialog } from './LetterDialog';
import type { TypedPageAreaProps } from './TypedPageArea.types';
import { useTypedPageArea } from './use-typed-page-area';

/** A typed book's page (docs/74 Phase 2): its verses, each word a target, and its pager. */
export function TypedPageArea(props: TypedPageAreaProps) {
  const a = useTypedPageArea(props);
  return (
    <>
      <BookPager {...a.pager} />
      {a.book && a.view ? (
        <section
          data-testid="typed-page"
          aria-label={t.bookRoom.typed.stage}
          className="grid gap-4"
        >
          <div {...a.slide}>
            <TypedItems items={a.view.items} marking={a.marking} />
          </div>
          {a.view.last && <TypedSource book={a.book} />}
          <LetterDialog pen={props.pen} book={a.book} />
        </section>
      ) : (
        <BookPageStatus failed={a.failed} onRetry={a.retry} words={a.words} />
      )}
    </>
  );
}
