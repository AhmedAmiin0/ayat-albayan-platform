import {
  fillSlots,
  pageLineText,
  verseMarkKey,
  withoutPageLine,
  withoutVerseMark,
} from '@ab/client-core';
import { verseMarkText, type ReportPageLine, type ReportVerseMark } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { PageLineView, PageMarksCardProps, PageMarksCardView } from './PageMarksCard.types';

/** The book and page, then its non-zero counts and notes, as the family's PDF prints it. */
const lineText = (l: ReportPageLine): string => pageLineText(l, t.bookReport);

/** A typed book's word: book, verse, half and word, then its kind (docs/74 Phase 2). */
const verseText = (m: ReportVerseMark): string => verseMarkText(m, t.bookReport, String);

const removeLabelOf = (text: string): string => fillSlots(t.bookReport.remove, { line: text });

/**
 * The kept book page lines, then the typed book word lines; removing one changes only what this
 * report sends (docs/74).
 */
export function pageMarksCardView({ s }: PageMarksCardProps): PageMarksCardView {
  const { pageLines = [], verseMarks = [] } = s.values.content;
  const pages = pageLines.map((l): PageLineView => {
    const text = lineText(l);
    const ref = { book_id: l.book_id, page: l.page };
    const remove = () =>
      s.setContent((c) => ({ ...c, pageLines: withoutPageLine(c.pageLines ?? [], ref) }));
    return { key: `${l.book_id}:${l.page}`, text, removeLabel: removeLabelOf(text), remove };
  });
  const verses = verseMarks.map((m): PageLineView => {
    const text = verseText(m);
    const key = verseMarkKey(m);
    const remove = () =>
      s.setContent((c) => ({ ...c, verseMarks: withoutVerseMark(c.verseMarks ?? [], key) }));
    return { key: `verse:${key}`, text, removeLabel: removeLabelOf(text), remove };
  });
  return { lines: [...pages, ...verses] };
}
