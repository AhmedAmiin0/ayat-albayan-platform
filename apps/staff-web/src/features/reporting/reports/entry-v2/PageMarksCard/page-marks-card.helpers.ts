import { fillSlots, withoutPageLine, type PageLineRef } from '@ab/client-core';
import type { ReportPageLine } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { PageMarksCardProps, PageMarksCardView } from './PageMarksCard.types';

const countOf = (template: string, n: number): string[] =>
  n === 0 ? [] : [fillSlots(template, { n })];

/** The book and page, then its non-zero counts and notes, as the family's PDF prints it. */
function lineText(l: ReportPageLine): string {
  const w = t.bookReport;
  const page = fillSlots(w.page, { book: l.book, page: l.page });
  const notes =
    l.notes.length === 0 ? [] : [fillSlots(w.note, { text: l.notes.join(w.noteSeparator) })];
  const parts = [...countOf(w.mistake, l.mistake), ...countOf(w.tajweed, l.tajweed), ...notes];
  return parts.length === 0 ? page : fillSlots(w.line, { page, details: parts.join(w.separator) });
}

/** The kept book page lines; removing one changes only what this report sends (docs/74). */
export function pageMarksCardView({ s }: PageMarksCardProps): PageMarksCardView {
  const lines = (s.values.content.pageLines ?? []).map((l) => {
    const text = lineText(l);
    const removeLabel = fillSlots(t.bookReport.remove, { line: text });
    return { book_id: l.book_id, page: l.page, key: `${l.book_id}:${l.page}`, text, removeLabel };
  });
  const remove = (ref: PageLineRef) =>
    s.setContent((c) => ({ ...c, pageLines: withoutPageLine(c.pageLines ?? [], ref) }));
  return { lines, remove };
}
