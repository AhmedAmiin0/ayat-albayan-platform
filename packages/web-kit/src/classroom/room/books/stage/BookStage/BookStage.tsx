import { BookChip } from '@ab/web-kit/classroom/room/books/stage/BookChip';
import { BookMarksPanel } from '@ab/web-kit/classroom/room/books/stage/BookMarksPanel';
import { BookPageArea } from '@ab/web-kit/classroom/room/books/stage/BookPageArea';
import { BookPageStatus } from '@ab/web-kit/classroom/room/books/stage/BookPageStatus';
import { BookTools } from '@ab/web-kit/classroom/room/books/stage/BookTools';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookStageProps } from './BookStage.types';
import { useBookStage } from './use-book-stage';

/**
 * The shared book page in place of the room's stage: the title chip and the page in its frame,
 * then the viewer's own column (the teacher's tools and marks, a student's tools while allowed,
 * the guardian's note).
 */
export function BookStage(props: BookStageProps) {
  const s = useBookStage(props);
  return (
    <section
      data-testid="book-stage"
      data-page={s.page}
      aria-label={t.bookRoom.stage}
      className="flex min-h-full w-full flex-col gap-3 lg:flex-row"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <BookChip room={props.room} />
        {s.student && (
          <p role="status" className="text-xs text-ink-2">
            {t.bookRoom.follow}
          </p>
        )}
        <div className="flex flex-1 flex-col gap-3 rounded-lg border border-gold-soft bg-page p-3 shadow-page">
          {s.at ? (
            <BookPageArea room={props.room} at={s.at} pen={s.pen} />
          ) : (
            <BookPageStatus failed onRetry={null} />
          )}
        </div>
      </div>
      <aside className="flex shrink-0 flex-col gap-3 empty:hidden lg:w-72">
        <BookTools room={props.room} pen={s.pen} />
        <BookMarksPanel room={props.room} />
        {s.watches && <p className="text-xs text-ink-2">{t.bookRoom.watch}</p>}
      </aside>
    </section>
  );
}
