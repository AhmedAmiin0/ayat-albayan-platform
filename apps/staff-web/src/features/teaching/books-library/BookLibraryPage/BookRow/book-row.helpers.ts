import { counted } from '@ab/core';
import { bookStatusSchema, type LessonBook } from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

const w = t.bookLibrary;

/** docs/07 §6: processing waits on the render job, failed needs the admin to act. */
export const STATUS_STYLE = z
  .record(
    bookStatusSchema,
    z.object({ tone: z.enum(['ok', 'act', 'bad']), glyph: z.enum(['fill', 'half', 'struck']) }),
  )
  .readonly()
  .decode({
    processing: { tone: 'act', glyph: 'half' },
    ready: { tone: 'ok', glyph: 'fill' },
    failed: { tone: 'bad', glyph: 'struck' },
  });

export const pagesText = (book: LessonBook): string =>
  book.page_count === null ? w.noPages : counted(w.pages, book.page_count);
