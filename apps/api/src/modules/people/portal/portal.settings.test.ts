import { SETTING_DEFAULTS } from '@ab/settings';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { fakeSettings, readerOf } from '@/common/settings/settings.fakes';
import { PortalSettings, type PortalSettingsValues } from './portal.settings';

/** Pinned by hand: every key the portal lessons, join, actions and package services read. */
const EXPECTED = [
  'meeting_link_auto',
  'trial_lessons_platform',
  'join_opens_before_min',
  'join_closes_after_min',
  'family_payment_instructions',
  'late_cancel_hours',
  'family_meetings_in_app',
  'meeting_max_minutes',
] as const;

describe('PortalSettings', () => {
  it('reads exactly the keys its consumers use, with the registry defaults', async () => {
    const values = await readerOf(PortalSettings).read();
    expect(Object.keys(values)).toEqual(EXPECTED);
    expect(values).toEqual(Object.fromEntries(EXPECTED.map((k) => [k, SETTING_DEFAULTS[k]])));
    expectTypeOf<keyof PortalSettingsValues>().toEqualTypeOf<(typeof EXPECTED)[number]>();
  });

  it('an over value comes through, from one store read', async () => {
    const over = { meeting_link_auto: true, trial_lessons_platform: false } as const;
    expect(await readerOf(PortalSettings, over).read()).toMatchObject(over);
    const store = fakeSettings();
    await new PortalSettings(store).read();
    expect(store.all).toHaveBeenCalledTimes(1);
  });
});
