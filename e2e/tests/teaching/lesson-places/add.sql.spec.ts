import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import { packageBalance } from '../../../support/teaching/lesson-rows';
import {
  generated,
  onLessons,
  onRule,
  place,
  refused,
  sharedWorld,
} from '../../../support/teaching/lesson-places';

// R-SCH-13, migration 20261230000110: a student is put on a lesson that is booked already.

test.describe('a student joins a booked lesson', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('this lesson only: the others, the rule and every time stay as they are', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const times = () => tx`select id, starts_at, ends_at, teacher_id, status from public.lessons
        where rule_id = ${w.rule} order by starts_at`;
      const before = await times();
      const [a, b, c] = w.lessons;
      expect(await place(tx, w, { lesson: b })).toEqual({ lessons: [b], replayed: false });
      const both = [w.first, w.added].sort();
      expect(await onLessons(tx, [a, b, c])).toEqual([[w.first], both, [w.first]]);
      expect(await onRule(tx, w.rule)).toEqual([w.first]);
      expect(await times()).toEqual(before);
    });
  });

  test('all the remaining ones: from this lesson on, and those made later', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const [a, b, c] = w.lessons;
      const both = [w.first, w.added].sort();
      const { lessons } = await place(tx, w, { lesson: b, scope: 'remaining' });
      expect(lessons).toEqual([b, c]);
      const later = await generated(tx, w.rule, 28);
      expect(await onLessons(tx, [a, b, c, later ?? ''])).toEqual([[w.first], both, both, both]);
      expect(await onRule(tx, w.rule)).toEqual(both);
    });
  });

  test("it counts on the added student's package; the first one's does not change", async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const before = await packageBalance(tx, w.firstPackage);
      await place(tx, w, { scope: 'remaining' });
      await tx`update public.lessons set starts_at = now() - interval '2 hours',
        ends_at = now() - interval '1 hour', status = 'completed' where id = ${w.lessons[0]}`;
      expect((await packageBalance(tx, w.addedPackage))?.used).toBe(1);
      expect((await packageBalance(tx, w.firstPackage))?.used).toBe((before?.used ?? 0) + 1);
      const [row] =
        await tx`select subscription_id from public.schedule_rules where id = ${w.rule}`;
      expect(row).toEqual({ subscription_id: w.firstPackage });
    });
  });

  test('the same request again changes nothing; with other choices it is refused', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const requestId = 'aaaaaaaa-0000-4000-8000-000000000001';
      const first = await place(tx, w, { requestId });
      expect(await place(tx, w, { requestId })).toEqual({ ...first, replayed: true });
      expect(await refused(tx, w, { requestId, counted: false })).toBe('request_reused');
      const [log] = await tx<{ n: number }[]>`select count(*)::int as n from public.audit_log
        where entity = 'lessons' and entity_id = ${w.lessons[0]} and action = 'student_add'
          and actor_id = ${w.actor}`;
      expect(log?.n).toBe(1);
    });
  });

  test('only the added family is told, once, for the first of its lessons', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const requestId = 'aaaaaaaa-0000-4000-8000-000000000002';
      const [to] = await tx<{ guardian_id: string; phone_e164: string }[]>`select s.guardian_id,
        g.phone_e164 from public.students s join public.guardians g on g.id = s.guardian_id
        where s.id = ${w.added}`;
      const message = { guardian_id: to?.guardian_id ?? '', phone_e164: to?.phone_e164 ?? '' };
      const messages = [{ ...message, template_key: 'booking_confirmation' }];
      for (let i = 0; i < 2; i += 1)
        await place(tx, w, { scope: 'remaining', requestId, messages });
      const sent = await tx`select guardian_id, lesson_id, status from public.messages
        where lesson_id in ${tx([...w.lessons])}`;
      expect([...sent]).toEqual([
        { guardian_id: message.guardian_id, lesson_id: w.lessons[0], status: 'queued' },
      ]);
    });
  });
});
