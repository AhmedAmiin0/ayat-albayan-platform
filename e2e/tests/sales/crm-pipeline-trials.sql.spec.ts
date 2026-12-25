import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { guardian, lead } from '../../support/messaging/crm-contacts/rows';
import { child, lessonAt, teacherId } from '../../support/sales/crm-pipeline/rows';

// docs/77-crm-pipeline-plan «Finding the trial» (migration 20261230000100): lead → its guardian,
// else guardian_phones by the lead's phone → students → trial-shaped lessons only; a lead in
// «converted» is skipped; a viewer without pipeline.read gets nothing. Rolled back; database only.

const LEAD = '+966500006401';
const TEACHER = '+966500006402';

async function trialsOf(tx: Tx, input: { viewer: string; leads: string[] }) {
  return tx<{ lesson_id: string; status: string }[]>`select lesson_id, status::text
    from public.crm_pipeline_trials(${input.viewer}::uuid, ${input.leads}::uuid[])`;
}

test.describe('crm pipeline trials (20261230000100)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('finds a trial booked without the lead, through the guardian phones', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const id = await lead(tx, { phone: LEAD });
      const g = await guardian(tx, { phone: LEAD, name: 'ولي أمر التجربة' });
      const s = await child(tx, { guardian: g, teacher: await teacherId(tx, TEACHER) });
      const trial = await lessonAt(tx, {
        teacher: await teacherIdOf(tx),
        student: s,
        hoursFromNow: 24,
      });
      await lessonAt(tx, {
        teacher: await teacherIdOf(tx),
        student: s,
        hoursFromNow: 48,
        trial: false,
      });
      expect((await trialsOf(tx, { viewer: admin, leads: [id] })).map((r) => r.lesson_id)).toEqual([
        trial,
      ]);
    });
  });

  test('skips a converted lead and answers nothing without pipeline.read', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const teacher = await userId(tx, USERS.teacher.email);
      const id = await lead(tx, { phone: LEAD });
      const g = await guardian(tx, { phone: LEAD, name: 'ولي أمر التجربة' });
      const s = await child(tx, { guardian: g, teacher: await teacherId(tx, TEACHER) });
      await lessonAt(tx, { teacher: await teacherIdOf(tx), student: s, hoursFromNow: 24 });
      expect(await trialsOf(tx, { viewer: teacher, leads: [id] })).toEqual([]);
      await tx`update public.leads set status = 'converted' where id = ${id}`;
      expect(await trialsOf(tx, { viewer: admin, leads: [id] })).toEqual([]);
    });
  });
});

async function teacherIdOf(tx: Tx): Promise<string> {
  const [t] = await tx<{ id: string }[]>`select id from public.teachers
    where phone_e164 = ${TEACHER}`;
  if (!t) throw new Error('teacher missing');
  return t.id;
}
