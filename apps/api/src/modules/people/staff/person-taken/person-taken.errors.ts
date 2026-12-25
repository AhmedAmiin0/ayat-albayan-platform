import { conflict } from '@/common/http/errors';
import type { PgErrorMap } from '@/common/db/errors';

const taken = () => conflict('person_taken');

/**
 * One person has one staff file, and the database writes a teacher's login onto it too
 * (docs/81-hr.md §6). So giving a teacher a login can meet the file of somebody else: 409, as when
 * the file itself is written.
 */
export const PERSON_TAKEN_ERRORS: PgErrorMap = {
  constraints: {
    staff_members_teacher_id_key: taken,
    staff_members_profile_id_key: taken,
    staff_members_one_person: taken,
  },
};
