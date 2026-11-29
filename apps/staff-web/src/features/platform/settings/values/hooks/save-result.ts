import { SETTING_FIELD_OF, type SettingKey } from '@ab/settings';
import { ApiError } from '@ab/web-kit';
import { invalidListSchema, messageBodySchema, saveOutcomeSchema } from './save-result.schemas';

// PATCH /settings answers today with the whole AcademySettings; from docs/26 26-P0 it answers
// `{saved, moved}` (per key; a key a module owns is `moved`, never written). Both are read here.

/** Is this the per-key answer `{saved, moved}`? */
export const isSaveOutcome = (res: unknown): boolean => saveOutcomeSchema.safeParse(res).success;

/** Did the API refuse this key as owned by a module page (by row key or camelCase field)? */
export function wasMoved(res: unknown, key: SettingKey): boolean {
  const moved = saveOutcomeSchema.safeParse(res).data?.moved ?? [];
  return moved.includes(key) || moved.includes(SETTING_FIELD_OF[key]);
}

/**
 * Did the API refuse this key's value (`invalid`, snake_case, from 26-P0; it never 400s per field)?
 * Read from the whole answer (`AcademySettings & {saved, moved, invalid}`), by row key or field.
 */
export function wasInvalid(res: unknown, key: SettingKey): boolean {
  const invalid = invalidListSchema.safeParse(res).data?.invalid ?? [];
  return invalid.includes(key) || invalid.includes(SETTING_FIELD_OF[key]);
}

/** The server's own words for a refused save, when it sent any (`{message}` from Nest). */
export function serverMessage(error: unknown): string | undefined {
  if (!(error instanceof ApiError)) return undefined;
  const message = messageBodySchema.safeParse(error.body).data?.message;
  return Array.isArray(message) ? message.join('، ') : message;
}
