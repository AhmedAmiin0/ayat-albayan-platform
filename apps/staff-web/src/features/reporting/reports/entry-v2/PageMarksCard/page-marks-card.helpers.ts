import { fillSlots, pageLineText, withoutPageLine, type PageLineRef } from '@ab/client-core';
import type { ReportPageLine } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { PageMarksCardProps, PageMarksCardView } from './PageMarksCard.types';

/** The book and page, then its non-zero counts and notes, as the family's PDF prints it. */
const lineText = (l: ReportPageLine): string => pageLineText(l, t.bookReport);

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
