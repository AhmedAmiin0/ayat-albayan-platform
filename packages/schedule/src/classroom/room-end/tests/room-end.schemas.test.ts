import { describe, expect, it } from 'vitest';
import { roomModerationRoutes as routes } from '../../moderation';
import { roomEndedRefusalSchema } from '../room-end.schemas';

const NOW = '2026-10-05T16:10:00.000Z';
const ENDS = '2026-10-05T16:45:00.000Z';

describe('reopen contracts', () => {
  it('answers a reopen with the cleared stamp and the server clock', () => {
    const answer = { endedAt: null, reopened: true, end_opens_at: ENDS, server_now: NOW };
    expect(routes.reopenLesson.response.parse(answer)).toEqual(answer);
    expect(routes.reopenLesson.response.safeParse({ endedAt: null }).success).toBe(false);
    expect(routes.reopenLesson.params.safeParse({ id: 'nope' }).success).toBe(false);
  });

  it('reads a 410 lesson_ended body, with or without the reopen fields', () => {
    const body = { code: 'lesson_ended', reopen_until: ENDS, server_now: NOW };
    expect(roomEndedRefusalSchema.parse(body)).toEqual(body);
    expect(roomEndedRefusalSchema.parse({ code: 'lesson_ended' })).toEqual({
      code: 'lesson_ended',
    });
    expect(roomEndedRefusalSchema.safeParse({ code: 'join_closed' }).success).toBe(false);
  });

  it('reads who may reopen, and refuses a may_reopen that is not a boolean', () => {
    const body = { code: 'lesson_ended', reopen_until: ENDS, may_reopen: false };
    expect(roomEndedRefusalSchema.parse(body)).toEqual(body);
    const bad = { code: 'lesson_ended', may_reopen: 'yes' };
    expect(roomEndedRefusalSchema.safeParse(bad).success).toBe(false);
  });

  it('keeps the end answer readable from an older server', () => {
    expect(routes.endLesson.response.parse({ endedAt: NOW })).toEqual({ endedAt: NOW });
    const full = { endedAt: NOW, reopen_until: ENDS, server_now: NOW };
    expect(routes.endLesson.response.parse(full)).toEqual(full);
  });
});
