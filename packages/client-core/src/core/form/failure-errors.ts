import { apiErrorSchema } from '@ab/core';
import { ApiError, apiErrorCode, isNoAnswer } from '../http';
import type { CodeFields, FormIssueWithPath, IsPlaced, RouteFormErrors } from './form.types';
import { placeIssues } from './to-form-errors';

type Handler = (e: unknown, isPlaced: IsPlaced) => RouteFormErrors;

const formLine = (message: string): RouteFormErrors => ({
  fields: {},
  form: { '': [{ message }] },
});

function serverIssues(e: unknown): FormIssueWithPath[] {
  const body = e instanceof ApiError ? apiErrorSchema.safeParse(e.body) : null;
  const issues = body?.success ? (body.data.issues ?? []) : [];
  return issues.map((issue) => ({ ...issue, code: issue.code ?? 'custom' }));
}

const hasIssues = (e: unknown) => serverIssues(e).length > 0;

/**
 * Ordered, the first test that holds wins: a 400 also has a code and a 5xx may have one, so
 * issues come before no-answer, and both before the domain code the fallback reads.
 */
const FAILURES: readonly (readonly [(e: unknown) => boolean, Handler])[] = [
  [hasIssues, (e, isPlaced) => placeIssues(serverIssues(e), isPlaced)],
  [isNoAnswer, () => formLine('no_answer')],
];

function codeErrors(e: unknown, isPlaced: IsPlaced, codeFields: CodeFields): RouteFormErrors {
  const code = apiErrorCode(e) ?? 'error';
  const path = codeFields[code];
  return path === undefined ? formLine(code) : placeIssues([{ path, message: code }], isPlaced);
}

/**
 * Where a refused or unanswered send shows: server issues by field, a domain code under the field
 * `codeFields` names for it, anything else on the form.
 */
export function failureErrors(
  e: unknown,
  isPlaced: IsPlaced,
  codeFields: CodeFields = {},
): RouteFormErrors {
  const hit = FAILURES.find(([test]) => test(e));
  return hit ? hit[1](e, isPlaced) : codeErrors(e, isPlaced, codeFields);
}
