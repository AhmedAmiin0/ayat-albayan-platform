import {
  familyRequestsOf,
  requestAnswerOptions,
  teacherLessonProblem,
  teacherPanelLessonsQueryOptions,
  type FamilyRequest,
} from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { call, locale, t, useClockCycle } from '@ab/mobile-kit';
import type { PanelRequestsProps, PanelRequestsView } from './PanelRequests.types';

const w = t.teacherLessonPanel;
const FIELDS = { weekday: 'long', day: 'numeric', month: 'long' } as const;

/**
 * The family's pending reschedule requests on this student's lessons, from her own lesson read
 * (a WhatsApp chat shows her no request card), and her two answers to each.
 */
export function usePanelRequests(p: PanelRequestsProps): PanelRequestsView {
  const client = useQueryClient();
  const cycle = useClockCycle();
  const invalidate = (queryKey: readonly unknown[]) => client.invalidateQueries({ queryKey });
  const lessons = useQuery(teacherPanelLessonsQueryOptions(call, p.serverNow));
  const answers = requestAnswerOptions({ call, invalidate });
  const accept = useMutation(answers.accept);
  const decline = useMutation(answers.decline);
  const when = (iso: string) => dateClockText(new Date(iso), { tz: p.tz, locale, cycle }, FIELDS);
  const itemOf = (r: FamilyRequest) => ({
    requestId: r.requestId,
    title: w.request.replace('{time}', when(r.startsAt)),
    proposed: w.requestTo.replace('{time}', when(r.proposedStartsAt)),
    note: r.note ? w.requestNote.replace('{note}', r.note) : null,
  });
  const failed = accept.error ?? decline.error;
  const done = { onSuccess: () => p.onDone(w.answered) };
  return {
    items: familyRequestsOf(lessons.data, p.studentId).map(itemOf),
    accept: (requestId) => accept.mutate({ requestId }, done),
    decline: (requestId, note) => decline.mutate({ requestId, ...(note ? { note } : {}) }, done),
    pendingId: [accept, decline].find((m) => m.isPending)?.variables.requestId ?? null,
    error: failed ? w.errors[teacherLessonProblem(failed)] : null,
  };
}
