import { cn } from '@ab/web-kit/lib/utils';
import { RING_DASH, RING_LOOK } from '@ab/web-kit/classroom/room/books/book-look';
import {
  POINTER_RADIUS,
  RING_RADIUS,
  RING_STROKE,
} from '@ab/web-kit/classroom/room/books/stage/BookPage/book-page.helpers';
import { PageBands } from './PageBands';
import type { PageMarksProps } from './PageMarks.types';
import { usePageMarks } from './use-page-marks';

/** The bands under the rings, the live pointers, and the keyboard cursor while focused. */
export function PageMarks(props: PageMarksProps) {
  const m = usePageMarks(props);
  return (
    <>
      <PageBands room={props.room} box={m.box} />
      {m.rings.map((r) => (
        <circle
          key={r.id}
          data-testid="book-ring"
          data-kind={r.k}
          cx={r.x * m.box.w}
          cy={r.y * m.box.h}
          r={RING_RADIUS * m.box.w}
          strokeWidth={RING_STROKE * m.box.w}
          strokeDasharray={RING_DASH[r.k] ?? undefined}
          className={cn('fill-none', RING_LOOK[r.k])}
        />
      ))}
      {m.pointers.map((q) => (
        <circle
          key={q.who}
          data-testid="book-pointer"
          data-lead={q.lead}
          cx={q.x * m.box.w}
          cy={q.y * m.box.h}
          r={POINTER_RADIUS * m.box.w}
          className={q.lead ? 'fill-lapis opacity-70' : 'fill-act opacity-70'}
        />
      ))}
      {m.cursor && (
        <circle
          data-testid="book-cursor"
          cx={m.cursor.x * m.box.w}
          cy={m.cursor.y * m.box.h}
          r={RING_RADIUS * m.box.w}
          strokeWidth={RING_STROKE * m.box.w}
          className="hidden fill-lapis-wash stroke-lapis in-focus-visible:inline"
        />
      )}
    </>
  );
}
