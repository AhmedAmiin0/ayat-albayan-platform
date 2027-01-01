import { id } from '@ab/core';
import { z } from 'zod';
import { bookVersionSchema } from '../books.schemas';

// A typed public domain book (docs/74 Phase 2): the verses (matn) of a classic, as the files in
// docs/books/ hold them. Every verse is two halves; words are split on one space each.

const TATWEEL = '\u0640';
const SINGLE_SPACED = /^\S+(?: \S+)*$/u;
const HALF_MAX = 200;
const TITLE_MAX = 120;

const isCleanText = (s: string): boolean =>
  s.normalize('NFC') === s && !s.includes(TATWEEL) && SINGLE_SPACED.test(s);

/** A verse half or a heading: NFC, no tatweel, words one space apart. */
const cleanText = (max: number) =>
  z.string().min(1).max(max).refine(isCleanText, { message: 'typed_text_unclean' });

export const typedVerseSchema = z.strictObject({
  n: z.int().min(1).max(999),
  sadr: cleanText(HALF_MAX),
  ajuz: cleanText(HALF_MAX),
});
export type TypedVerse = z.infer<typeof typedVerseSchema>;

export const typedChapterSchema = z.strictObject({
  title: cleanText(TITLE_MAX),
  verses: z.array(typedVerseSchema).min(1),
});
export type TypedChapter = z.infer<typeof typedChapterSchema>;

const numberedFromOne = (chapters: readonly TypedChapter[]): boolean =>
  chapters.flatMap((c) => c.verses).every((v, i) => v.n === i + 1);

export const typedBookSchema = z
  .strictObject({
    title: cleanText(TITLE_MAX),
    author: cleanText(TITLE_MAX),
    died_hijri: z.int().min(1).max(1500),
    source_urls: z.array(z.url({ protocol: /^https$/u })).min(1),
    chapters: z.array(typedChapterSchema).min(1),
  })
  .refine((b) => numberedFromOne(b.chapters), {
    message: 'typed_verses_not_contiguous',
    path: ['chapters'],
  });
export type TypedBook = z.infer<typeof typedBookSchema>;

/** A typed book's text at one version: the room and the library read it whole. */
export const typedBookTextSchema = z.object({
  book_id: id(),
  version: bookVersionSchema,
  book: typedBookSchema,
});
export type TypedBookText = z.infer<typeof typedBookTextSchema>;

/** The room's text call proves the caller is in the lesson's room, as the pages call does. */
export const bookTextRequestSchema = z.strictObject({ room_token: z.string().min(1).max(4096) });
export type BookTextRequest = z.infer<typeof bookTextRequestSchema>;
