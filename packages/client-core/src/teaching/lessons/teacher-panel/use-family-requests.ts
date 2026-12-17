import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { teacherLessonProblem } from '../lesson-moves';
import { teacherLessonWrites } from '../teacher-calls';
import { familyRequestsOf } from './teacher-panel';
import { teacherPanelLessonsQueryOptions } from './teacher-panel.query-options';
import type { FamilyRequest, FamilyRequestsInput, FamilyRequestsView } from './teacher-panel.types';

/**
 * The family's pending reschedule requests on this student's lessons, from her own lesson read
 * (a WhatsApp chat shows her no request card), and her two answers to each, on web and phone.
 * An answer refreshes her lessons; `onDone` (the panel's) refreshes the chat windows.
 */
export function useFamilyRequests(input: FamilyRequestsInput): FamilyRequestsView {
  const { call, words, when } = input;
  const client = useQueryClient();
  const invalidate = (queryKey: readonly unknown[]) => client.invalidateQueries({ queryKey });
  const lessons = useQuery(teacherPanelLessonsQueryOptions(call, input.serverNow));
  const writes = teacherLessonWrites({ call, invalidate });
  const accept = useMutation(writes.acceptRequest);
  const decline = useMutation(writes.declineRequest);
  const itemOf = (r: FamilyRequest) => ({
    requestId: r.requestId,
    title: words.request.replace('{time}', when(r.startsAt)),
    proposed: words.requestTo.replace('{time}', when(r.proposedStartsAt)),
    note: r.note ? words.requestNote.replace('{note}', r.note) : null,
  });
  const failed = accept.error ?? decline.error;
  const done = { onSuccess: () => input.onDone(words.answered) };
  return {
    items: familyRequestsOf(lessons.data, input.studentId).map(itemOf),
    accept: (requestId) => accept.mutate({ requestId }, done),
    decline: (requestId, note) => decline.mutate({ requestId, ...(note ? { note } : {}) }, done),
    pendingId: [accept, decline].find((m) => m.isPending)?.variables.requestId ?? null,
    error: failed ? words.errors[teacherLessonProblem(failed)] : null,
  };
}
