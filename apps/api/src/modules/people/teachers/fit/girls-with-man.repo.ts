import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { AHEAD, stillRuns } from './still-ahead';
import type { GirlWithMan } from './teacher-fit.types';

/**
 * The codes stand in the address of the students' list, ten bytes each, beside the families of a
 * search. With more girls than this, the count says 300 and the others come up as these are moved.
 */
const MOST_GIRLS = 300;
const OF_GIRL = { referencedTable: 'links' };

interface Named {
  teacher: { display_name_ar: string };
}
type Girl = Pick<GirlWithMan, 'id' | 'code'>;
type LinkedGirl = Girl & { links: { by: Named }[] };

const withMan = ({ id, code }: Girl, { teacher }: Named): GirlWithMan => ({
  ...{ id, code, man: teacher.display_name_ar },
});
const linked = (girl: LinkedGirl) => girl.links.map(({ by }) => withMan(girl, by));

const named = (girl: Girl & Named) => withMan(girl, girl);

/** The girls whose teacher in a running rule, in the file or in a lesson ahead is a man. */
@Injectable()
export class GirlsWithManRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Each girl once: a rule tells who teaches her now better than her file, a lesson comes last. */
  async list(): Promise<GirlWithMan[]> {
    const now = new Date();
    const [inFile, inRule, inLesson] = await Promise.all([
      this.inFile(now),
      this.inRule(now),
      this.inLesson(now),
    ]);
    const byRule = rows(inRule).flatMap(linked);
    const found = [...byRule, ...rows(inFile).map(named), ...rows(inLesson).flatMap(linked)];
    const byId = new Map<string, GirlWithMan>();
    for (const girl of found) if (!byId.has(girl.id)) byId.set(girl.id, girl);
    return [...byId.values()].slice(0, MOST_GIRLS);
  }

  /**
   * A booking with a woman and the end of a course both leave the man in the file, so there he
   * counts only for a girl who has not left and whom no woman teaches.
   */
  private inFile(now: Date) {
    return this.db
      .from('students')
      .select(
        'id, code, teacher:teachers!inner(display_name_ar), womanRules:schedule_rule_students(by:schedule_rules!inner(teacher:teachers!inner(id))), womanLessons:lesson_students(by:lessons!inner(teacher:teachers!inner(id)))',
      )
      .eq('gender', 'female')
      .eq('teacher.gender', 'male')
      .neq('status', 'churned')
      .eq('womanRules.by.teacher.gender', 'female')
      .neq('womanRules.by.status', 'ended')
      .or(stillRuns(now), { referencedTable: 'womanRules.by' })
      .is('womanRules', null)
      .eq('womanLessons.by.teacher.gender', 'female')
      .in('womanLessons.by.status', AHEAD)
      .gt('womanLessons.by.ends_at', now.toISOString())
      .is('womanLessons', null)
      .order('code')
      .limit(MOST_GIRLS);
  }

  /** One link is enough to know him. */
  private inRule(now: Date) {
    return this.db
      .from('students')
      .select(
        'id, code, links:schedule_rule_students!inner(by:schedule_rules!inner(teacher:teachers!inner(display_name_ar)))',
      )
      .eq('gender', 'female')
      .eq('links.by.teacher.gender', 'male')
      .neq('links.by.status', 'ended')
      .or(stillRuns(now), { referencedTable: 'links.by' })
      .order('rule_id', OF_GIRL)
      .limit(1, OF_GIRL)
      .order('code')
      .limit(MOST_GIRLS);
  }

  private inLesson(now: Date) {
    return this.db
      .from('students')
      .select(
        'id, code, links:lesson_students!inner(by:lessons!inner(teacher:teachers!inner(display_name_ar)))',
      )
      .eq('gender', 'female')
      .eq('links.by.teacher.gender', 'male')
      .in('links.by.status', AHEAD)
      .gt('links.by.ends_at', now.toISOString())
      .order('lesson_id', OF_GIRL)
      .limit(1, OF_GIRL)
      .order('code')
      .limit(MOST_GIRLS);
  }
}
