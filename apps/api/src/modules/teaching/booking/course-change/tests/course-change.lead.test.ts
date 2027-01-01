import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  aFit,
  aStudentFile,
  REFUSED,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { FitWorld } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { leadFirst } from '@/modules/teaching/booking/course-change/course-change.lead';
import {
  ADMIN,
  BODY,
  RULE_A,
  S1,
  setup,
} from '@/modules/teaching/booking/course-change/tests/course-change.fakes';

/** His rule was ended by a change of teacher, and the nightly job has not closed it yet. */
const HIS = { ...RULE_A, id: 'his', teacher_id: 'man', ends_on: '2026-10-17' };
const HERS = { ...RULE_A, id: 'hers', teacher_id: 'woman', starts_on: '2026-10-18' };
const HERS_TOO = { ...HERS, id: 'hers-2', byday: [3], first_rule_id: 'hers' };

const ids = (rules: readonly { id: string }[]) => rules.map((r) => r.id);

describe('which rule of a course leads a change of its days', () => {
  it('the first one of the days that run last, and the others keep their order', () => {
    expect(ids(leadFirst([HIS, HERS_TOO, HERS]))).toEqual(['hers', 'his', 'hers-2']);
  });

  it('a rule without a last day runs longest and leads, as on the page', () => {
    const open = { ...HIS, ends_on: null };
    expect(ids(leadFirst([open]))).toEqual(['his']);
    expect(ids(leadFirst([HERS, open]))).toEqual(['his', 'hers']);
  });

  it('a rule that ended before its first day never leads the days that are held', () => {
    const neverRan = { ...HIS, starts_on: '2026-12-02', ends_on: '2026-12-01' };
    expect(ids(leadFirst([neverRan, HERS]))).toEqual(['hers', 'his']);
  });

  it('no rule: nothing leads', () => {
    expect(leadFirst([])).toEqual([]);
  });
});

describe('new days of a girl’s course after a change of teacher (R-OPEN-01)', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-18T08:00:00Z') }));
  afterEach(() => vi.useRealTimers());

  const world = (over: Partial<FitWorld> = {}) =>
    aFit({
      teachers: { man: 'male', woman: 'female' },
      students: [aStudentFile({ id: S1, teacher_id: 'woman' })],
      ...over,
    });

  it('stay with the woman the page shows, not with the man of the oldest rule', async () => {
    const t = setup({ rules: [HIS, HERS, HERS_TOO], fit: world() });
    await t.service.check(BODY, ADMIN);
    expect(t.deps.checker.check).toHaveBeenCalledWith(
      expect.objectContaining({ teacherId: 'woman' }),
    );
    await t.service.change(BODY, ADMIN);
    const { payload } = t.writer.apply.mock.calls[0]?.[0] ?? {};
    expect(payload).toMatchObject({
      new_rules: [{ teacher_id: 'woman' }, { teacher_id: 'woman' }],
      audit: { after: { teacher: { from: 'woman', to: 'woman' } } },
    });
  });

  it('are refused for a man who no longer teaches her, though nobody named a teacher', async () => {
    const t = setup({ rules: [HIS], fit: world() });
    await expect(t.service.check(BODY, ADMIN)).rejects.toMatchObject(REFUSED);
    await expect(t.service.change(BODY, ADMIN)).rejects.toMatchObject(REFUSED);
    expect(t.writer.apply).not.toHaveBeenCalled();
  });

  it('go on with a man who still teaches her', async () => {
    const fit = world({ planned: { [S1]: ['man'] } });
    const t = setup({ rules: [{ ...HIS, ends_on: '2026-11-10' }], fit });
    await expect(t.service.change(BODY, ADMIN)).resolves.toBeDefined();
  });
});
