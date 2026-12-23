import { useMutation, useQueryClient } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { bookWrites } from '@/features/teaching/classroom/books-library/api';
import { pagesText, STATUS_STYLE } from './book-row.helpers';
import type { BookRowProps } from './BookRow.types';

const w = t.bookLibrary;

/** The row's switch and retry; assign and rename open the page's dialogs. */
export function useBookRow({ book, onAssign, onRename, onRead }: BookRowProps) {
  const writes = bookWrites(useQueryClient());
  const patch = useMutation(writes.patch);
  const retry = useMutation(writes.retry);
  return {
    title: {
      statusText: w.status[book.status],
      style: STATUS_STYLE[book.status],
      typed: book.kind === 'text',
    },
    audienceText: w.audience[book.audience],
    pagesText: pagesText(book),
    switchLabel: w.switch.label.replace('{title}', book.title),
    actionsLabel: t.common.rowActions.replace('{name}', book.title),
    failed: book.status === 'failed',
    // book_is_own: a teacher's own upload is never shared, so it has no one to assign.
    shareable: book.audience !== 'owner',
    reason: book.failure_reason,
    busy: patch.isPending || retry.isPending,
    saveFailed: patch.isError || retry.isError,
    toggle: (enabled: boolean) => patch.mutate({ id: book.id, body: { enabled } }),
    retry: () => retry.mutate(book.id),
    assign: () => onAssign(book),
    rename: () => onRename(book),
    typed: book.kind === 'text',
    readLabel: w.typed.read.replace('{title}', book.title),
    read: () => onRead(book),
  };
}
