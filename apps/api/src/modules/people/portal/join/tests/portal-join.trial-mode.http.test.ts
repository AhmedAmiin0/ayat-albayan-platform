import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { L1, lessonRow, portalApp, S1 } from '@/modules/people/portal/portal.fakes';

type App = Awaited<ReturnType<typeof portalApp>>;
const URL = `/portal/lessons/${L1}/join-target`;
const MEET = 'https://meet.example.org/abc';
const CLASSROOM = /^https?:\/\/.+\/join\/.+/;
const OPEN_AT = '2026-10-27T15:50:00.000Z';

interface Switches {
  trial: boolean;
  auto: boolean;
}

const settings = ({ trial, auto }: Switches) => ({
  meeting_link_auto: auto,
  trial_lessons_platform: trial,
  join_opens_before_min: 10,
  join_closes_after_min: 120,
  family_meetings_in_app: true,
});
const lesson = (pkg: string, meeting_mode: string | null = null) => ({
  studentId: S1,
  lesson: lessonRow({
    teacher: { display_name_ar: 'أبرار', display_name_en: null, meeting_mode },
    rule: { package: pkg },
  }),
});

describe('GET /portal/lessons/:lessonId/join-target for a trial lesson', () => {
  let t: App;
  const urlOf = async (found: ReturnType<typeof lesson>, sw: Switches) => {
    t.join.oneOfAny.mockResolvedValue(found);
    t.lessons.readSettings.mockResolvedValue(settings(sw));
    return String((await t.call('GET', URL, 'guardianA')).json().url);
  };
  beforeAll(async () => {
    t = await portalApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(OPEN_AT));
  });
  afterEach(() => vi.useRealTimers());

  it('trial switch on, academy switch off: our signed classroom link', async () => {
    expect(await urlOf(lesson('trial'), { trial: true, auto: false })).toMatch(CLASSROOM);
  });

  it('trial switch off, academy switch on: the stored Meet link', async () => {
    expect(await urlOf(lesson('trial'), { trial: false, auto: true })).toBe(MEET);
  });

  it('a package lesson follows the academy switch, not the trial one', async () => {
    expect(await urlOf(lesson('8'), { trial: true, auto: false })).toBe(MEET);
    expect(await urlOf(lesson('8'), { trial: false, auto: true })).toMatch(CLASSROOM);
  });

  it("the teacher's own mode wins over both switches", async () => {
    expect(await urlOf(lesson('trial', 'static'), { trial: true, auto: true })).toBe(MEET);
    const platform = lesson('trial', 'platform');
    expect(await urlOf(platform, { trial: false, auto: false })).toMatch(CLASSROOM);
  });
});
