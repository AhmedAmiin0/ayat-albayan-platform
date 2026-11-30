import type { UserReference } from '@ab/shared';
import { z } from 'zod';
import { ApiError, apiErrorCode } from '../../core/http';

/** The app's `t.users.errors` (with `generic`) and `t.users.tables`. */
export interface UserErrorText {
  errors: Record<string, string | undefined> & { generic: string };
  tables: Record<string, string | undefined>;
}

// The rows are passed on as the API sent them; only the list itself is checked.
const withReferences = z.object({ references: z.array(z.custom<UserReference>()) });

interface UserErrors {
  userErrorText: (error: unknown) => string;
  historyReferences: (error: unknown) => UserReference[] | null;
  tableLabel: (table: string) => string;
}

/** The API's `code` → the app's words (read on every call, so a language switch applies). */
export function userErrors(text: () => UserErrorText): UserErrors {
  /** The message of an API error by its `code`; the generic one for anything unknown. */
  function userErrorText(error: unknown): string {
    const code = apiErrorCode(error);
    return (code ? text().errors[code] : undefined) ?? text().errors.generic;
  }

  /** The tables holding rows of a user (409 users_has_history), or null for any other error. */
  function historyReferences(error: unknown): UserReference[] | null {
    if (!(error instanceof ApiError) || apiErrorCode(error) !== 'users_has_history') return null;
    return withReferences.safeParse(error.body).data?.references ?? [];
  }

  /** A table's name in the UI language, or the raw table name when none is written. */
  const tableLabel = (table: string): string => text().tables[table] ?? table;

  return { userErrorText, historyReferences, tableLabel };
}
