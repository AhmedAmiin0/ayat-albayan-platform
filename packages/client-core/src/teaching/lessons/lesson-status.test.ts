import { lessonStatusStyle } from '@ab/money';
import { describe, expect, it } from 'vitest';
import {
  lessonStatusLabel,
  lessonStatusLook,
  shownStatus,
  UPCOMING_LESSON_STYLE,
} from './lesson-status';

const words = {
  labels: {
    scheduled: 'يحتاج تأكيد',
    confirmed: 'مؤكدة',
    completed: 'انعقدت',
    late: 'متأخر',
    excused: 'اعتذر',
    no_show: 'غياب',
    cancelled_by_teacher: 'ألغاها المعلم',
    cancelled_by_admin: 'ألغتها الإدارة',
    rescheduled: 'نُقلت',
  },
  upcoming: 'مجدولة',
  givenAway: 'مع معلم آخر',
};

describe('lesson status words and look (owner 2026-11-02)', () => {
  it('no confirmation required: a scheduled lesson reads as upcoming, neutral', () => {
    expect(lessonStatusLabel('scheduled', false, words)).toBe('مجدولة');
    expect(lessonStatusLook('scheduled', false)).toEqual(UPCOMING_LESSON_STYLE);
  });

  it('confirmation required: «يحتاج تأكيد» and its «دورك» look, exactly as before', () => {
    expect(lessonStatusLabel('scheduled', true, words)).toBe('يحتاج تأكيد');
    expect(lessonStatusLook('scheduled', true)).toEqual(lessonStatusStyle.scheduled);
  });

  it('every other status is unchanged either way', () => {
    for (const required of [true, false]) {
      expect(lessonStatusLabel('confirmed', required, words)).toBe('مؤكدة');
      expect(lessonStatusLook('completed', required)).toEqual(lessonStatusStyle.completed);
    }
  });

  it('a lesson somebody else holds at the same hour did not move (docs/81 §5.7)', () => {
    const given = shownStatus({ status: 'rescheduled', given_to_stand_in: true });
    expect(lessonStatusLabel(given, false, words)).toBe('مع معلم آخر');
    expect(lessonStatusLook(given, false)).toEqual(lessonStatusStyle.rescheduled);
    const moved = shownStatus({ status: 'rescheduled' });
    expect(lessonStatusLabel(moved, false, words)).toBe('نُقلت');
  });
});
