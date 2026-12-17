import { linkRowOf } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { LINK_ORIGIN, SHARED_LINK } from '@/modules/teaching/classroom/tests/links.fakes';
import { MeetingInviteFlow } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.flow';
import type { MeetingInviteSender } from '@/modules/teaching/classroom/meetings/invites/meeting-invite.sender';
import type { MeetingInviteesRepo } from '@/modules/teaching/classroom/meetings/invites/meeting-invitees.repo';

describe('a personal invitation against the links table (docs/72 Part 6)', () => {
  it('a personal invitation is the shared /m/', () => {
    const flow = new MeetingInviteFlow(
      {} as MeetingInviteesRepo,
      {} as MeetingInviteSender,
      LINK_ORIGIN,
    );
    expect(linkRowOf(flow.linkOf('tok'))).toMatchObject({ ...SHARED_LINK, prefix: '/m/' });
  });
});
