import { SETTING_DEFAULTS, SETTING_FIELD_OF, type SettingKey } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { saveOutcome } from './save-outcome';

const sent: SettingKey[] = ['follow_up_hours', 'booking_horizon_weeks'];

describe('saveOutcome', () => {
  it('a whole-settings answer writes every sent key and tells the page', () => {
    expect(saveOutcome(SETTING_DEFAULTS, sent)).toEqual({
      moved: [],
      written: sent,
      errors: {},
      notify: true,
    });
  });

  it('a moved key is neither written nor an error, and still tells the page', () => {
    const out = saveOutcome({ saved: [], moved: ['booking_horizon_weeks'] }, sent);
    expect(out).toMatchObject({
      moved: ['booking_horizon_weeks'],
      written: ['follow_up_hours'],
      notify: true,
    });
  });

  it('an invalid key stays unwritten with the invalid line on its field', () => {
    const res = { ...SETTING_DEFAULTS, saved: [], moved: [], invalid: ['follow_up_hours'] };
    const out = saveOutcome(res, sent);
    expect(out.written).toEqual(['booking_horizon_weeks']);
    expect(out.errors).toEqual({ [SETTING_FIELD_OF.follow_up_hours]: t.settings.invalid });
  });

  it('nothing written and nothing moved does not tell the page', () => {
    const res = { saved: [], moved: [], invalid: ['follow_up_hours'] };
    expect(saveOutcome(res, ['follow_up_hours']).notify).toBe(false);
  });
});
