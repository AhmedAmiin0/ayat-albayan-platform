import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { ownStaff, staff, teacher } from '../../support/people/hr';
import { kindOf, openContract, paper } from '../../support/people/hr-papers';
import { asApi, endedOn, namesOf, timeOff } from '../../support/people/hr-records';

// Which day it is for the staff list (docs/81-hr.md §5, §6): the academy's zone for the last day of
// work, the teacher's own for a day off. Rolled back.

const DAY = '2026-12-22';
/** 23:30 on the last day in Riyadh, then half past midnight there and still that day in UTC. */
const LATE = '2026-12-22T20:30:00Z';
const NEXT = '2026-12-22T21:30:00Z';

interface Facts {
  member_id: string;
  owner: { is_teacher: boolean; lives_abroad: boolean | null; ended_on: string | null };
  papers: { accepted_at: string | null }[];
  contracts: { id: string; until_day: string | null }[];
  /** The kind of each replaced paper. */
  replaced: string[];
}

interface FactsAsk {
  ids: string[] | null;
  now: string;
  /** Without ids: everybody who has left instead of everybody working. */
  left?: boolean;
}

const factsOf = (tx: Tx, { ids, now, left = false }: FactsAsk): Promise<Facts[]> =>
  asApi(tx, async () => {
    const [row] = await tx<{ facts: Facts[] }[]>`select public.staff_paper_facts(null,
      ${ids === null ? null : tx.array(ids)}::uuid[], ${left}, ${now},
      'Asia/Riyadh') as facts`;
    return row?.facts ?? [];
  });

test.describe('the days of the staff list', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test("somebody works to the end of the last day, by the academy's clock", async () => {
    await rolledBack(async (tx) => {
      const member = await ownStaff(tx, 'آخر يوم');
      await endedOn(tx, { member, day: DAY });
      const seen = (state: 'working' | 'left', now: string) =>
        namesOf(tx, { ids: [member], now, state });
      expect(await seen('working', LATE)).toEqual(['آخر يوم']);
      expect(await seen('left', LATE)).toEqual([]);
      expect(await seen('working', NEXT)).toEqual([]);
      expect(await seen('left', NEXT)).toEqual(['آخر يوم']);
    });
  });

  test("a day off is told by the teacher's own day, and only of somebody working", async () => {
    await rolledBack(async (tx) => {
      const teacherId = await teacher(tx, { name: 'معلمة في إجازة' });
      const member = await staff(tx, { teacher: teacherId });
      await tx`update public.teachers set tz = 'Africa/Cairo' where id = ${teacherId}`;
      await timeOff(tx, {
        teacher: teacherId,
        from: '2026-12-21T22:00:00Z',
        to: '2026-12-22T22:00:00Z',
      });
      const away = (now: string) => namesOf(tx, { ids: [member], now, state: 'away' });
      expect(await away('2026-12-21T21:30:00Z')).toEqual([]);
      expect(await away('2026-12-22T21:30:00Z')).toEqual(['معلمة في إجازة']);
      expect(await away('2026-12-22T22:30:00Z')).toEqual([]);
      await endedOn(tx, { member, day: '2026-12-20' });
      expect(await away('2026-12-22T09:00:00Z')).toEqual([]);
    });
  });

  test('the counts are of the people still working, or of one leader’s', async () => {
    await rolledBack(async (tx) => {
      const count = async (leader: string | null) => {
        const [row] = await asApi(
          tx,
          () => tx<{ working: number; away_today: number }[]>`select working, away_today
            from public.staff_counts(${leader}, ${NEXT}, 'Asia/Riyadh')`,
        );
        return row;
      };
      const head = await ownStaff(tx, 'مسؤولة العدّ');
      await ownStaff(tx, 'يعمل', head);
      await endedOn(tx, { member: await ownStaff(tx, 'انتهى عمله', head), day: DAY });
      expect((await count(null))?.working).toBeGreaterThanOrEqual(2);
      expect(await count(head)).toEqual({ working: 1, away_today: 0 });
    });
  });

  test('the facts of the papers leave out the deleted, and tell the replaced apart', async () => {
    await rolledBack(async (tx) => {
      const member = await ownStaff(tx, 'صاحبة الأوراق');
      const contract = await openContract(tx, member);
      const identity = await kindOf(tx, 'identity');
      const old = await paper(tx, { member, kind: identity });
      const by = await paper(tx, { member, kind: identity });
      const gone = await paper(tx, { member, kind: identity });
      await paper(tx, { member, kind: identity, waiting: true });
      await tx`update public.staff_papers set replaced_by = ${by} where id = ${old}`;
      await tx`update public.staff_papers set deleted_at = now() where id = ${gone}`;
      const [facts] = await factsOf(tx, { ids: [member], now: LATE });
      expect(facts?.owner).toEqual({ is_teacher: false, lives_abroad: null, ended_on: null });
      expect(facts?.contracts).toEqual([{ id: contract, until_day: null }]);
      expect(facts?.papers.map((p) => p.accepted_at === null).toSorted()).toEqual([false, true]);
      expect(facts?.replaced).toEqual([identity]);
    });
  });

  test('the facts are of everybody working or of everybody who has left', async () => {
    await rolledBack(async (tx) => {
      const member = await ownStaff(tx, 'انتهى عمله');
      await endedOn(tx, { member, day: DAY });
      const isAmong = async (now: string, left: boolean) =>
        (await factsOf(tx, { ids: null, now, left })).some((f) => f.member_id === member);
      expect([await isAmong(LATE, false), await isAmong(LATE, true)]).toEqual([true, false]);
      expect([await isAmong(NEXT, false), await isAmong(NEXT, true)]).toEqual([false, true]);
      expect(await factsOf(tx, { ids: [member], now: NEXT })).toHaveLength(1);
    });
  });
});
