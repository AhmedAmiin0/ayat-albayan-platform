import { describe, expect, it } from 'vitest';
import { REMINDER_KEYS } from './reminder-keys';
import { TEMPLATE_KEYS } from './templates';

describe('REMINDER_KEYS', () => {
  it('lists each reminder template once, all of them registry keys', () => {
    expect(new Set(REMINDER_KEYS).size).toBe(REMINDER_KEYS.length);
    expect(REMINDER_KEYS.every((k) => TEMPLATE_KEYS.includes(k))).toBe(true);
  });

  it('covers the guardian and teacher reminders and the classroom join link', () => {
    expect(REMINDER_KEYS).toEqual(
      expect.arrayContaining([
        'lesson_reminder_24h',
        'teacher_lesson_reminder',
        'lesson_join_link',
      ]),
    );
  });
});
