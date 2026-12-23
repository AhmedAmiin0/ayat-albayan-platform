import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { BODY, profileApp, SUB_ID, T_NEW } from '@/modules/teaching/booking/profile/profile-course.fakes';

// A subscriptionId in the query or body must be a package of the student in the path: SUB_ID is
// S1's, so under another student every course route answers 404 subscription_not_found.
type App = Awaited<ReturnType<typeof profileApp>>;
const OTHER = 'c0000000-0000-4000-8000-0000000000ff';
const base = `/students/${OTHER}`;
const READS = ['course-teacher/change', 'course-times/change', 'course-extend'];
const WRITES = [
  ['course-teacher/change', { ...BODY, teacherId: T_NEW }],
  ['course-teacher/change/check', { ...BODY, teacherId: T_NEW }],
  ['course-times/change/check', BODY],
  ['course-extend', { subscriptionId: SUB_ID }],
] as const;

describe("course routes with another student's package", () => {
  let t: App;
  beforeAll(async () => {
    t = await profileApp();
  }, 60_000);
  afterAll(() => t.app.close());
  afterEach(() => vi.useRealTimers());
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-10-18T08:00:00Z'), toFake: ['Date'] });
    t.reset();
  });

  it.each(READS)('GET %s?subscriptionId: 404 subscription_not_found', async (path) => {
    const res = await t.get('sales', `${base}/${path}?subscriptionId=${SUB_ID}`);
    expect([res.statusCode, res.json().code]).toEqual([404, 'subscription_not_found']);
  });

  it.each(WRITES)('POST %s: 404 subscription_not_found, nothing written', async (path, body) => {
    const res = await t.post('sales', `${base}/${path}`, body);
    expect([res.statusCode, res.json().code]).toEqual([404, 'subscription_not_found']);
    expect(t.m.writer.apply).not.toHaveBeenCalled();
    expect(t.m.extendRepo.extendRules).not.toHaveBeenCalled();
  });
});
