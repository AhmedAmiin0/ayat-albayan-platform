import { TEMPLATE_KEYS } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { FAMILY_LESSON_KEYS } from './family-lesson-keys';

describe('FAMILY_LESSON_KEYS', () => {
  it('holds every lesson_reminder* template and the classroom link, never a teacher’s', () => {
    const reminders = TEMPLATE_KEYS.filter((key) => key.startsWith('lesson_reminder'));
    expect([...FAMILY_LESSON_KEYS].sort()).toEqual([...reminders, 'lesson_join_link'].sort());
  });
});
