import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { errorCode } from '@/features/teaching/schedule';
import { feedbackCalls, publicFeedbackCalls } from '@ab/client-core';
import { ApiError, publicCall, t, call } from '@ab/web-kit';
import { sortFilterParams } from '@/lib/list/list-search';
import type { ServerListState } from '@/lib/list/server-list-search';
import type { FeedbackSubmit } from '@ab/shared';
import { feedbackKeys } from '@/features/teaching/feedback/keys';

export const FEEDBACK_KEY = feedbackKeys.all;
export const FEEDBACK_PAGE_SIZE = 20;

const feedback = feedbackCalls(call);

// The guardian's link has no login: these calls never carry the admin's session token.
const guardian = publicFeedbackCalls(publicCall);

/** A 4xx is a wrong (404) or expired (410) link, so a retry cannot help. */
export const publicFeedbackQuery = (token: string) =>
  queryOptions({
    queryKey: feedbackKeys.public(token),
    queryFn: () => guardian.form(token),
    retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
    refetchOnWindowFocus: false,
  });

/** POST /public/feedback/:token (the unique row is the hard guard: a second send is 409). */
export const submitFeedback = ({ token, body }: { token: string; body: FeedbackSubmit }) =>
  guardian.submit(token, body);

/** What a failed public call means to the page. */
export type PublicProblem = 'expired' | 'invalid' | 'already' | 'too_many' | 'failed';

const PROBLEM_BY_STATUS = new Map<number, PublicProblem>([
  [429, 'too_many'],
  [409, 'already'],
  [410, 'expired'],
]);

const isClientStatus = (status: number) => status >= 400 && status < 500;

/** A rate limit wins over the already-sent code; a 409 and that code both mean already sent. */
function apiProblem(error: ApiError): PublicProblem {
  if (error.status !== 429 && errorCode(error) === 'already_submitted') return 'already';
  return (
    PROBLEM_BY_STATUS.get(error.status) ?? (isClientStatus(error.status) ? 'invalid' : 'failed')
  );
}

/** Throttling and server failures keep a retry; every other problem closes the page. */
export const isRetryable = (problem: PublicProblem | null) =>
  problem === 'too_many' || problem === 'failed';

export function publicProblem(error: unknown): PublicProblem {
  return error instanceof ApiError ? apiProblem(error) : 'failed';
}

// ---- Admin and teacher ----

/** `page`, `pageSize` plus the URL's sort and column filters (their keys are the API's params). */
const listQuery = (s: ServerListState) => ({
  page: s.page,
  pageSize: FEEDBACK_PAGE_SIZE,
  ...Object.fromEntries(sortFilterParams(s.sort, s.filters)),
});

/** Admin list: newest first unless sorted; filtered and paged on the server (R-NFR-08). */
export const feedbackListQuery = (s: ServerListState) =>
  queryOptions({
    queryKey: feedbackKeys.list(s),
    queryFn: () => feedback.list(listQuery(s)),
    placeholderData: keepPreviousData,
  });

/** Admin only: average, count and recommend rate per teacher. */
export const feedbackSummaryQuery = queryOptions({
  queryKey: feedbackKeys.summary(),
  queryFn: () => feedback.summary(),
});

/** Only my rows (sorted, filtered and paged like the admin's) and my own average. */
export const myFeedbackQuery = (s: ServerListState) =>
  queryOptions({
    queryKey: feedbackKeys.mine(s),
    queryFn: () => feedback.mine(listQuery(s)),
    placeholderData: keepPreviousData,
  });

/** Admin only: queues the feedback WhatsApp template. */
export const requestFeedback = feedback.request;

export function requestErrorText(error: unknown): string {
  return errorCode(error) === 'template_not_approved'
    ? t.feedback.templateNotApproved
    : t.feedback.requestFailed;
}
