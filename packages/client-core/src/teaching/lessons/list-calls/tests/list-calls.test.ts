import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { lessonListCalls } from '..';

const FROM = '2026-10-03T21:00:00.000Z';
const TO = '2026-10-10T21:00:00.000Z';

describe('lessonListCalls (R-SCH-01, R-SCH-09)', () => {
  it('reads the week window with its teacher filter', async () => {
    const api = answeringCall([]);
    await expect(lessonListCalls(api.call).list({ from: FROM, to: TO })).resolves.toEqual([]);
    const path = api.reads()[0]?.path ?? '';
    expect(path.split('?')[0]).toBe('/lessons');
    const query = Object.fromEntries(new URLSearchParams(path.split('?')[1]));
    expect(query).toEqual({ from: FROM, to: TO });
  });

  it('reads one local day in its zone, the zone encoded', async () => {
    const api = answeringCall([]);
    await lessonListCalls(api.call).day({ date: '2026-10-04', tz: 'Asia/Riyadh' });
    const path = '/lessons/day?date=2026-10-04&tz=Asia%2FRiyadh';
    expect(api.reads()).toEqual([{ method: 'GET', path }]);
  });

  it('refuses a list answer that is not lesson views', async () => {
    const api = answeringCall([{ id: 'x' }]);
    await expect(lessonListCalls(api.call).day({ date: '2026-10-04' })).rejects.toThrow();
  });

  it('reads the overview and refuses one without its teachers', async () => {
    const overview = { from: FROM, to: TO, teachers: [], lessons: [] };
    const api = answeringCall(overview);
    await expect(lessonListCalls(api.call).overview({ from: FROM, to: TO })).resolves.toEqual(
      overview,
    );
    expect(api.reads()[0]?.path.startsWith('/lessons/overview?')).toBe(true);
    const bad = answeringCall({ from: FROM, to: TO, lessons: [] });
    await expect(lessonListCalls(bad.call).overview({ from: FROM, to: TO })).rejects.toThrow();
  });

  it('reads the month grid and refuses one without its teachers', async () => {
    const month = { from: FROM, to: TO, teachers: [], lessons: [] };
    const api = answeringCall(month);
    await expect(lessonListCalls(api.call).month({ from: FROM, to: TO })).resolves.toEqual(month);
    expect(api.reads()[0]?.path.startsWith('/lessons/month?')).toBe(true);
    const bad = answeringCall({ from: FROM, to: TO, lessons: [] });
    await expect(lessonListCalls(bad.call).month({ from: FROM, to: TO })).rejects.toThrow();
  });
});
