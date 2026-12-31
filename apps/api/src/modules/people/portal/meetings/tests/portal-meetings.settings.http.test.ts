import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  meetingRow,
  scheduledRow,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { MEETING_ID, portalMeetingsApp, S1 } from './portal-meetings.fakes';

const RUNNING = `/portal/students/${S1}/meetings/running`;
const JOIN = `/portal/students/${S1}/meetings/${MEETING_ID}/join`;
const at = (time: string) => `2026-10-05T${time}.000Z`;

/** Opens 5 minutes before and closes 10 after; a meeting lasts three hours at most. */
const SETTINGS = {
  ...{ join_opens_before_min: 5, join_closes_after_min: 10 },
  meeting_max_minutes: 180,
};

describe('the running read and the join under an academy’s own settings', () => {
  let t: Awaited<ReturnType<typeof portalMeetingsApp>>;
  beforeAll(async () => {
    t = await portalMeetingsApp(SETTINGS);
    vi.useFakeTimers({ toFake: ['Date'] });
  });
  afterAll(() => {
    vi.useRealTimers();
    return t.app.close();
  });

  // The scheduled one is from 12:00 to 13:00; the instant one began at 09:00.
  it.each([
    ['just before it opens', scheduledRow(), '11:54:59', false],
    ['at the instant it opens', scheduledRow(), '11:55:00', true],
    ['at the instant it closes', scheduledRow(), '13:10:00', true],
    ['just after it closes', scheduledRow(), '13:10:01', false],
    ['an instant one past the default length', meetingRow(), '11:30:00', true],
  ])('they agree: %s', async (...[, row, time, joinable]) => {
    vi.setSystemTime(new Date(at(time)));
    t.invites.open.mockResolvedValue([row]);
    t.meetings.byId.mockResolvedValue(row);
    const { running, server_now } = (await t.read(RUNNING, 'guardianA')).json();
    const open =
      running !== null && running.opens_at <= server_now && server_now <= running.closes_at;
    expect(open).toBe(joinable);
    expect((await t.call(JOIN, 'guardianA')).statusCode === 200).toBe(joinable);
  });
});
