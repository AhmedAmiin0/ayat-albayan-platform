import { describe, expect, it, vi } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { AppUpdateRepo } from '@/modules/messaging/push/app-update/app-update.repo';

interface Binding {
  profile_id: string;
}

/** push_device_sessions select → in → is → order → range; records every step. */
function fakeDb(result: { data: Binding[] | null; error: { message: string } | null }) {
  const calls: unknown[][] = [];
  const step =
    (name: string) =>
    (...args: unknown[]): unknown => {
      calls.push([name, ...args]);
      return chain;
    };
  const range = vi.fn(async (...args: unknown[]) => {
    calls.push(['range', ...args]);
    return result;
  });
  const chain = {
    select: step('select'),
    in: step('in'),
    is: step('is'),
    order: step('order'),
    range,
  };
  const from = vi.fn(() => chain);
  return { db: { from } as unknown as Db, from, calls };
}

const holders = (data: Binding[]) => fakeDb({ data, error: null });

describe('AppUpdateRepo.deviceHolders', () => {
  it('staff: enabled staff profiles with a bound phone, each once', async () => {
    const s = holders([{ profile_id: 'a1' }, { profile_id: 't1' }, { profile_id: 'a1' }]);
    expect(await new AppUpdateRepo(s.db).deviceHolders('staff')).toEqual(['a1', 't1']);
    expect(s.from).toHaveBeenCalledWith('push_device_sessions');
    expect(s.calls).toEqual([
      ['select', 'profile_id, profiles!inner(role, disabled_at)'],
      ['in', 'profiles.role', ['admin', 'teacher', 'assistant', 'sales']],
      ['is', 'profiles.disabled_at', null],
      ['order', 'token'],
      ['range', 0, 999],
    ]);
  });

  it('family: guardians and students only', async () => {
    const s = holders([{ profile_id: 'g1' }]);
    expect(await new AppUpdateRepo(s.db).deviceHolders('family')).toEqual(['g1']);
    expect(s.calls).toContainEqual(['in', 'profiles.role', ['guardian', 'student']]);
  });

  it('no phone bound on that side: nobody', async () => {
    expect(await new AppUpdateRepo(holders([]).db).deviceHolders('family')).toEqual([]);
  });

  it('a failed read throws (the listener logs it)', async () => {
    const s = fakeDb({ data: null, error: { message: 'down' } });
    await expect(new AppUpdateRepo(s.db).deviceHolders('staff')).rejects.toThrow();
  });
});
