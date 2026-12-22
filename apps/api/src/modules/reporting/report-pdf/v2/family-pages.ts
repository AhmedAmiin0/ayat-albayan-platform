import { verseMarkText, type ReportPageLine, type ReportVerseMark } from '@ab/shared';
import { AR, esc, fill } from '@/modules/reporting/report-pdf/render/pdf-text';
import type { FamilyModel } from './family-model';

const b = AR.bookReport;
const DIGITS = new Intl.NumberFormat('ar-EG', { useGrouping: false });

const counted = (template: string, n: number): string[] =>
  n > 0 ? [fill(template, { n: DIGITS.format(n) })] : [];

const notesOf = (notes: readonly string[]): string[] =>
  notes.length > 0 ? [fill(b.note, { text: notes.join(b.noteSeparator) })] : [];

/** The book and page, then its non-zero counts and notes; nothing counted: the page only. */
function pageLine(l: ReportPageLine): string {
  const page = fill(b.page, { book: l.book, page: DIGITS.format(l.page) });
  const details = [
    ...counted(b.mistake, l.mistake),
    ...counted(b.tajweed, l.tajweed),
    ...counted(b.highlight, l.highlight),
    ...notesOf(l.notes),
  ].join(b.separator);
  const text = details === '' ? page : fill(b.line, { page, details });
  return `<p class="muted">${esc(text)}</p>`;
}

/** docs/74 «Report»: the book page lines the teacher kept, in her order; no page image. */
export function pagesHtml(m: FamilyModel): string {
  const lines = m.content.pageLines ?? [];
  return lines.length > 0
    ? `<section><h2>${esc(b.title)}</h2>${lines.map(pageLine).join('')}</section>`
    : '';
}

const verseLine = (m: ReportVerseMark): string =>
  `<p class="muted">${esc(verseMarkText(m, b, (n) => DIGITS.format(n)))}</p>`;

/** docs/74 Phase 2: the typed book words the teacher kept, one line each, in her order. */
export function versesHtml(m: FamilyModel): string {
  const marks = m.content.verseMarks ?? [];
  return marks.length > 0
    ? `<section><h2>${esc(b.versesTitle)}</h2>${marks.map(verseLine).join('')}</section>`
    : '';
}
