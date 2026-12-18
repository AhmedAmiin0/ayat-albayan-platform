import { z } from 'zod';

const TITLE_MAX = 120;
const NOTE_MAX = 200;
const NOTES_PER_LINE = 10;

/** A report keeps at most this many book page lines. */
export const REPORT_PAGE_LINES_MAX = 200;

/**
 * One book page's marks the teacher kept in the lesson report (docs/74 «Report»), with the book's
 * title as it was then, so a disabled or renamed book never changes an old report. The PDF prints
 * it as the book and page, then the non-zero counts and the notes (bookReport in ar.json).
 */
export const reportPageLine = z.strictObject({
  book_id: z.uuid(),
  book: z.string().trim().min(1).max(TITLE_MAX),
  page: z.int().min(1).max(2000),
  mistake: z.int().min(0).max(500),
  tajweed: z.int().min(0).max(500),
  // Highlighter bands (docs/78); a line saved before the highlighter has none.
  highlight: z.int().min(0).max(500).default(0),
  notes: z.array(z.string().trim().min(1).max(NOTE_MAX)).max(NOTES_PER_LINE),
});
export type ReportPageLine = z.infer<typeof reportPageLine>;
