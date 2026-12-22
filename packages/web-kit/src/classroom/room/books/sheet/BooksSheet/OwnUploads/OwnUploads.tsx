import { cn } from '@ab/web-kit/lib/utils';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ownUploadLine } from './own-uploads.words';
import type { OwnUploadsProps } from './OwnUploads.types';

/**
 * The teacher's own uploads not ready yet: each says it is being prepared or why it failed. A
 * live region, so a change read again in the background is announced too.
 */
export function OwnUploads({ books }: OwnUploadsProps) {
  if (books.length === 0) return null;
  return (
    <section aria-label={t.bookRoom.upload.own} role="status" data-testid="books-own">
      <ul className="grid gap-2">
        {books.map((book) => (
          <li key={book.id} className="grid gap-0.5 rounded-md border border-rule p-3 text-sm">
            <span className="truncate font-semibold">{book.title}</span>
            <span
              className={cn('text-xs', book.status === 'failed' ? 'text-danger' : 'text-ink-2')}
            >
              {ownUploadLine(book)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
