import type { AttendRow, ParticipantRow, ProposalRow } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.types';

// Test data (not a test): LessonAttendRepo's raw row of one open lesson with one student.

export const STUDENT_ID = 's-1';
export const STUDENT_LOGIN = 'p-student';
export const GUARDIAN_LOGIN = 'p-guardian';

const participant = (over: Partial<ParticipantRow>): ParticipantRow => ({
  role: 'student',
  user_id: null,
  entered_at: '2026-12-21T11:58:00Z',
  left_at: null,
  link: null,
  ...over,
});

/** aRow().teacherIn().proposal('family').build() */
export function aRow(over: Partial<AttendRow> = {}) {
  const row: AttendRow = {
    id: 'l-1',
    starts_at: '2026-12-21T12:00:00Z',
    status: 'scheduled',
    teacher_confirmed_at: null,
    time_edited_at: null,
    teacher: { profile_id: 'p-teacher', tz: 'Asia/Riyadh' },
    lesson_students: [
      {
        student: {
          id: STUDENT_ID,
          name: 'سارة',
          tz: 'Asia/Riyadh',
          profile_id: STUDENT_LOGIN,
          guardian: { profile_id: GUARDIAN_LOGIN, tz: 'Asia/Riyadh' },
        },
      },
    ],
    participants: [],
    proposals: [],
    ...over,
  };
  const builder = {
    teacherIn: (entered_at: string | null = '2026-12-21T11:55:00Z') => {
      row.participants = [...row.participants, participant({ role: 'teacher', entered_at })];
      return builder;
    },
    joined: (over: Partial<ParticipantRow>) => {
      row.participants = [...row.participants, participant(over)];
      return builder;
    },
    proposal: (requested_by: string) => {
      row.proposals = [...row.proposals, { requested_by } satisfies ProposalRow];
      return builder;
    },
    build: () => row,
  };
  return builder;
}
