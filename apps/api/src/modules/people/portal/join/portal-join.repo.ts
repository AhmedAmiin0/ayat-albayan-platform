import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import {
  PORTAL_LESSON_SELECT,
  type PortalLessonRow,
} from '@/modules/people/portal/lessons/portal-lessons.repo';
import type { PortalJoinRow } from './portal-join.types';

interface OneOfAny {
  studentIds: readonly string[];
  lessonId: string;
}

interface Embed {
  student_id: string;
  lesson: PortalLessonRow | null;
}

/** Service role; the caller passes only the ids PortalScopes gave the login. */
@Injectable()
export class PortalJoinRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The lesson when any of these students is on it; null otherwise, with no read for no ids. */
  async oneOfAny(input: OneOfAny): Promise<PortalJoinRow | null> {
    if (input.studentIds.length === 0) return null;
    const [row] = rows(
      await this.db
        .from('lesson_students')
        .select(`student_id, lesson:lessons!inner(${PORTAL_LESSON_SELECT})`)
        .in('student_id', [...input.studentIds])
        .eq('lesson_id', input.lessonId)
        .limit(1)
        .overrideTypes<Embed[], { merge: false }>(),
    );
    return row?.lesson ? { studentId: row.student_id, lesson: row.lesson } : null;
  }
}
