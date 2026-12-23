import { z } from 'zod';

// docs/74 Phase 2: a typed book mark names a word, not a spot on an image. Indices start at 0; the
// letter index counts base letters, never tashkeel.

export const WORD_INDEX_MAX = 63;

export const verseNumber = z.int().min(1).max(999);
export const verseHalf = z.union([z.literal(0), z.literal(1)]);
export const wordIndex = z.int().min(0).max(WORD_INDEX_MAX);

/** A word mark's locator fields, as the save takes them. */
export const wordLocatorFields = { verse: verseNumber, half: verseHalf, word: wordIndex };

/** The book kinds a room opens: a PDF of page images, or a typed book (docs/74 Phase 2). */
export const BOOK_KINDS = ['pdf', 'text'] as const;
export const bookKindSchema = z.enum(BOOK_KINDS);
export type BookKind = z.infer<typeof bookKindSchema>;
