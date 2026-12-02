import { apiErrorSchema } from '@ab/core';
import { ApiError, apiErrorCode, isNoAnswer } from '../http';
import type { FormIssueWithPath, IsPlaced, RouteFormErrors } from './form.types';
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
const hasCode = (e: unknown) => apiErrorCode(e) !== null;

/**
 * Ordered, the first test that holds wins: a 400 also has a code and a 5xx may have one, so
 * issues come before no-answer and no-answer before the code.
 */
const FAILURES: readonly (readonly [(e: unknown) => boolean, Handler])[] = [
  [hasIssues, (e, isPlaced) => placeIssues(serverIssues(e), isPlaced)],
  [isNoAnswer, () => formLine('no_answer')],
  [hasCode, (e) => formLine(apiErrorCode(e) ?? 'error')],
];

/** Where a refused or unanswered send shows: server issues by field, anything else on the form. */
export function failureErrors(e: unknown, isPlaced: IsPlaced): RouteFormErrors {
  const hit = FAILURES.find(([test]) => test(e));
  return hit ? hit[1](e, isPlaced) : formLine('error');
}
