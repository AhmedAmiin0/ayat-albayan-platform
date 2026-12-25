import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { academyApp, scheduleRow } from '@/modules/sales/sales/academy/sales-academy.fakes';

type App = Awaited<ReturnType<typeof academyApp>>;
const TC = 'c2000000-0000-4000-8000-0000000000c2';
// A Cairo winter month grid: 2026-11-28 to 2027-01-02 at Cairo midnight (UTC+2), 35 days.
const MONTH = 'from=2026-11-27T22:00:00Z&to=2027-01-01T22:00:00Z';

describe('GET /sales/schedule/range over HTTP (the week and month grid)', () => {
  let t: App;
  beforeAll(async () => {
    t = await academyApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.schedule.overlapping.mockResolvedValue([scheduleRow()]);
  });

  it('answers a salesperson only, like the day', async () => {
    expect((await t.get(`/sales/schedule/range?${MONTH}`, 'salesA')).statusCode).toBe(200);
    for (const token of ['admin', 'teacher', 'assistant', 'guardian'] as const) {
      const res = await t.get(`/sales/schedule/range?${MONTH}`, token);
      expect([token, res.statusCode]).toEqual([token, 403]);
    }
  });

  it('reads the lessons overlapping the instants asked, with the teacher filter', async () => {
    const res = await t.get(`/sales/schedule/range?${MONTH}&teacherId=${TC}`, 'salesB');
    expect(t.schedule.overlapping).toHaveBeenCalledWith({
      from: new Date('2026-11-27T22:00:00Z'),
      to: new Date('2027-01-01T22:00:00Z'),
      teacherId: TC,
    });
    expect([res.json().from, res.json().to]).toEqual([
      '2026-11-27T22:00:00.000Z',
      '2027-01-01T22:00:00.000Z',
    ]);
  });

  it("gives the day's lesson fields and marks only her own students `mine`", async () => {
    const day = await t.get('/sales/schedule?date=2026-10-11', 'salesA');
    const range = await t.get(`/sales/schedule/range?${MONTH}`, 'salesA');
    expect(range.json().lessons).toEqual(day.json().lessons);
    const other = await t.get(`/sales/schedule/range?${MONTH}`, 'salesB');
    expect(other.json().lessons[0].students[0].mine).toBeUndefined();
  });

  it('a trial is in our classroom by its own switch, as in the day; a package lesson is not', async () => {
    t.schedule.overlapping.mockResolvedValue([scheduleRow(), scheduleRow({ id: 'les-3', rule: null })]);
    const res = await t.get(`/sales/schedule/range?${MONTH}`, 'salesA');
    const lessons: { id: string; platform_classroom?: boolean }[] = res.json().lessons;
    expect(lessons.map((l) => [l.id, l.platform_classroom])).toEqual([
      ['les-2', true],
      ['les-3', false],
    ]);
  });

  it('allows 42 days and refuses more, a reversed window or plain dates', async () => {
    const six = 'from=2026-04-24T21:00:00Z&to=2026-06-05T21:00:00Z';
    expect((await t.get(`/sales/schedule/range?${six}`, 'salesA')).statusCode).toBe(200);
    const long = await t.get(
      '/sales/schedule/range?from=2026-04-24T21:00:00Z&to=2026-06-06T21:00:00Z',
      'salesA',
    );
    expect([long.statusCode, long.json().message]).toEqual([400, 'range_too_large']);
    const back = await t.get(
      '/sales/schedule/range?from=2027-01-01T22:00:00Z&to=2026-11-27T22:00:00Z',
      'salesA',
    );
    expect(back.statusCode).toBe(400);
    expect(
      (await t.get('/sales/schedule/range?from=2026-11-28&to=2027-01-02', 'salesA')).statusCode,
    ).toBe(400);
    expect(t.schedule.overlapping).toHaveBeenCalledTimes(1);
  });
});
