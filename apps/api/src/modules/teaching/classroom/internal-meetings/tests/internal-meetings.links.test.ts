import { linkRowOf } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { ADMIN, CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { LINK_ORIGIN, SHARED_LINK } from '@/modules/teaching/classroom/tests/links.fakes';
import {
  MEETING_ID,
  meetingQueries,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import type { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { InternalMeetingsService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.service';
import { roomControls } from '@/modules/teaching/classroom/engines/room-control.fakes';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { http } from '@/modules/teaching/classroom/moderation/moderation.fakes';

const NOW = new Date('2026-10-05T10:00:00Z');

describe('a meeting link against the links table (docs/72 Part 6)', () => {
  it('a meeting link is the shared /m/', async () => {
    const meetings = new InternalMeetingsService(
      meetingQueries() as unknown as InternalMeetingsRepo,
      roomControls(new LivekitApi(CONFIG, http())),
      LINK_ORIGIN,
    );
    const { url } = await meetings.newLink({ user: ADMIN, id: MEETING_ID }, NOW);
    expect(linkRowOf(url)).toMatchObject({ ...SHARED_LINK, prefix: '/m/' });
  });
});
