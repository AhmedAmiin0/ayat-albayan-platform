import type { Permission } from '@ab/catalog';
import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { readerOf } from '@/common/settings/settings.fakes';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { HrSettings } from '@/modules/platform/hr-gate/hr.settings';
import type { TeachersRepo } from '@/modules/people/teachers';
import { TimeOffReasons } from '@/modules/people/teachers/availability/reasons';

const ROWS = [
  { id: 'o1', teacher_id: 't1', reason: 'سفر' },
  { id: 'o2', teacher_id: 't2', reason: 'موعد' },
];
const [OWN, OTHER] = ['سفر', 'موعد'];

const viewer = (role: AuthUser['role'], ...permissions: Permission[]): AuthUser => ({
  id: 'p1',
  email: null,
  role,
  permissions,
});

function rig(on = true) {
  const gate = new HrPartGate(readerOf(HrSettings, { hr_leave_lessons_enabled: on }));
  const asked = vi.spyOn(gate, 'on');
  const idByProfile = vi.fn(async () => 't1');
  const reasons = new TimeOffReasons(gate, { idByProfile } as unknown as TeachersRepo);
  const read = async (who: AuthUser) => (await reasons.readBy(who, ROWS)).map((r) => r.reason);
  return { read, asked, idByProfile };
}

describe('TimeOffReasons: who reads the reason typed for days off (docs/81 §5.11)', () => {
  it.each([
    ['the office', viewer('admin', 'availability.read', 'availability.write'), [OWN, OTHER]],
    ['an admin who may only look', viewer('admin', 'lessons.read'), [null, null]],
    ['a salesperson', viewer('sales', 'lessons.read'), [null, null]],
    ['somebody without any permission', viewer('assistant'), [null, null]],
    ['a teacher who may write days off', viewer('teacher', 'availability.write'), [OWN, null]],
  ])('%s', async (_who, user, seen) => {
    await expect(rig().read(user)).resolves.toEqual(seen);
  });

  it('the days stay: only the reason goes', async () => {
    const gate = new HrPartGate(readerOf(HrSettings, { hr_leave_lessons_enabled: true }));
    const reasons = new TimeOffReasons(gate, {} as TeachersRepo);
    await expect(reasons.readBy(viewer('sales'), ROWS)).resolves.toEqual([
      { id: 'o1', teacher_id: 't1', reason: null },
      { id: 'o2', teacher_id: 't2', reason: null },
    ]);
  });

  it('the part off: every reason, as before', async () => {
    const { read, idByProfile } = rig(false);
    await expect(read(viewer('sales', 'lessons.read'))).resolves.toEqual([OWN, OTHER]);
    expect(idByProfile).not.toHaveBeenCalled();
  });

  it('for the office nothing is asked', async () => {
    const { read, asked } = rig();
    await read(viewer('admin', 'availability.write'));
    expect(asked).not.toHaveBeenCalled();
  });
});
