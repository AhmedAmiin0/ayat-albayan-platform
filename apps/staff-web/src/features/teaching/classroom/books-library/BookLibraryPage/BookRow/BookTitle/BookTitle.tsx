import { StatusChip, t } from '@ab/web-kit';
import type { BookTitleProps } from './BookTitle.types';

/** The book's title with its state, and «typed text» for a typed book. */
export function BookTitle({ title, statusText, style, typed }: BookTitleProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="text-body font-semibold text-pretty text-ink">{title}</h2>
      <StatusChip size="sm" label={statusText} {...style} />
      {typed && <StatusChip size="sm" label={t.bookLibrary.typed.badge} tone="act" glyph="hollow" />}
    </div>
  );
}
