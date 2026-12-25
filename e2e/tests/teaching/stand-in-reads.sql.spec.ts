import { expect, test } from '@playwright/test';
import { family, rolledBack } from '../../support/core/rls';
import { BASE, HOUR } from '../../support/edit-time';
import { teacher } from '../../support/people/hr';
import { lessonAt } from '../../support/teaching/stand-in';

// taught_teachers and who may call the functions of the cover list (docs/81-hr.md §5.5). Rolled
// back; database only.

const FUNCTIONS = [
  'leaves_with_open_lessons(uuid)',
  'taught_teachers(uuid[])',
  'keep_lesson_in_leave(uuid, uuid, uuid, timestamptz)',
];

test.describe('the reads behind a stand-in', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('taught before means a held lesson with that student', async () => {
    await rolledBack(async (tx) => {
      const taught = await teacher(tx, { name: 'درّستها من قبل' });
      const never = await teacher(tx, { name: 'لم تدرّسها' });
      const student = await family(tx, { phone: '+966500000983', teacherId: never });
      const other = await family(tx, { phone: '+966500000984', teacherId: never });
      const attend = async (lesson: string, id: string) =>
        tx`insert into public.lesson_students (lesson_id, student_id) values (${lesson}, ${id})`;
      const at = (hours: number) => BASE - 400 * 24 * HOUR + hours * HOUR;
      const held = { teacher: taught, status: 'completed' } as const;
      await attend(await lessonAt(tx, { ...held, at: at(0) }), student);
      await attend(await lessonAt(tx, { ...held, status: 'late', at: at(1) }), student);
      const cancelled = { teacher: never, status: 'cancelled_by_admin' } as const;
      await attend(await lessonAt(tx, { ...cancelled, at: at(2) }), student);
      await attend(await lessonAt(tx, { teacher: never, at: BASE }), other);
      const rows = await tx`select student_id, to_json(teacher_ids) as teachers
        from public.taught_teachers(array[${student}, ${other}]::uuid[])`;
      expect([...rows]).toEqual([{ student_id: student, teachers: [taught] }]);
    });
  });

  test('only the server may call them', async () => {
    await rolledBack(async (tx) => {
      for (const name of FUNCTIONS.map((fn) => `public.${fn}`)) {
        const [may] = await tx<Record<string, boolean>[]>`select
          has_function_privilege('anon', ${name}::text, 'execute') as anon,
          has_function_privilege('authenticated', ${name}::text, 'execute') as authenticated,
          has_function_privilege('service_role', ${name}::text, 'execute') as server`;
        expect(may, name).toEqual({ anon: false, authenticated: false, server: true });
      }
    });
  });
});
