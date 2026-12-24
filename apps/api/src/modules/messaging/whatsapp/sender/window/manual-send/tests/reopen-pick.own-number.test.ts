import { describe, expect, it, vi } from 'vitest';
import { NOW, PHONE, reopenOf } from '@/modules/messaging/whatsapp/sender/window/window.fakes';
import type { WindowSettings } from '@/modules/messaging/whatsapp/sender/window/window.settings';
import type { ReopenLine } from '@/modules/messaging/whatsapp/sender/window/reopen-line';
import { ReopenPick } from '@/modules/messaging/whatsapp/sender/window/manual-send/reopen-pick';
import type { ReopenPickRepo } from '@/modules/messaging/whatsapp/sender/window/manual-send/reopen-pick.repo';

// A staff-picked reopen leaves from the number the closed chat was on (ReopenLine; null: chat).

const TEMPLATE = { key: 'free_trial_invite', meta_name: 'free_trial_invite', language: 'ar' };
const at = {
  phone: PHONE,
  line: 'chat' as const,
  now: NOW,
  by: { actorId: 'me', key: 'free_trial_invite' },
  template: TEMPLATE,
  teacher: false,
};

function pick(rows: unknown[] = [], moved: unknown = { line: 'notifications' }) {
  const from = vi.fn(async () => moved);
  const p = new ReopenPick(
    { since: vi.fn(async () => rows) } as unknown as ReopenPickRepo,
    { read: vi.fn() } as unknown as WindowSettings,
    { from } as unknown as ReopenLine,
  );
  return { p, from };
}

describe('ReopenPick.stamp: the number the reopen leaves from', () => {
  it("a new reopen: ReopenLine's answer rides on the stamp", async () => {
    const f = pick();
    await expect(f.p.stamp(at)).resolves.toMatchObject({ from: { line: 'notifications' } });
    expect(f.from).toHaveBeenCalledWith({ phone: PHONE, template: TEMPLATE, teacher: false });
  });

  it("ReopenLine says chat (null): no from, the template's line as before", async () => {
    const f = pick([], null);
    const stamp = await f.p.stamp(at);
    expect(stamp).not.toHaveProperty('from');
  });

  it('a retry of their own live reopen replays its key: no new decision', async () => {
    const live = {
      ...reopenOf({ status: 'queued' }),
      id: 'm1',
      template_key: 'free_trial_invite',
      created_by: 'me',
    };
    const f = pick([live]);
    await expect(f.p.stamp(at)).resolves.toEqual(
      expect.objectContaining({ dedup: live.dedup_key }),
    );
    expect(f.from).not.toHaveBeenCalled();
  });

  it('an old caller without the template: chat, no decision', async () => {
    const f = pick();
    const { template: _t, teacher: _x, ...old } = at;
    expect(await f.p.stamp(old)).not.toHaveProperty('from');
    expect(f.from).not.toHaveBeenCalled();
  });
});
