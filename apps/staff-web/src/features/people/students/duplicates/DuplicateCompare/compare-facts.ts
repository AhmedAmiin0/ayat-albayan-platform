import { normalizePhone } from '@ab/core';
import type { StudentProfile } from '@ab/shared';
import { teacherLabel } from '@ab/web-kit';
import type { CreateStudentValues } from '@/features/people/students/create/create-student';
import { textMatch } from '@/features/people/students/duplicates/compare';
import type { ProfileFacts } from './compare-facts.types';

/** The typed phone as E.164 when it parses (else as typed), and the number to compare with. */
export function phoneFacts(typed: CreateStudentValues, profile: StudentProfile | undefined) {
  const phone = normalizePhone(typed.guardianPhone);
  const e164 = phone.ok ? phone.e164 : typed.guardianPhone;
  return {
    e164,
    normalized: e164 !== typed.guardianPhone,
    existing: profile?.guardian.phone_e164 ?? e164,
  };
}

const NO_PROFILE: ProfileFacts = {
  guardianMatch: undefined,
  programMatch: undefined,
  teacher: undefined,
};

/** The rows that need the candidate's profile stay without a result until it has loaded. */
export function profileFacts(
  typed: CreateStudentValues,
  profile: StudentProfile | undefined,
): ProfileFacts {
  if (!profile) return NO_PROFILE;
  return {
    guardianMatch: textMatch(typed.guardianName, profile.guardian.name),
    programMatch: profile.program === typed.program ? 'same' : 'differs',
    teacher: profile.teacher ? teacherLabel(profile.teacher) : undefined,
  };
}
