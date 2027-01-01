import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { readChunked } from '@/common/db/read-all';
import { askedLesson } from './asked-lesson.mapper';
import type { AskedLesson } from './asked-lesson.types';

const STUDENT = 'id, name, guardian_id, gender, program, teacher_gender_pref, is_test' as const;
const PROPOSALS =
  'proposals:lesson_proposals!lesson_proposals_lesson_id_fkey(proposed_starts_at, status, requested_by)' as const;
const TEACHER =
  'teacher:teachers(profile:profiles!teachers_profile_id_fkey(disabled_at))' as const;
const ASKED_SELECT =
  `id, teacher_id, stand_in_for, status, starts_at, ends_at, lesson_students(student:students(${STUDENT})), ${TEACHER}, ${PROPOSALS}` as const;

/** The narrow read of a lesson that every stand-in rule asks. Service role: callers guard. */
@Injectable()
export class AskedLessonsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async one(id: string): Promise<AskedLesson | null> {
    const [lesson = null] = await this.byIds([id]);
    return lesson;
  }

  async byIds(ids: readonly string[]): Promise<AskedLesson[]> {
    const rows = await readChunked(ids, (chunk) =>
      this.db.from('lessons').select(ASKED_SELECT).in('id', chunk),
    );
    return rows.map(askedLesson);
  }
}
