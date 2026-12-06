import type { ApiIssue } from '@ab/core';
import { wallInstant } from '@ab/time';
import type { LessonProposalRequest } from '@ab/schedule';
import type { ProposeDraft } from './ProposeForm.types';

/** A proposal needs a day; the send stays off without one. */
export const draftIssues = (draft: ProposeDraft): ApiIssue[] =>
  draft.date === '' ? [{ path: 'date', message: 'date_required', code: 'invalid_type' }] : [];

/** POST /lessons/:id/propose: the picked wall time in the teacher's zone; the note when typed. */
export function proposalBody(draft: ProposeDraft, tz: string): LessonProposalRequest {
  const startsAt = wallInstant(draft.date, draft.time, tz).toISOString();
  return { startsAt, ...(draft.note.trim() ? { note: draft.note } : {}) };
}
