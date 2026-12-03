import { trialLength, type TrialHistory, type StudentLabel as PickedStudent } from '@ab/shared';
import type { Gender, Program } from '@ab/catalog';
import { emptyDraft, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { BookHint } from '@/features/teaching/booking/hint';

// One trial lesson for one existing student in the family's zone, teacher to slot to review; pure.

/** What the caller knows of the student (the admin's profile); else the history's prefill. */
export interface TrialStudentFacts {
  program?: Program | undefined;
  genderPref?: Gender | null | undefined;
  /** The student's own zone; else the family's (history.family_tz). */
  tz?: string | undefined;
}

export interface TrialDraftInput {
  student: PickedStudent;
  history: TrialHistory;
  facts?: TrialStudentFacts | undefined;
}

/** The upcoming trial a new date would move (history.upcoming_id), else null. */
export const upcomingRow = (history: TrialHistory) =>
  history.upcoming_id
    ? (history.items.find((r) => r.lesson_id === history.upcoming_id) ?? null)
    : null;

/** The caller's program and gender preference first, then the trial history's. */
function prefill(facts: TrialStudentFacts, history: TrialHistory) {
  return {
    program: facts.program ?? history.program ?? 'quran',
    genderPref: facts.genderPref ?? history.teacher_gender_pref ?? null,
  };
}

/** The wizard's starting draft: a trial for this one student; the API moves the upcoming trial. */
export function trialDateDraft({ student, history, facts = {} }: TrialDraftInput): BookingDraft {
  return {
    ...emptyDraft({ kind: 'trial' }),
    students: [student],
    tz: facts.tz ?? history.student_tz ?? history.family_tz,
    ...prefill(facts, history),
    durationMin: trialLength(history), // the last trial's length (shared with mobile), changeable
    trialDate: {
      upcomingId: history.upcoming_id,
      upcomingAt: upcomingRow(history)?.starts_at ?? null,
      count: history.count,
    },
  };
}

/** The last trial's teacher (newest pick first), preselected on the teacher step and changeable. */
export function trialHint(history: TrialHistory): BookHint | null {
  const id = history.items[0]?.teacher?.id;
  return id ? { teacherId: id, startsAt: null } : null;
}
