import { ROOM_ENGINES_HEADER } from '@ab/schedule';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { L1, lessonRow, portalApp, S1 } from './portal.fakes';

const PLATFORM = { display_name_ar: 'أبرار', display_name_en: null, meeting_mode: 'platform' };

// docs/81 §2: the family's page says what it can run, and only then may it get a seat on Agora.
describe('POST /portal/students/:id/lessons/:lessonId/join: x-ab-engines', () => {
  let t: Awaited<ReturnType<typeof portalApp>>;
  beforeAll(async () => {
    t = await portalApp();
  });
  afterAll(async () => {
    vi.useRealTimers();
    await t.app.close();
  });
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-27T15:55:00.000Z'));
    t.lessons.one.mockResolvedValue(lessonRow({ teacher: PLATFORM }));
  });

  it.each([
    ['agora', ['agora']],
    ['webex', []],
    [undefined, []],
  ] as const)('%s reaches the join as %j', async (header, engines) => {
    const res = await t.app.inject({
      method: 'POST',
      url: `/portal/students/${S1}/lessons/${L1}/join`,
      headers: {
        authorization: 'Bearer guardianA',
        ...(header === undefined ? {} : { [ROOM_ENGINES_HEADER]: header }),
      },
    });
    expect(res.statusCode).toBe(200);
    const admitted = expect.objectContaining({ engines }) as unknown;
    expect(t.admission.admit).toHaveBeenCalledWith(admitted, expect.any(Date));
  });
});
