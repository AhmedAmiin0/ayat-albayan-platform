import type { UserReference } from '@ab/shared';
import { z } from 'zod';
import { ApiError, apiErrorCode } from '../../core/http';

/** The app's `t.users.needsRight`: a sentence for each right that a refusal may name. */
export type NeedsRightText = Readonly<Record<string, string | undefined>>;

/** The app's `t.users.errors` (with `generic`), `t.users.needsRight` and `t.users.tables`. */
export interface UserErrorText {
  errors: Record<string, string | undefined> & { generic: string };
  needsRight: NeedsRightText;
  tables: Record<string, string | undefined>;
}

const rightNotHeld = z.object({ code: z.literal('permission_not_held'), permission: z.string() });

/** The words of the right that a refusal names; null when it names none, or one without words. */
export function needsRightText(error: unknown, words: NeedsRightText): string | null {
  const refused = rightNotHeld.safeParse(error instanceof ApiError ? error.body : undefined);
  return refused.success ? (words[refused.data.permission] ?? null) : null;
}

/** The API's `code` → the app's words (read on every call, so a language switch applies). */
export function userErrors(text: () => UserErrorText) {
  /** The message of an API error by the right it names, else its `code`, else the generic one. */
  function userErrorText(error: unknown): string {
    const { errors, needsRight } = text();
    const code = apiErrorCode(error);
    const known = code ? errors[code] : undefined;
    return needsRightText(error, needsRight) ?? known ?? errors.generic;
  }

  /** The tables holding rows of a user (409 users_has_history), or null for any other error. */
  function historyReferences(error: unknown): UserReference[] | null {
    if (!(error instanceof ApiError) || apiErrorCode(error) !== 'users_has_history') return null;
    const refs: unknown = typeof error.body === 'object' && error.body !== null ? Reflect.get(error.body, 'references') : null;
    return Array.isArray(refs) ? (refs as UserReference[]) : [];
  }

  /** A table's name in the UI language, or the raw table name when none is written. */
  const tableLabel = (table: string): string => text().tables[table] ?? table;

  return { userErrorText, historyReferences, tableLabel };
}
