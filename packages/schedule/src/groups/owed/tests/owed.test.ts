import { LESSON_STATUSES } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { lessonsLeft, nextLessonNo, owedLessons } from '..';
import { weeklyLessons, weekOf } from '../../testing';

const justBefore = (at: Date) => new Date(at.getTime() - 1);

describe('owedLessons: paid for, and neither held nor still in the calendar', () => {
  it('nothing is owed while every lesson stands', () => {
    const lessons = weeklyLessons('completed', 'scheduled', 'confirmed');
    expect(owedLessons({ meetings: 3, lessons })).toBe(0);
  });

  it.each(LESSON_STATUSES)('a lesson that is %s', (status) => {
    const isGone = ['cancelled_by_teacher', 'cancelled_by_admin', 'rescheduled'].includes(status);
    expect(owedLessons({ meetings: 1, lessons: weeklyLessons(status) })).toBe(isGone ? 1 : 0);
  });

  it('a moved lesson stands at its new time, so none is owed', () => {
    const lessons = weeklyLessons('completed', 'rescheduled', 'scheduled');
    expect(owedLessons({ meetings: 2, lessons })).toBe(0);
  });

  it('is settled by the lesson that is added, and an extra one gives no debt', () => {
    const cancelled = weeklyLessons('completed', 'cancelled_by_teacher', 'scheduled');
    expect(owedLessons({ meetings: 3, lessons: cancelled })).toBe(1);
    const added = weeklyLessons('completed', 'cancelled_by_teacher', 'scheduled', 'scheduled');
    expect(owedLessons({ meetings: 3, lessons: added })).toBe(0);
    expect(owedLessons({ meetings: 2, lessons: added })).toBe(0);
  });
});

describe('lessonsLeft: all lessons but those that have begun', () => {
  const lessons = weeklyLessons('completed', 'scheduled', 'scheduled');

  it('a lesson counts as begun from its first second', () => {
    expect(lessonsLeft({ meetings: 3, lessons }, justBefore(weekOf(2)))).toBe(2);
    expect(lessonsLeft({ meetings: 3, lessons }, weekOf(2))).toBe(1);
  });

  it('an owed lesson is still to come: a cancelled one is no lesson had', () => {
    const missed = weeklyLessons('completed', 'cancelled_by_teacher', 'scheduled');
    expect(lessonsLeft({ meetings: 3, lessons: missed }, weekOf(2))).toBe(2);
    expect(lessonsLeft({ meetings: 3, lessons: missed }, weekOf(9))).toBe(1);
  });

  it('a group whose lessons are not written yet has all of them left', () => {
    expect(lessonsLeft({ meetings: 12, lessons: [] }, weekOf(1))).toBe(12);
  });

  it('is never below zero', () => {
    expect(lessonsLeft({ meetings: 2, lessons }, weekOf(9))).toBe(0);
  });
});

describe('nextLessonNo: the first lesson a child who joins now may sit in', () => {
  const lessons = weeklyLessons('completed', 'cancelled_by_teacher', 'scheduled', 'scheduled');

  it('counts the lessons that took place, not the cancelled ones', () => {
    expect(nextLessonNo({ meetings: 3, lessons }, weekOf(2))).toBe(2);
    expect(nextLessonNo({ meetings: 3, lessons }, weekOf(3))).toBe(3);
  });

  it('is the first one before the course and none after the last lesson', () => {
    expect(nextLessonNo({ meetings: 3, lessons: [] }, weekOf(1))).toBe(1);
    expect(nextLessonNo({ meetings: 3, lessons }, weekOf(4))).toBeNull();
  });
});
