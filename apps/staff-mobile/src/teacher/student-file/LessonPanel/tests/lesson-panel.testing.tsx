import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { allowedLessonEvents, type LessonView } from '@ab/schedule';
import type { mockCall } from '@ab/testing/mock-call';
import { LessonPanel } from '@/teacher/student-file/LessonPanel';

// Test data only: the panel's reads for one student, answered through the test's mock call.

export const STUDENT = 'b1111111-1111-4111-8111-111111111111';
export const LESSON = 'a1111111-1111-4111-8111-111111111111';
export const HELD = 'c1111111-1111-4111-8111-111111111111';
export const REQ = 'e1111111-1111-4111-8111-111111111111';
export const NOW = '2026-12-18T10:00:00.000Z';
export const NEXT = {
  ...{ lesson_id: LESSON, state: 'early' },
  ...{ starts_at: '2026-12-18T14:00:00.000Z', ends_at: '2026-12-18T14:45:00.000Z' },
  ...{ opens_at: '2026-12-18T13:45:00.000Z', closes_at: '2026-12-18T14:45:00.000Z' },
};
const student = {
  ...{ id: STUDENT, code: 'AB-0183', name: 'يوسف', tz: 'Asia/Riyadh' },
  ...{ attendance: null, chargeable: true, seq: null },
};
const teacher = { id: 't1', display_name_ar: 'أبرار', tz: 'Africa/Cairo' };

/** A lesson of this student as her week read gives it; only the panel's fields vary. */
const lesson = (over: Partial<LessonView> & Pick<LessonView, 'id' | 'starts_at'>): LessonView => ({
  ...{ teacher, students: [student], status: 'scheduled', pending_proposal: null, conflicts: [] },
  ...{ ends_at: over.starts_at, rule_id: null, meeting_link: null, rescheduled_from_id: null },
  ...{ cancel_reason: null, override_reason: null, confirmed_at: null },
  allowed_events: allowedLessonEvents(over.status ?? 'scheduled'),
  ...over,
});

/** The next lesson with a pending request from the family (or her own proposal). */
export const asked = (requested_by: 'family' | 'teacher') =>
  lesson({
    ...{ id: LESSON, starts_at: NEXT.starts_at },
    pending_proposal: {
      ...{ id: REQ, proposed_starts_at: '2026-12-19T15:00:00.000Z', note: 'سفر' },
      ...{ created_at: '2026-12-17T10:00:00.000Z', requested_by },
    },
  });

/** A held lesson of the student before the window's day. */
export const held = lesson({
  ...{ id: HELD, starts_at: '2026-12-15T14:00:00.000Z', status: 'completed' },
});

interface PanelReads {
  next: unknown;
  lessons?: unknown[];
  now?: string;
}

/** Answers the window, the running lesson, the materials of both lessons and her lessons. */
export async function showPanel(api: ReturnType<typeof mockCall>, reads: PanelReads) {
  const chat = `/teachers/me/channels/${STUDENT}`;
  const server_now = reads.now ?? NOW;
  const answers: Record<string, unknown> = {
    [`${chat}/lesson-window`]: { next: reads.next, server_now },
    [`${chat}/running-lesson`]: { running: null, server_now },
    [`/teachers/me/lessons/${LESSON}/resources`]: { items: [] },
    [`/teachers/me/lessons/${HELD}/resources`]: { items: [] },
    '/teachers/me/lessons': reads.lessons ?? [],
  };
  for (const [path, body] of Object.entries(answers)) api.answer('GET', path, body);
  await renderWithQuery(<LessonPanel studentId={STUDENT} tz="Asia/Riyadh" />, freshQueryClient());
}
