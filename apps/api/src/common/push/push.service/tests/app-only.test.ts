import { describe, expect, it } from 'vitest';
import { fakeExpo, fakePushDb, fakeWeb, flushPushes, pushService } from '@/common/push/push.fakes';

// An app update notice (app.min_build_raised): the bell row and the phones, never a browser.

const T = (id: string) => `ExponentPushToken[${id}]`;
const PROFILES = [
  { id: 't1', role: 'teacher', push_tokens: [T('t1')] },
  { id: 'g1', role: 'guardian', push_tokens: [T('g1')] },
  { id: 'kid', role: 'student', push_tokens: [T('kid')] },
];
const IDS = PROFILES.map((p) => p.id);

type Kind = 'app_update_required' | 'family_app_update';

async function told(kind: Kind, appOnly = false) {
  const { db, writes } = fakePushDb(PROFILES);
  const { transport, devices } = fakeExpo();
  const { web, send } = fakeWeb();
  const target = { kind, subject: 'staff:42', vars: {}, profileIds: IDS };
  await pushService(db, { transport, web }).notifyProfiles({ ...target, appOnly });
  await flushPushes();
  const rows = writes
    .filter((w) => w.op === 'upsert')
    .map((w) => (w.value as { profile_id: string }).profile_id);
  return { rows, pushed: devices(), send };
}

describe('PushService appOnly', () => {
  it('staff: the bell row and the app push, no browser push', async () => {
    const { rows, pushed, send } = await told('app_update_required', true);
    expect(rows).toEqual(['t1']);
    expect(pushed).toEqual([T('t1')]);
    expect(send).not.toHaveBeenCalled();
  });

  it('without appOnly the same event also reaches the browser', async () => {
    const { send } = await told('app_update_required');
    expect(send).toHaveBeenCalledWith('t1', expect.anything());
  });

  it('family: the guardian and a child student, never staff, no browser push', async () => {
    const { rows, pushed, send } = await told('family_app_update', true);
    expect(rows).toEqual(['g1', 'kid']);
    expect(pushed).toEqual([T('g1'), T('kid')]);
    expect(send).not.toHaveBeenCalled();
  });
});
