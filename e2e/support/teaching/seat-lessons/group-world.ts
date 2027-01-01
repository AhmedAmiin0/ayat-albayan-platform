import type { Tx } from '../../core/rls';
import { withSql } from '../../core/schedule';
import { seedFlowTeacher } from '../lesson-flow';
import { dayAt, lessonRow, moment, ruleRow } from '../lesson-rows';
import type { GroupWorld, ReportRow } from './group-world.types';
import { seatRule } from './seat-rows';

// A child with a private teacher and a seat in another teacher's group, committed, for the specs
// that call the api. Its rules ended yesterday, so no lesson is ever generated from them.

const YESTERDAY = -1;
const track = (kind: 'new' | 'revision', surah: number) => ({ kind, surah, from: 1, to: 5 });

const endYesterday = (tx: Tx, rule: string) =>
  tx`update public.schedule_rules set ends_on = (now() at time zone tz)::date - 1
     where id = ${rule}`;

/** A report of the current form; a begun draft keeps that form whatever the setting says. */
async function reportRow(tx: Tx, { lesson, child, segments }: ReportRow): Promise<void> {
  const [status, content] = [
    segments ? 'submitted' : 'draft',
    tx.json({ segments: segments ?? [] }),
  ];
  await tx`insert into public.lesson_reports
    (lesson_id, student_id, teacher_id, form_version, content, status, attendance, version,
     submitted_at)
    select l.id, ${child}::uuid, l.teacher_id, 2, ${content}, ${status}::public.report_status,
           'on_time', ${segments ? 1 : 0}, case when ${segments !== undefined}::boolean then l.ends_at end
    from public.lessons l where l.id = ${lesson}`;
}

async function lessonsOf(tx: Tx, who: { own: string; group: string; child: string }) {
  const packageRule = await ruleRow(tx, { teacher: who.own });
  const { id: groupRule } = await seatRule(tx, { teacher: who.group });
  const held = async (teacher: string, time: string, rule: string | null) =>
    lessonRow(tx, {
      teacher,
      rule,
      at: await dayAt(tx, { day: YESTERDAY, time }),
      status: 'completed',
      children: [who.child],
    });
  const imported = await held(who.own, '12:00', null);
  const onPackage = await held(who.own, '14:00', packageRule);
  const ofGroup = await held(who.group, '16:00', groupRule);
  const today = await lessonRow(tx, {
    teacher: who.own,
    at: await moment(tx, '-10 minutes'),
    children: [who.child],
  });
  await endYesterday(tx, packageRule);
  await endYesterday(tx, groupRule);
  return { imported, onPackage, ofGroup, today };
}

export async function groupWorld(tag: string): Promise<GroupWorld> {
  const own = await seedFlowTeacher(`own-${tag}`);
  const group = await seedFlowTeacher(`grp-${tag}`);
  const stranger = await seedFlowTeacher(`new-${tag}`);
  const child = own.studentId;
  const lessons = await withSql((sql) =>
    sql.begin(async (tx) => {
      const rows = await lessonsOf(tx, { own: own.teacherId, group: group.teacherId, child });
      await reportRow(tx, { lesson: rows.imported, child, segments: [track('new', 2)] });
      await reportRow(tx, { lesson: rows.onPackage, child, segments: [track('revision', 3)] });
      const inGroup = [track('new', 18), track('revision', 19)];
      await reportRow(tx, { lesson: rows.ofGroup, child, segments: inGroup });
      await reportRow(tx, { lesson: rows.today, child });
      return rows;
    }),
  );
  return { own, group, stranger, child, lessons };
}

/** The group's teacher stands in once on a private lesson of the child. */
export const standIn = ({ group, child }: GroupWorld) =>
  withSql((sql) =>
    sql.begin(async (tx) => {
      const at = await dayAt(tx, { day: YESTERDAY, time: '19:00' });
      const lesson = { teacher: group.teacherId, at, status: 'completed', children: [child] };
      return lessonRow(tx, lesson);
    }),
  );
