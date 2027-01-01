import type { ListedTeacher } from '@ab/schedule';
import type { TeacherOption } from '@ab/shared';
import type { Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { peopleErrors } from '@/modules/people/guardians';

/** Active teachers for the profile's teacher picker. ponytail: move to teachers module later. */
export async function listTeacherOptions(db: Db): Promise<(TeacherOption & ListedTeacher)[]> {
  const data = rows(
    await db
      .from('teachers')
      .select('id, display_name_ar, meeting_link, gender')
      .eq('status', 'active')
      .order('display_name_ar'),
    peopleErrors(),
  );
  return data;
}
