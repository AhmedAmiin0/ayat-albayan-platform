import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Tx } from '../../../core/rls';
import type { ChangedName } from './old-text.types';

// The functions a seat rule changed, in the text they had before: read from the migration that
// wrote them last, so the specs hold today's rows against it without a copy that can go stale.

const MIGRATIONS = join(import.meta.dirname, '../../../../../packages/db/supabase/migrations');

const WRITTEN_IN = {
  lesson_students_instant_not_chargeable: '20261001000192_instant_never_chargeable.sql',
  course_pause_window: '20261028000956_course_pause_rpcs.sql',
  teacher_student_ids: '20261001000165_teacher_student_scope.sql',
  channel_teacher_ids: '20261028000800_student_channels.sql',
  teacher_channel_student_ids: '20261029000971_channel_after_subscribe.sql',
  raise_teacher_clash: '20261123000200_teacher_clash_lock.sql',
  v_lesson_sequence: '20261001000071_lessons.sql',
  sync_teacher_earning: '20261005000200_teacher_pay_rule.sql',
  submit_report: '20261001000167_report_program.sql',
} as const satisfies Record<ChangedName, string>;

function textOf(name: ChangedName): string {
  const sql = readFileSync(join(MIGRATIONS, WRITTEN_IN[name]), 'utf8');
  const asFunction = `function public\\.${name}\\([^$]*\\$\\$.*?\\$\\$;`;
  const asView = `view public\\.${name} [^;]*;`;
  const [text] =
    new RegExp(`create (?:or replace )?(?:${asFunction}|${asView})`, 's').exec(sql) ?? [];
  if (!text) throw new Error(`${name} is not in ${WRITTEN_IN[name]}`);
  return text;
}

/** Writes the text of before beside the one of now, as `public.old_<name>`. */
export async function keepOld(tx: Tx, name: ChangedName): Promise<void> {
  await tx.unsafe(textOf(name).replace(`public.${name}`, `public.old_${name}`));
}
