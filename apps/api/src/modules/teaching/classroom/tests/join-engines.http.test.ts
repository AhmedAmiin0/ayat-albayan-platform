import { ROOM_ENGINES_HEADER } from '@ab/schedule';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { LESSON_ID, LINK_TOKEN, OPEN } from '@/modules/teaching/classroom/classroom.fakes';
import {
  MEETING_ID,
  MEETING_TOKEN,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { JoinServer } from '@/modules/teaching/classroom/livekit/servers';
import { STUDENT_TOKEN } from '@/modules/teaching/classroom/student-link/student-link.fakes';
import { classroomApp } from '@/modules/teaching/classroom/test-app';

const AGORA = { app_id: 'app-1', uid: 1001, identity: 'guest-0123456789ab', pass: 'pass-1' };
const JOINS = [
  ['staff lesson', `/lessons/${LESSON_ID}/room/join`, 'teacher'],
  ['guest link', `/public/join/${LINK_TOKEN}`, null],
  ['student link', `/public/student/${STUDENT_TOKEN}/join`, null],
  ['staff meeting', `/meetings/${MEETING_ID}/join`, 'teacher'],
  ['meeting link', `/public/meetings/${MEETING_TOKEN}/join`, null],
] as const;

/** docs/82 §2: every join reads x-ab-engines and may answer with a seat on Agora. */
describe('the engines header on every join', () => {
  let h: Awaited<ReturnType<typeof classroomApp>>;
  beforeAll(async () => {
    h = await classroomApp();
  });
  afterAll(async () => {
    vi.useRealTimers();
    await h.app.close();
  });
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(OPEN);
    h.reset();
  });

  const joining = async (url: string, token: 'teacher' | null, header?: string) => {
    const seat = vi
      .spyOn(h.app.get(JoinServer), 'seat')
      .mockResolvedValue({ url: '', token: 'agora-token', agora: AGORA });
    const sent: Record<string, string> = {};
    const headers = header === undefined ? sent : { [ROOM_ENGINES_HEADER]: header };
    const res = await h.call({ method: 'POST', url, token, headers, body: { name: 'سهيلة' } });
    return { res, engines: seat.mock.calls[0]?.[0].engines };
  };

  it.each(JOINS)('%s: the header reaches the server picker', async (_name, url, token) => {
    const { res, engines } = await joining(url, token, 'agora');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ url: '', token: 'agora-token', agora: AGORA });
    expect(engines).toEqual(['agora']);
  });

  it.each(JOINS)('%s: no header, or one it does not know, is no engine', async (...join) => {
    const [, url, token] = join;
    expect((await joining(url, token)).engines).toEqual([]);
    expect((await joining(url, token, 'webex')).engines).toEqual([]);
  });
});
