import type { LessonProposalView, LessonStudentView, LessonView } from '@ab/schedule';

export const STUDENT = 'b1111111-1111-4111-8111-111111111111';
export const OTHER = 'b2222222-2222-4222-8222-222222222222';
export const NOW = '2026-12-18T10:00:00.000Z';

/** One student on the lesson, as the teacher's lesson list returns it. */
export const aPanelStudent = (id: string = STUDENT): LessonStudentView => ({
  id,
  code: 'AB-1001',
  name: 'يوسف',
  tz: 'Asia/Riyadh',
  attendance: null,
  chargeable: true,
  seq: null,
});

/** A pending move request, by the family or the teacher. */
export const aProposal = (by: 'family' | 'teacher'): LessonProposalView => ({
  id: `p-${by}`,
  proposed_starts_at: '2026-12-21T15:00:00.000Z',
  note: null,
  created_at: NOW,
  requested_by: by,
});

/** A scheduled lesson of STUDENT two days after NOW, with no request on it. */
export const aPanelLesson = (id: string, patch: Partial<LessonView> = {}): LessonView => ({
  id,
  rule_id: null,
  teacher: {
    id: 'a1111111-1111-4111-8111-111111111111',
    display_name_ar: 'فاطمة',
    tz: 'Africa/Cairo',
  },
  starts_at: '2026-12-20T14:00:00.000Z',
  ends_at: '2026-12-20T14:45:00.000Z',
  status: 'scheduled',
  meeting_link: null,
  cancel_reason: null,
  override_reason: null,
  confirmed_at: null,
  rescheduled_from_id: null,
  students: [aPanelStudent()],
  allowed_events: [],
  conflicts: [],
  pending_proposal: null,
  ...patch,
});
