import ar from '@ab/shared/i18n/ar.json';
import { describe, expect, it, vi } from 'vitest';
import type { PushService } from '@/common/push/push.service';
import type { StaffClock } from '@/modules/people/staff/records';
import type { PaperNoticesRepo } from '@/modules/people/staff/papers/store';
import { StaffPapersBell } from '@/modules/people/staff/papers/notices/staff-papers-bell';
import { ID } from '@/modules/people/staff/papers/tests/staff-papers.rows';

/** Already the 23rd in Riyadh, still the 22nd in London. */
const NIGHT = new Date('2026-12-22T21:30:00Z');

function bellOf(holders: string[] = [ID.admin, ID.login]) {
  const push = { notifyProfiles: vi.fn<PushService['notifyProfiles']>(async () => undefined) };
  const notices = { holders: vi.fn<PaperNoticesRepo['holders']>(async () => holders) };
  const clock = { read: async () => ({ now: NIGHT, tz: 'Asia/Riyadh' }) };
  const bell = new StaffPapersBell(
    push as unknown as PushService,
    notices as unknown as PaperNoticesRepo,
    clock as unknown as StaffClock,
  );
  return { bell, push, notices };
}

describe('StaffPapersBell: a paper the person sent (docs/83 §6)', () => {
  const sent = { memberId: ID.member, actorId: ID.login };

  it('rings the holders of staff.papers and never whoever sent it', async () => {
    const { bell, push } = bellOf();
    await bell.sent(sent);
    expect(push.notifyProfiles).toHaveBeenCalledExactlyOnceWith({
      ...{ kind: 'meeting_invite', vars: {}, data: { open: 'staff_papers', list: 'waiting' } },
      ...{ subject: `staff_paper_sent:${ID.member}:2026-12-23`, wording: ar.hr.papers.sent },
      profileIds: [ID.admin],
    });
  });

  it('does not fail the paper when nobody can be told', async () => {
    const { bell, notices } = bellOf();
    notices.holders.mockRejectedValue(new Error('db down'));
    await expect(bell.sent(sent)).resolves.toBeUndefined();
  });
});
