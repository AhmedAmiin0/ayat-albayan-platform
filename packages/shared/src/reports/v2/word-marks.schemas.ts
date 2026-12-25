import { z } from 'zod';
import { markKind, wordKey } from '../quran/quran-keys.schemas';

/** The longest word text a kept mark carries (one Uthmani word with its marks). */
const WORD_TEXT_MAX = 64;

/** A report keeps at most one save's worth of marks (WORD_MARKS_MAX). */
export const REPORT_MARKS_MAX = 500;

/**
 * A shared Quran page mark the teacher kept in the lesson report (docs/73), with the word's text
 * as the page showed it, so the PDF prints it without reading the page files. No text when the
 * page could not be read: the PDF then names the surah and verse only, never the key.
 */
export const reportWordMark = z.object({
  word: wordKey,
  kind: markKind,
  text: z.string().trim().min(1).max(WORD_TEXT_MAX).optional(),
});
export type ReportWordMark = z.infer<typeof reportWordMark>;

export const sentWordMark = z.strictObject(reportWordMark.shape);
