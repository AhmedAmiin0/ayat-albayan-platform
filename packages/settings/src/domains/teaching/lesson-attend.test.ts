import { describe, expect, it } from 'vitest';
import { PUBLIC_SETTING_KEYS } from '../../public';
import { SETTING_DEFAULTS } from '../../registry';
import { settingsUpdateSchema } from '../../validation/schema';
import { readSettings } from '../../validation/validate';

const ok = (b: object) => settingsUpdateSchema.safeParse(b).success;

describe('lesson attendance ask and ring settings (docs/76 §6)', () => {
  it('defaults: off, first ring 10 minutes before, second 5', () => {
    expect(SETTING_DEFAULTS).toMatchObject({
      lesson_attend_ring_enabled: false,
      lesson_ring_first_min: 10,
      lesson_ring_second_min: 5,
      lesson_ring_call_enabled: false,
    });
  });

  it('an unread or bad row reads as the default', () => {
    const s = readSettings([{ key: 'lesson_ring_first_min', value: 'x' }]);
    expect(s.lesson_ring_first_min).toBe(10);
    expect(s.lesson_attend_ring_enabled).toBe(false);
    expect(readSettings([{ key: 'lesson_ring_call_enabled', value: 'on' }])).toMatchObject({
      lesson_ring_call_enabled: false,
    });
  });

  it('none of them is public', () => {
    const keys = ['lesson_attend_ring_enabled', 'lesson_ring_first_min', 'lesson_ring_second_min'];
    for (const k of [...keys, 'lesson_ring_call_enabled']) expect(PUBLIC_SETTING_KEYS).not.toContain(k);
  });

  it.each([
    ['lessonAttendRingEnabled', true, true],
    ['lessonAttendRingEnabled', 'yes', false],
    ['lessonRingCallEnabled', true, true],
    ['lessonRingCallEnabled', 1, false],
    ['lessonRingFirstMin', 6, true],
    ['lessonRingFirstMin', 30, true],
    ['lessonRingFirstMin', 5, false],
    ['lessonRingFirstMin', 31, false],
    ['lessonRingFirstMin', 7.5, false],
    ['lessonRingSecondMin', 1, true],
    ['lessonRingSecondMin', 5, true],
    ['lessonRingSecondMin', 0, false],
    ['lessonRingSecondMin', 6, false],
  ])('%s = %s → valid %s (every first is above every second, second ≥ 1)', (field, value, valid) => {
    expect(ok({ [field]: value })).toBe(valid);
  });
});
