import { testFlagCalls } from '@ab/client-core';
import { ApiError, t, call } from '@ab/web-kit';

/** The whole family flips on the server; the reads refresh. */
export const testFlags = testFlagCalls(call);

const MESSAGES: Readonly<Record<number, string>> = { 409: t.testAccounts.mismatch };

/** The alert under the switch: 409 = the family would mix test and real; else a retry hint. */
export function testFlagError(error: unknown): string {
  const status = error instanceof ApiError ? error.status : 0;
  return MESSAGES[status] ?? t.testAccounts.failed;
}
