import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  meetingRow,
  scheduledRow,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { MEETING_ID, portalMeetingsApp, S1 } from './portal-meetings.fakes';

type App = Awaited<ReturnType<typeof portalMeetingsApp>>;
const RUNNING = `/portal/students/${S1}/meetings/running`;
const JOIN = `/portal/students/${S1}/meetings/${MEETING_ID}/join`;
const DAY = '2026-10-05T';
const at = (time: string) => `${DAY}${time}:00.000Z`;

describe('GET /portal/students/:id/meetings/running', () => {
  let t: App;
  beforeAll(async () => {
    t = await portalMeetingsApp();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(at('12:30')) });
  });
  afterAll(() => {
    vi.useRealTimers();
    return t.app.close();
  });
  beforeEach(() => {
    vi.clearAllMocks();
    vi.setSystemTime(new Date(at('12:30')));
  });

  const running = async (who?: 'guardianA' | 'student1' | 'admin') => t.read(RUNNING, who);

  it('the guardian and the student’s own login read it with the server’s now', async () => {
    t.invites.open.mockResolvedValue([scheduledRow()]);
    const res = await running('guardianA');
    expect([res.statusCode, res.json()]).toEqual([
      200,
      {
        running: {
          ...{ id: MEETING_ID, title: 'اجتماع الإدارة' },
          ...{ starts_at: at('12:00'), planned_end_at: at('13:00') },
          ...{ opens_at: at('11:45'), closes_at: at('15:00') },
        },
        next_opens_at: null,
        server_now: at('12:30'),
      },
    ]);
    expect((await running('student1')).json().running.id).toBe(MEETING_ID);
  });

  it('one open and another opening inside its window: the second’s opening is told', async () => {
    const second = scheduledRow({ starts_at: at('14:00'), planned_end_at: at('15:00') });
    t.invites.open.mockResolvedValue([second, scheduledRow()]);
    const { running: found, next_opens_at } = (await running('guardianA')).json();
    expect([found.closes_at, next_opens_at]).toEqual([at('15:00'), at('13:45')]);
  });

  it('nothing to join: running is null', async () => {
    t.invites.open.mockResolvedValue([]);
    expect((await running('guardianA')).json()).toEqual({
      ...{ running: null, next_opens_at: null },
      server_now: at('12:30'),
    });
  });

  it('reads back only as far as a meeting can still be open', async () => {
    t.invites.open.mockResolvedValue([]);
    await running('guardianA');
    expect(t.invites.open).toHaveBeenCalledWith({
      ...{ studentId: S1, instantSince: at('10:30'), endsAfter: at('10:30') },
      startsBefore: '2026-10-07T12:30:00.000Z',
    });
  });

  it('staff are 403; signed out is 401; a malformed id is 400', async () => {
    expect((await running('admin')).statusCode).toBe(403);
    expect((await running()).statusCode).toBe(401);
    const bad = '/portal/students/nope/meetings/running';
    expect((await t.read(bad, 'guardianA')).statusCode).toBe(400);
    expect(t.invites.open).not.toHaveBeenCalled();
  });

  it.each([
    ['an instant one', meetingRow({ created_at: at('12:00') }), true],
    ['a scheduled one inside its window', scheduledRow(), true],
    [
      'before its window',
      scheduledRow({ starts_at: at('14:00'), planned_end_at: at('15:00') }),
      false,
    ],
    [
      'after its window',
      scheduledRow({ starts_at: at('08:00'), planned_end_at: at('09:00') }),
      false,
    ],
    ['ended', scheduledRow({ ends_at: at('12:10') }), false],
    ['cancelled', scheduledRow({ cancelled_at: at('12:10') }), false],
    ['revoked', scheduledRow({ revoked: true }), false],
  ])('the read and the join agree: %s', async (_name, row, joinable) => {
    t.invites.open.mockResolvedValue([row]);
    t.meetings.byId.mockResolvedValue(row);
    const { running: found, server_now } = (await running('guardianA')).json();
    const open = found !== null && found.opens_at <= server_now && server_now <= found.closes_at;
    expect(open).toBe(joinable);
    expect((await t.call(JOIN, 'guardianA')).statusCode === 200).toBe(joinable);
  });
});
