import { apiErrorSchema } from '@ab/core';
import { z } from 'zod';
import { ApiError } from './api-error';

const codedBody = apiErrorSchema.pick({ code: true });
const issuesBody = z.object({ issues: z.array(z.unknown()) });
const messageIssue = z.object({ message: z.string() });

const bodyOf = (e: unknown): unknown => (e instanceof ApiError ? e.body : undefined);

/** The `code` of an API error's body («pdf_busy», «media_expired»…); null for anything else. */
export function apiErrorCode(e: unknown): string | null {
  const parsed = codedBody.safeParse(bodyOf(e));
  return parsed.success ? parsed.data.code : null;
}

/** The messages of a `validation_failed` body's issues, in order; empty for anything else. */
export function apiIssueMessages(e: unknown): string[] {
  const parsed = issuesBody.safeParse(bodyOf(e));
  const issues = parsed.success ? parsed.data.issues : [];
  return issues.flatMap((issue) => messageIssue.safeParse(issue).data?.message ?? []);
}

/**
 * The first of the body's code and its issue messages that `known` has an entry for, else null:
 * a 400 carries `validation_failed` as its code, and the issue says what was wrong.
 */
export function knownApiCode(
  e: unknown,
  known: Readonly<Record<string, string | undefined>>,
): string | null {
  const keys = [apiErrorCode(e) ?? '', ...apiIssueMessages(e)];
  return keys.find((key) => known[key] !== undefined) ?? null;
}

/**
 * A chat PDF page worth asking again: a 503 from a busy render slot or a failed render, never
 * `pdf_unavailable` (no sandbox: asking again only repeats the same answer).
 */
export function pdfPageRetryable(e: unknown): boolean {
  return e instanceof ApiError && e.status === 503 && apiErrorCode(e) !== 'pdf_unavailable';
}
