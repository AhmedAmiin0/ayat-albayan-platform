import type { fakeDb } from './fake-db';

/** Whether a read of `table` keeps only lessons counted on the package (onPackage). */
export function seatsLeftOut(
  { calls }: Pick<ReturnType<typeof fakeDb>, 'calls'>,
  table: string,
  lesson = '',
): boolean {
  const args = calls.filter((c) => c.table === table).map((c) => JSON.stringify(c.args));
  const embed = args.some((a) => a.includes('package_rule:schedule_rules!lessons_rule_id_fkey()'));
  const mark = args.includes(JSON.stringify([`${lesson}package_rule.counted_on`, 'package']));
  return embed && mark && args.some((a) => a.includes('rule_id.is.null,package_rule.not.is.null'));
}
