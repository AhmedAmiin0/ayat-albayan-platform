import { HttpException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONFIG, decode, queries } from '@/modules/teaching/classroom/classroom.fakes';
import {
  MEETING_ID,
  meetingQueries,
  meetingRow,
  NOW,
  scheduledRow,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { InternalMeetingJoinService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.join.service';
import type { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { PublicJoinLimit } from '@/modules/teaching/classroom/join/join-limit';
import { admissionOf } from '@/modules/teaching/classroom/moderation/moderation.fakes';

let mq: ReturnType<typeof meetingQueries>;
const service = (config: typeof CONFIG | null = CONFIG) =>
  new InternalMeetingJoinService(
    mq as unknown as InternalMeetingsRepo,
    new PublicJoinLimit(),
    admissionOf({ q: queries(), config }),
  );
/** The refusal's status and body; a non-HTTP failure or a success fails the test. */
const fail = (p: Promise<unknown>) =>
  p.then(
    () => ({ status: 0, body: {} }),
    (e: unknown) => {
      if (!(e instanceof HttpException)) throw e;
      return { status: e.getStatus(), body: e.getResponse() };
    },
  );
const input = { meetingId: MEETING_ID, name: 'سلمى', key: 'portal:g-a' };
const invitee = (svc = service(), now = NOW) => svc.invitee(input, now);

beforeEach(() => {
  mq = meetingQueries();
});

describe('internal meeting: an invited student from the family app', () => {
  it('a guest token in meeting-<id> under the student’s name, found by id', async () => {
    const r = await invitee();
    expect(r).toMatchObject({ role: 'guest', room: `meeting-${MEETING_ID}`, url: CONFIG.url });
    expect(decode(r.token).name).toBe('سلمى');
    expect(mq.byId).toHaveBeenCalledWith(MEETING_ID);
  });

  it('two students of one first name are two people', async () => {
    const admission = admissionOf({ q: queries() });
    const pass = vi.spyOn(admission, 'pass');
    const repo = mq as unknown as InternalMeetingsRepo;
    const joins = new InternalMeetingJoinService(repo, new PublicJoinLimit(), admission);
    await joins.invitee(input, NOW);
    await joins.invitee({ ...input, key: 'portal:g-b' }, NOW);
    const callers = pass.mock.calls.map(([joiner]) => joiner.caller);
    expect(callers).toEqual([{ key: 'portal:g-a' }, { key: 'portal:g-b' }]);
  });

  it('404 meeting_not_found, 410 meeting_ended once ended, cancelled or revoked', async () => {
    mq.byId.mockResolvedValueOnce(null);
    expect((await fail(invitee())).body).toMatchObject({ code: 'meeting_not_found' });
    mq.byId.mockResolvedValueOnce(meetingRow({ ends_at: '2026-10-05T09:30:00Z' }));
    expect((await fail(invitee())).body).toMatchObject({ code: 'meeting_ended' });
    mq.byId.mockResolvedValueOnce(meetingRow({ cancelled_at: '2026-10-05T09:30:00Z' }));
    expect((await fail(invitee())).status).toBe(410);
    mq.byId.mockResolvedValueOnce(meetingRow({ revoked: true }));
    expect((await fail(invitee())).status).toBe(410);
  });

  it('a scheduled meeting: 403 join_not_open_yet before its window', async () => {
    mq.byId.mockResolvedValueOnce(scheduledRow());
    const early = await fail(invitee());
    expect([early.status, early.body]).toEqual([
      403,
      expect.objectContaining({ code: 'join_not_open_yet' }),
    ]);
  });

  it('503 without LiveKit, 429 past the login’s join limit', async () => {
    expect((await fail(invitee(service(null)))).status).toBe(503);
    const svc = service();
    for (let i = 0; i < 10; i++) await invitee(svc);
    expect((await fail(invitee(svc))).status).toBe(429);
  });
});
