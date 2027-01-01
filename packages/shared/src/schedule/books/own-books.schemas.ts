import { id } from '@ab/core';
import { z } from 'zod';

/**
 * Why the render job ended a book failed, by the keys of bookApi.failure in the i18n bundles, so
 * each app says it in the viewer's language; «other» is a reason no key matches.
 */
export const BOOK_FAILURES = [
  'locked',
  'tooManyPages',
  'mismatch',
  'missing',
  'unreadable',
  'notPdf',
  'tooLarge',
  'other',
] as const;
export const bookFailureSchema = z.enum(BOOK_FAILURES);
export type BookFailure = z.infer<typeof bookFailureSchema>;

export const OWN_PENDING_STATUSES = ['processing', 'failed'] as const;
export const ownPendingStatusSchema = z.enum(OWN_PENDING_STATUSES);
export type OwnPendingStatus = z.infer<typeof ownPendingStatusSchema>;

/** A teacher's own upload that reached the render queue and is not ready (yet). */
export const ownPendingBookSchema = z.object({
  id: id(),
  title: z.string(),
  status: ownPendingStatusSchema,
  failure: bookFailureSchema.nullable(),
});
export type OwnPendingBook = z.infer<typeof ownPendingBookSchema>;
