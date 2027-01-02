import { SETTING_DEFAULTS } from '@ab/settings';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { LessonLinksSettings } from '@/modules/teaching/lesson-links/lesson-links.settings';

/** Pinned by hand: the academy defaults of a lesson's room (lessonAcademyDefault). */
const EXPECTED = ['meeting_link_auto', 'trial_lessons_platform'] as const;
type Values = Awaited<ReturnType<LessonLinksSettings['read']>>;

describe('LessonLinksSettings', () => {
  it('reads exactly the keys the join links use, with the registry defaults', async () => {
    const values = await readerOf(LessonLinksSettings).read();
    expect(Object.keys(values)).toEqual(EXPECTED);
    expect(values).toEqual(Object.fromEntries(EXPECTED.map((k) => [k, SETTING_DEFAULTS[k]])));
    expectTypeOf<keyof Values>().toEqualTypeOf<(typeof EXPECTED)[number]>();
  });

  it('a stored value comes through', async () => {
    const over = { meeting_link_auto: true, trial_lessons_platform: false };
    expect(await readerOf(LessonLinksSettings, over).read()).toEqual(over);
  });
});
