import { describe, expect, it } from 'vitest';
import { PUBLIC_SETTING_KEYS } from '../../public';
import { SETTING_DEFAULTS } from '../../registry';
import { settingsUpdateSchema } from '../../validation/schema';
import { readSettings } from '../../validation/validate';

const ok = (b: object) => settingsUpdateSchema.safeParse(b).success;
const KEYS = ['lesson_call_enabled', 'lesson_call_daily_max', 'lesson_call_ring_seconds'];

describe('lesson call settings (docs/79 §5)', () => {
  it('defaults: off, two rings a day, 30 seconds of ringing', () => {
    expect(SETTING_DEFAULTS).toMatchObject({
      lesson_call_enabled: false,
      lesson_call_daily_max: 2,
      lesson_call_ring_seconds: 30,
    });
  });

  it('an unread or bad row reads as the default', () => {
    const s = readSettings([{ key: 'lesson_call_daily_max', value: 'x' }]);
    expect(s.lesson_call_daily_max).toBe(2);
    expect(s.lesson_call_enabled).toBe(false);
  });

  it('none of them is public', () => {
    for (const k of KEYS) expect(PUBLIC_SETTING_KEYS).not.toContain(k);
  });

  it.each([
    ['lessonCallEnabled', true, true],
    ['lessonCallEnabled', 'on', false],
    ['lessonCallDailyMax', 1, true],
    ['lessonCallDailyMax', 5, true],
    ['lessonCallDailyMax', 0, false],
    ['lessonCallDailyMax', 6, false],
    ['lessonCallRingSeconds', 15, true],
    ['lessonCallRingSeconds', 60, true],
    ['lessonCallRingSeconds', 14, false],
    ['lessonCallRingSeconds', 61, false],
    ['lessonCallRingSeconds', 30.5, false],
  ])('%s = %s → valid %s', (field, value, valid) => {
    expect(ok({ [field]: value })).toBe(valid);
  });
});
