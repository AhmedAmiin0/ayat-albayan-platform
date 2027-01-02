import type { NoticeGuardian, NoticeStudent } from './notice.types';

interface Family {
  guardian: NoticeGuardian;
  students: NoticeStudent[];
}

/** Each guardian with the students of theirs this change is about (siblings: one message). */
export function families(students: readonly NoticeStudent[]): Family[] {
  const byGuardian = new Map<string, Family>();
  for (const s of students) {
    if (!s.guardian) continue;
    const found = byGuardian.get(s.guardian.id);
    if (found) found.students.push(s);
    else byGuardian.set(s.guardian.id, { guardian: s.guardian, students: [s] });
  }
  return [...byGuardian.values()];
}

/**
 * Who reads a change for this family, and the student their tap opens: the guardian their first
 * child, a student themselves. An adult who is their own guardian shares the profile: once.
 */
export const readersOf = ({ guardian, students }: Family) => [
  { profile_id: guardian.profile_id, tz: guardian.tz, studentId: students[0]?.id },
  ...students
    .filter((s) => s.profile_id !== guardian.profile_id)
    .map((s) => ({ profile_id: s.profile_id, tz: s.tz, studentId: s.id })),
];
