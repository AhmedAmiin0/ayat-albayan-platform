import type { CrmContactRow } from '@ab/shared';

/** A recycled row is matched to its contact by id. */
export const contactKey = (row: CrmContactRow): string => row.id;
