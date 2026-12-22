import { z } from 'zod';
import { typedBookSchema } from './typed-book.schemas';
import type { BookTextRef, TypedTexts } from './typed.types';

/** One typed book version's key in a TypedTexts map. */
export const textKey = (ref: BookTextRef): string => `${ref.bookId}:${ref.version}`;

const storedText = z.object({ book_id: z.string(), version: z.string(), body: z.unknown() });

/**
 * lesson_book_texts rows → the wanted versions' books by textKey; a stored body the contract does
 * not take throws (docs/74 Phase 2).
 */
export function typedTextsOf(found: unknown, wanted: ReadonlySet<string>): TypedTexts {
  const entries = z
    .array(storedText)
    .parse(found)
    .map((r) => [textKey({ bookId: r.book_id, version: r.version }), r.body] as const)
    .filter(([key]) => wanted.has(key))
    .map(([key, body]) => [key, typedBookSchema.parse(body)] as const);
  return new Map(entries);
}
