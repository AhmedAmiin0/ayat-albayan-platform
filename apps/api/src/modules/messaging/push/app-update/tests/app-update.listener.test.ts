import type { AppSide } from '@ab/catalog';
import { describe, expect, it, vi } from 'vitest';
import { EventListeners } from '@/common/infra/domain-events';
import type { PushService } from '@/common/push/push.service';
import { AppUpdateListener } from '@/modules/messaging/push/app-update/app-update.listener';
import type { AppUpdateRepo } from '@/modules/messaging/push/app-update/app-update.repo';

const event = (side: AppSide, minBuild: number) => ({
  id: '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b',
  occurred_at: '2026-12-19T10:00:00.000Z',
  kind: 'app.min_build_raised' as const,
  payload: { side, min_build: minBuild },
});

function boot(holders: () => Promise<string[]>) {
  const listeners = new EventListeners();
  const deviceHolders = vi.fn(holders);
  const notifyProfiles = vi.fn<PushService['notifyProfiles']>(async () => undefined);
  new AppUpdateListener(
    listeners,
    { deviceHolders } as unknown as AppUpdateRepo,
    { notifyProfiles } as unknown as PushService,
  ).onModuleInit();
  const raised = listeners.handlers()['app.min_build_raised'];
  return { raised, deviceHolders, notifyProfiles };
}

describe('AppUpdateListener', () => {
  it('staff: every staff phone holder, phones only, keyed by side and build', async () => {
    const s = boot(async () => ['a1', 't1']);
    await s.raised(event('staff', 42));
    expect(s.deviceHolders).toHaveBeenCalledWith('staff');
    expect(s.notifyProfiles).toHaveBeenCalledExactlyOnceWith({
      kind: 'app_update_required',
      profileIds: ['a1', 't1'],
      subject: 'staff:42',
      vars: {},
      appOnly: true,
    });
  });

  it('family: the family app kind to the guardians and students holding it', async () => {
    const s = boot(async () => ['g1', 's1']);
    await s.raised(event('family', 7));
    expect(s.deviceHolders).toHaveBeenCalledWith('family');
    expect(s.notifyProfiles).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ kind: 'family_app_update', subject: 'family:7', appOnly: true }),
    );
  });

  it('many holders: one call for all of them (PushService chunks its own reads)', async () => {
    const ids = Array.from({ length: 250 }, (_, i) => `p${i}`);
    const s = boot(async () => ids);
    await s.raised(event('family', 8));
    expect(s.notifyProfiles).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ profileIds: ids, subject: 'family:8' }),
    );
  });

  it('no phone on that side: no push', async () => {
    const s = boot(async () => []);
    await s.raised(event('staff', 3));
    expect(s.notifyProfiles).not.toHaveBeenCalled();
  });

  it('never throws: a failed read sends nothing and the delivery still ends', async () => {
    const s = boot(() => Promise.reject(new Error('down')));
    await expect(s.raised(event('staff', 9))).resolves.toBeUndefined();
    expect(s.notifyProfiles).not.toHaveBeenCalled();
  });

  it('never throws when the push itself fails', async () => {
    const s = boot(async () => ['a1']);
    s.notifyProfiles.mockRejectedValueOnce(new Error('push down'));
    await expect(s.raised(event('staff', 10))).resolves.toBeUndefined();
  });
});
