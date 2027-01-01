import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import { siblingRow } from '../../../support/teaching/lesson-rows';
import {
  generated,
  onLessons,
  onRule,
  place,
  refusalOf,
  reportRow,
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
      await place(tx, w, { ...LEAVE, student: w.first });
      // The added student is alone now, and the refusal names that lesson.
      const last = await refusalOf(tx, (sp) => place(sp, w, LEAVE));
      const [alone] = await tx<{ at: Date }[]>`select starts_at as at from public.lessons
        where id = ${w.lessons[0]}`;
      expect(last.code).toBe('last_student');
      expect(Date.parse(last.detail.starts_at ?? '')).toBe(alone?.at.getTime());
      expect(await onLessons(tx, w.lessons)).toEqual([[w.added], [w.first], [w.first]]);
    });
  });

  test('never from a lesson with a report', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w);
      const report = { lesson: w.lessons[0], student: w.added };
      await reportRow(tx, w, { ...report, status: 'submitted' });
      expect(await refused(tx, w, LEAVE)).toBe('lesson_has_report');
      // The form opened early stores an empty draft, which goes with the place.
      await tx`delete from public.lesson_reports where lesson_id = ${report.lesson}`;
      await reportRow(tx, w, { ...report, status: 'draft' });
      expect(await refused(tx, w, LEAVE)).toBe('ok');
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

  test('the student whose package carries the rule never leaves the rest', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      const first = { ...LEAVE, student: w.first } as const;
      expect(await refused(tx, w, { ...first, scope: 'remaining' })).toBe('course_owner');
      expect(await onRule(tx, w.rule)).toEqual([w.first, w.added].sort());
      expect(await refused(tx, w, first)).toBe('ok');
    });
  });

  test('on a rule without a package anybody leaves but the last one', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      await tx`update public.schedule_rules set subscription_id = null where id = ${w.rule}`;
      await place(tx, w, { ...LEAVE, student: w.first, scope: 'remaining' });
      expect(await onLessons(tx, w.lessons)).toEqual([[w.added], [w.added], [w.added]]);
      expect(await onRule(tx, w.rule)).toEqual([w.added]);
      expect(await onLessons(tx, [(await generated(tx, w.rule, 28)) ?? ''])).toEqual([[w.added]]);
      await place(tx, w, { student: w.first, lesson: w.lessons[1] });
      // Not «cancel the lesson they are alone on»: the rule would make one after another.
      for (const lesson of w.lessons)
        expect(await refused(tx, w, { ...LEAVE, lesson, scope: 'remaining' })).toBe('last_of_rule');
    });
  });

  test('a brother or sister stays: only the link of the one who left is not sent', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const sister = await siblingRow(tx, w.first);
      await place(tx, w, { student: sister });
      const [lesson] = w.lessons;
      const linkOf = (child: string) => tx`insert into public.messages (direction, phone_e164,
          guardian_id, lesson_id, template_key, template_params, status, dedup_key)
        select 'outbound', g.phone_e164, g.id, ${lesson}, 'lesson_join_link', '{}', 'queued',
               'lesson_reminder:' || ${lesson}::text || ':' || s.id || ':room'
          from public.students s join public.guardians g on g.id = s.guardian_id
         where s.id = ${child}`;
      await linkOf(w.first);
      await linkOf(sister);
      await place(tx, w, { ...LEAVE, student: sister });
      const left = await tx<{ child: string }[]>`select split_part(dedup_key, ':', 3) as child
        from public.messages where lesson_id = ${lesson}`;
      expect(left.map((r) => r.child)).toEqual([w.first]);
    });
  });
});
