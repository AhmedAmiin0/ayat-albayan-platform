import { seedFamily, withSql } from '../../core/schedule';
import { seedFlowTeacher } from '../lesson-flow';
import { lessonRow, moment, ruleRow } from '../lesson-rows';
import type { RunningFamilies } from './families.types';

/** Committed: a lesson on a package that began ten minutes ago, each child of another family. */
export async function runningFamilies(tag: string): Promise<RunningFamilies> {
  const { teacherId: teacher, token } = await seedFlowTeacher(`fam-${tag}`);
  const children: string[] = [];
  for (const family of ['أم سلمى', 'أم يوسف']) {
    const { studentIds } = await seedFamily(`${family} ${tag}`, [`${family} طالب ${tag}`]);
    children.push(...studentIds);
  }
  const lesson = await withSql((sql) =>
    sql.begin(async (tx) => {
      await tx`update public.teachers set rate_45 = 70 where id = ${teacher}`;
      const rule = await ruleRow(tx, { teacher, package: '8' });
      const at = await moment(tx, '-10 minutes');
      const id = await lessonRow(tx, { teacher, rule, at, children });
      // No lesson is ever generated from it.
      await tx`update public.schedule_rules set ends_on = (now() at time zone tz)::date - 1
        where id = ${rule}`;
      return id;
    }),
  );
  return { token, lesson, first: children[0] ?? '', second: children[1] ?? '' };
}
