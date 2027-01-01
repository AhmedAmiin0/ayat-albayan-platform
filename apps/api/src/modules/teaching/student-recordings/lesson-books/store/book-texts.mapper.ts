import { typedBookSchema, type TypedBook } from '@ab/shared';

/** A stored body → the typed book; a body the contract does not take throws. */
export const toTypedBook = (body: unknown): TypedBook => typedBookSchema.parse(body);
