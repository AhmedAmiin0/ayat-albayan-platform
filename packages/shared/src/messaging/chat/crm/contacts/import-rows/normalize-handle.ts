import { crmHandleSchema } from '../contracts';

// docs/77-crm-contacts-review 2.8: spreadsheets fill an empty handle cell with these.
const PLACEHOLDERS = new Set(['-', '0', 'na', 'n/a', 'no', 'none', 'null', 'لا', 'لا يوجد']);
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

const isPlaceholder = (cell: string): boolean =>
  PLACEHOLDERS.has(cell.toLowerCase()) || !LETTER_OR_DIGIT.test(cell);

/** The handle as stored (crmHandleSchema), or null when the cell holds none. */
export function normalizeHandle(raw: string): string | null {
  const cell = raw.trim();
  const parsed = crmHandleSchema.shape.handle.safeParse(isPlaceholder(cell) ? '' : cell);
  return parsed.success ? parsed.data : null;
}
