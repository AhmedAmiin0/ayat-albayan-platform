import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';

/** A cancelled or moved makeup frees its missed lesson (lessons_makeup_of_key). */
const INACTIVE = '(cancelled_by_teacher,cancelled_by_admin,rescheduled)';
const SELECT =
  'id, starts_at, ends_at, status, teacher:teachers(id, display_name_ar), rule:schedule_rules!lessons_rule_id_fkey(package), lesson_students!inner(student_id, chargeable)';

/** The makeup candidate reads (service role; the controller guards). */
@Injectable()
export class MakeupCandidatesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The student's charged no-shows and excuses since `since`, newest first, not makeups. */
  async missed(studentId: string, since: string, limit: number) {
    return rows(
      await this.db
        .from('lessons')
        .select(SELECT)
        .eq('lesson_students.student_id', studentId)
        .eq('lesson_students.chargeable', true)
        .in('status', ['no_show', 'excused'])
        .gte('starts_at', since)
        .is('makeup_of_id', null)
        .order('starts_at', { ascending: false })
        .limit(limit),
    );
  }

  /**
   * Missed lessons that already have an active makeup for this student (a group's others still
   * can).
   */
  async taken(ids: string[], studentId: string): Promise<Set<string>> {
    if (ids.length === 0) return new Set();
    const data = rows(
      await this.db
        .from('lessons')
        .select('makeup_of_id')
        .in('makeup_of_id', ids)
        .eq('makeup_student_id', studentId)
        .not('status', 'in', INACTIVE),
    );
    return new Set(data.flatMap((r) => (r.makeup_of_id ? [r.makeup_of_id] : [])));
  }
}
