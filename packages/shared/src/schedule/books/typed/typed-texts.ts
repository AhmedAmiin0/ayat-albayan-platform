import { z } from 'zod';
import { typedBookSchema } from './typed-book.schemas';
import type { BookTextRef, TypedTexts } from './typed.types';

/** One typed book version's key in a TypedTexts map. */
export const textKey = (ref: BookTextRef): string => `${ref.bookId}:${ref.version}`;

const storedText = z.object({ book_id: z.string(), version: z.string(), body: z.unknown() });

/**
 * lesson_book_texts rows → the wanted versions' books by textKey (docs/74 Phase 2).
 */
export function typedTextsOf(found: unknown, wanted: ReadonlySet<string>): TypedTexts {
  const entries = z
    .array(storedText)
    .parse(found)
    .map((r) => [textKey({ bookId: r.book_id, version: r.version }), r.body] as const)
    .filter(([key]) => wanted.has(key))
    .flatMap(([key, body]) => {
      // A stored text the contract no longer takes is left out, as an unstored version is, so
      // one bad version never fails a whole lesson's marks.
      const book = typedBookSchema.safeParse(body);
      return book.success ? [[key, book.data] as const] : [];
    });
  return new Map(entries);
}
