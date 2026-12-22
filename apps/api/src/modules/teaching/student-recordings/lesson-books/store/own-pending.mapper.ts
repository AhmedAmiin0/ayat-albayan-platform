import {
  bookFailureSchema,
  ownPendingBookSchema,
  type BookFailure,
  type OwnPendingBook,
} from '@ab/shared';
import { z } from 'zod';
import type { FailureTexts, OwnPendingRow } from './books.types';

const rowsSchema = z.array(ownPendingBookSchema);

/** The stored reason is the Arabic text of bookApi.failure; its key lets each app translate it. */
const failureOf = (reason: string | null, texts: FailureTexts): BookFailure | null => {
  if (reason === null) return null;
  const key = Object.entries(texts).find(([, text]) => text === reason)?.[0];
  return bookFailureSchema.catch('other').parse(key);
};

/** The teacher's own queued uploads not ready yet; a row the contract does not take throws. */
export const toOwnPending = (rows: OwnPendingRow[], texts: FailureTexts): OwnPendingBook[] =>
  rowsSchema.parse(
    rows.map((row) => ({
      id: row.id,
      title: row.title,
      status: row.status,
      failure: failureOf(row.failure_reason, texts),
    })),
  );
