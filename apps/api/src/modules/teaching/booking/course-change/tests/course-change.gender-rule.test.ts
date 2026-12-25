import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  aFit,
  aManForAGirl,
  aStudentFile,
  REFUSED,
  WOMAN,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { BODY, S1, setup } from '@/modules/teaching/booking/course-change/course-change.fakes';
import { ROLE_ADMIN } from '@/common/auth/auth.fakes';

const MAN = '00000000-0000-4000-8000-0000000000e2';
const actor = {
  user: { id: ROLE_ADMIN, email: null, role: 'admin' as const },
  role: 'admin' as const,
};
const requestId = '00000000-0000-4000-8000-0000000000aa';

describe('the rest of a course never goes from a woman to a man (R-OPEN)', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-18T08:00:00Z') }));
  afterEach(() => vi.useRealTimers());

  it('refuses the check and the change, and writes nothing', async () => {
    const t = setup({ fit: aManForAGirl(MAN, [S1]) });
    const move = { ...BODY, teacherId: MAN, clientRequestId: requestId };
    await expect(t.service.check(move, actor)).rejects.toMatchObject(REFUSED);
    await expect(t.service.change(move, actor)).rejects.toMatchObject(REFUSED);
    expect(t.writer.apply).not.toHaveBeenCalled();
  });

  it('new times with the same teacher ask nothing, and a retry gets its first answer', async () => {
    const t = setup({ fit: aManForAGirl(MAN, [S1]) });
    await expect(
      t.service.change({ ...BODY, clientRequestId: requestId }, actor),
    ).resolves.toBeDefined();
    const first = { subscriptionId: 'x', ruleIds: [], endsOn: '2026-11-17' };
    t.writer.replay.mockResolvedValue(first);
    const move = { ...BODY, teacherId: MAN, clientRequestId: requestId };
    await expect(t.service.change(move, actor)).resolves.toEqual(first);
  });

  it('asks for all teachers of the days that go on in one check', async () => {
    const fit = aFit({
      teachers: { [WOMAN]: 'female', [MAN]: 'male' },
      students: [aStudentFile({ id: S1 })],
    });
    const { service } = setup({ fit });
    await service.assertTeachers([WOMAN], S1);
    await expect(service.assertTeachers([WOMAN, MAN], S1)).rejects.toMatchObject(REFUSED);
  });

  it('says how the teachers of a girl are listed', async () => {
    const { service } = setup({ fit: aManForAGirl(MAN, [S1]) });
    expect(await service.girlList(S1)).toBe('women_only');
    expect(await service.girlList('nobody')).toBeNull();
  });
});
