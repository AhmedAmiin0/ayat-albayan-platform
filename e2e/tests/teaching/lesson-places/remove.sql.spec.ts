import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import {
  generated,
  onLessons,
  onRule,
  place,
  refused,
  sharedWorld,
} from '../../../support/teaching/lesson-places';

// R-SCH-13: a student leaves one lesson, or it and the rest of its weekly rule.

const LEAVE = { action: 'remove' } as const;

test.describe('a student leaves a lesson', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('this lesson only, then all the remaining ones', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const both = [w.first, w.added].sort();
      await place(tx, w, { scope: 'remaining' });
      await place(tx, w, LEAVE);
      expect(await onLessons(tx, w.lessons)).toEqual([[w.first], both, both]);
      expect(await onRule(tx, w.rule)).toEqual(both);
      await place(tx, w, { ...LEAVE, lesson: w.lessons[1], scope: 'remaining' });
      expect(await onLessons(tx, w.lessons)).toEqual([[w.first], [w.first], [w.first]]);
      expect(await onRule(tx, w.rule)).toEqual([w.first]);
    });
  });

  test('never the last student, nor one who is not on it', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      expect(await refused(tx, w, { ...LEAVE, student: w.first })).toBe('last_student');
      expect(await refused(tx, w, LEAVE)).toBe('not_on_lesson');
      await place(tx, w);
      // The first student is alone on the later ones.
      const first = { ...LEAVE, student: w.first, scope: 'remaining' } as const;
      expect(await refused(tx, w, first)).toBe('last_student');
      expect(await onLessons(tx, w.lessons)).toEqual([
        [w.first, w.added].sort(),
        [w.first],
        [w.first],
      ]);
    });
  });

  test('never from a lesson with a report', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w);
      await tx`insert into public.lesson_reports (lesson_id, student_id, teacher_id)
        values (${w.lessons[0]}, ${w.added}, ${w.teacher})`;
      expect(await refused(tx, w, LEAVE)).toBe('lesson_has_report');
    });
  });

  test('what waits for the family of the student who left does not go out', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w);
      await tx`insert into public.messages (direction, phone_e164, guardian_id, lesson_id, template_key,
          template_params, status, dedup_key)
        select 'outbound', g.phone_e164, g.id, ${w.lessons[0]}, 'lesson_reminder', '{}', 'queued',
               'lesson_reminder:' || ${w.lessons[0]}::text || ':' || g.id
          from public.students s join public.guardians g on g.id = s.guardian_id
         where s.id in ${tx([w.first, w.added])}`;
      await place(tx, w, LEAVE);
      const left = await tx<{ id: string }[]>`select s.id from public.messages m
        join public.students s on s.guardian_id = m.guardian_id where m.lesson_id = ${w.lessons[0]}`;
      expect(left.map((r) => r.id)).toEqual([w.first]);
    });
  });

  test('the one whose package carries the rule: it ends with the package, a copy goes on', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const [a, b, c] = w.lessons;
      await place(tx, w, { scope: 'remaining' });
      // A day the office cancelled stays cancelled on the copy.
      await tx`update public.lessons set status = 'cancelled_by_admin' where id = ${c}`;
      const first = { ...LEAVE, student: w.first, scope: 'remaining', lesson: b } as const;
      expect((await place(tx, w, first)).lessons).toEqual([b]);
      const both = [w.first, w.added].sort();
      expect(await onLessons(tx, [a, b])).toEqual([both, [w.added]]);
      const rules = await tx<
        { id: string; package: string | null; ends: boolean }[]
      >`select distinct
          r.id, r.subscription_id as package, r.ends_on is not null as ends
        from public.schedule_rules r where r.teacher_id = ${w.teacher}`;
      const [old, copy] = [
        rules.find((r) => r.id === w.rule),
        rules.find((r) => r.id !== w.rule) ?? { id: w.rule, package: 'no copy', ends: true },
      ];
      expect(old).toMatchObject({ package: w.firstPackage, ends: true });
      expect(copy).toMatchObject({ package: null, ends: false });
      expect(await onRule(tx, copy.id)).toEqual([w.added]);
      expect(await generated(tx, copy.id, 21)).toBeUndefined();
      const next = await generated(tx, copy.id, 28);
      expect(await onLessons(tx, [next ?? ''])).toEqual([[w.added]]);
    });
  });
});
