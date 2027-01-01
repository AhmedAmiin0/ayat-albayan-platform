import type { Tx } from '../../core/rls';
import {
  childRow,
  lessonRow,
  type LessonRow,
  lessonStatuses,
  moment,
  ruleRow,
  teacherRow,
} from '../lesson-rows';
import type { PlainWorld } from './plain-world.types';

// Lessons as the academy has them while there is no group: every status and kind, behind, running
// and ahead, for one child and for two.

type Plan = Omit<LessonRow, 'teacher' | 'children'>;
type Kind = Pick<Plan, 'rule' | 'instant'>;

const OPEN = ['scheduled', 'confirmed'];
/** Either side of the days a lesson keeps a child's file open for its teacher. */
const FILE_DAYS = ['-89 days', '-91 days'];

async function kindsOf(tx: Tx, teacher: string): Promise<Kind[]> {
  const course = await ruleRow(tx, { teacher, package: '8' });
  const trial = await ruleRow(tx, { teacher, package: 'trial' });
  return [{}, { rule: course }, { rule: trial }, { instant: true }];
}

/** One lesson of each kind in each status, a day apart, so no rule has two on one day. */
const daily = (statuses: string[], kinds: Kind[], sign: '-' | '+'): Plan[] =>
  statuses
    .flatMap((status) => kinds.map((kind) => ({ ...kind, status })))
    .map((plan, i) => ({ ...plan, at: `${sign}${i + 2} days` }));

export async function plainWorld(tx: Tx): Promise<PlainWorld> {
  const teacher = await teacherRow(tx, { rate45: 70 });
  const assigned = await teacherRow(tx);
  const [child, second] = [
    await childRow(tx, { teacher: assigned }),
    await childRow(tx, { teacher: assigned }),
  ];
  const write = async ({ at, ...plan }: Plan, children: string[]) =>
    lessonRow(tx, { ...plan, teacher, children, at: await moment(tx, at) });
  const kinds = await kindsOf(tx, teacher);
  const running = kinds.map((kind) => ({ ...kind, status: 'confirmed', at: '-10 minutes' }));
  const plans = [
    ...daily(await lessonStatuses(tx), kinds, '-'),
    ...running,
    ...daily(OPEN, kinds, '+'),
  ];
  for (const [i, plan] of plans.entries())
    await write(plan, i % 3 === 0 ? [child, second] : [child]);
  for (const at of FILE_DAYS)
    await write({ at, status: 'completed' }, [await childRow(tx, { teacher: assigned })]);
  return { teacher, child };
}
