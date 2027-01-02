import { randomUUID } from 'node:crypto';
import type { Tx } from '../../core/rls';
import { childRow, lessonRow, moment, packageRow, ruleRow, teacherRow } from '../lesson-rows';
import { e2eTeacher, outcome } from '../teacher-clash';
import type { PlaceAsk, PlaceSeen, SharedWorld } from './lesson-places.types';

// Migration 20261230000110 as the API calls it.

export async function sharedWorld(tx: Tx): Promise<SharedWorld> {
  const { profile_id: actor } = await e2eTeacher(tx);
  const teacher = await teacherRow(tx, { rate45: 70 });
  const [first, added] = [await childRow(tx, { teacher }), await childRow(tx)];
  const firstPackage = await packageRow(tx, { child: first, startsIn: -30, total: 8 });
  const addedPackage = await packageRow(tx, { child: added, startsIn: -30, total: 8 });
  const days = [
    await moment(tx, '7 days'),
    await moment(tx, '14 days'),
    await moment(tx, '21 days'),
  ];
  const [weeklyAt = ''] = days;
  const rule = await ruleRow(tx, { teacher, package: '8', weeklyAt });
  await tx`update public.schedule_rules set subscription_id = ${firstPackage} where id = ${rule}`;
  await tx`insert into public.schedule_rule_students (rule_id, student_id) values (${rule}, ${first})`;
  const ids: string[] = [];
  for (const at of days) ids.push(await lessonRow(tx, { teacher, rule, at, children: [first] }));
  const [a = '', b = '', c = ''] = ids;
  const packages = { firstPackage, addedPackage };
  return { actor, teacher, first, added, ...packages, rule, lessons: [a, b, c] };
}

/** The lesson as a screen shows it now. */
async function seenOf(
  tx: Tx,
  ask: Required<Pick<PlaceAsk, 'action' | 'scope' | 'lesson' | 'student'>>,
) {
  const [row] = await tx<{ seen: PlaceSeen }[]>`select jsonb_build_object(
      'starts_at', date_trunc('milliseconds', l.starts_at),
      'ends_at', date_trunc('milliseconds', l.ends_at),
      'teacher_id', l.teacher_id, 'rule_id', l.rule_id,
      'student_ids', (select coalesce(jsonb_agg(ls.student_id), '[]') from public.lesson_students ls
                       where ls.lesson_id = l.id),
      'lessons', (select count(*) from public.lesson_place_targets(
                    l.id, ${ask.student}, ${ask.scope}, ${ask.action}))) as seen
    from public.lessons l where l.id = ${ask.lesson}`;
  if (!row) throw new Error('lesson not seen');
  return row.seen;
}

/** One lesson, the added student, on the package: what an ask leaves out. */
const asked = (w: SharedWorld, ask: PlaceAsk) => ({
  ...{ action: 'add' as const, scope: 'one' as const, lesson: w.lessons[0], student: w.added },
  ...{ counted: true, requestId: randomUUID(), seen: {}, messages: [] },
  ...ask,
});

interface PlaceAnswer {
  lessons: string[];
  replayed: boolean;
}

export async function place(tx: Tx, w: SharedWorld, ask: PlaceAsk = {}): Promise<PlaceAnswer> {
  const a = asked(w, ask);
  const p = {
    ...{ action: a.action, scope: a.scope, lesson_id: a.lesson, student_id: a.student },
    ...{ actor: w.actor, client_request_id: a.requestId },
    counted: a.action === 'add' ? a.counted : null,
    messages: a.messages.map((m) => ({ ...m, template_params: {} })),
    expected: { ...(await seenOf(tx, a)), ...a.seen },
  };
  const [row] = await tx<{ r: PlaceAnswer }[]>`select
    public.change_lesson_students(${tx.json(p)}) as r`;
  if (!row) throw new Error('change_lesson_students returned nothing');
  return row.r;
}

/** 'ok', or the code it was refused with. */
export const refused = async (tx: Tx, w: SharedWorld, ask: PlaceAsk = {}): Promise<string> =>
  (await outcome(tx, (sp) => place(sp, w, ask))).replace('P0001 ', '');

/** The children on each of these lessons, in the order asked. */
export async function onLessons(tx: Tx, lessons: readonly string[]): Promise<string[][]> {
  const rows = await tx<{ lesson: string; child: string }[]>`select lesson_id as lesson,
    student_id as child from public.lesson_students where lesson_id in ${tx([...lessons])}`;
  const on = (id: string) => rows.filter((r) => r.lesson === id).map((r) => r.child);
  return lessons.map((id) => on(id).sort());
}

export async function onRule(tx: Tx, rule: string): Promise<string[]> {
  const rows = await tx<{ child: string }[]>`select student_id as child
    from public.schedule_rule_students where rule_id = ${rule}`;
  return rows.map((r) => r.child).sort();
}

/** The horizon job's write: one more lesson of the rule, `days` ahead; its id. */
export async function generated(tx: Tx, rule: string, days: number): Promise<string | undefined> {
  const at = await moment(tx, `${String(days)} days`);
  const [row] = await tx<{ id: string }[]>`select g.id from public.generate_rule_lessons(${rule},
    jsonb_build_array(jsonb_build_object('starts_at', ${at}::text::timestamptz,
      'ends_at', ${at}::text::timestamptz + interval '45 minutes')), null) g`;
  return row?.id;
}

/** Whether the child's place counts, and whether the lesson uses the package now. */
export async function moneyOf(tx: Tx, lesson: string, child: string) {
  const [row] = await tx<{ counted: boolean; chargeable: boolean }[]>`select counted, chargeable
    from public.lesson_students where lesson_id = ${lesson} and student_id = ${child}`;
  return row;
}
