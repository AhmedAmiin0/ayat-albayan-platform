import { typedBookSchema, type TypedBook } from '@ab/shared';
import { z } from 'zod';
import type { BookTextRef, TypedTexts } from './books.types';

/** A stored body → the typed book; a body the contract does not take throws. */
export const toTypedBook = (body: unknown): TypedBook => typedBookSchema.parse(body);

export const textKey = (ref: BookTextRef): string => `${ref.bookId}:${ref.version}`;

const storedText = z.object({ book_id: z.string(), version: z.string(), body: z.unknown() });

/** The rows whose book and version are wanted, keyed by textKey. */
export function toTypedTexts(found: unknown, wanted: ReadonlySet<string>): TypedTexts {
  const entries = z
    .array(storedText)
    .parse(found)
    .map((r) => [textKey({ bookId: r.book_id, version: r.version }), r.body] as const)
    .filter(([key]) => wanted.has(key))
    .map(([key, body]) => [key, toTypedBook(body)] as const);
  return new Map(entries);
}
