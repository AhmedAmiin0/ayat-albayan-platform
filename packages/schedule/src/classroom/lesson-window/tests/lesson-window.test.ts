import { describe, expect, it } from 'vitest';
import { isInsideLessonWindow, lessonWindow, nextWindowLesson } from '../lesson-window';

const lesson = { starts_at: '2026-12-18T10:00:00.000Z', ends_at: '2026-12-18T10:30:00.000Z' };
const at = (iso: string) => new Date(iso);

describe('lessonWindow', () => {
  it.each([
    ['16 minutes before the start', '2026-12-18T09:44:00.000Z', 'early'],
    ['exactly 15 minutes before', '2026-12-18T09:45:00.000Z', 'open'],
    ['during the lesson', '2026-12-18T10:10:00.000Z', 'open'],
    ['at the end', '2026-12-18T10:30:00.000Z', 'open'],
    ['one second after the end', '2026-12-18T10:30:01.000Z', 'closed'],
  ])('is %s → %s', (_label, now, state) => {
    expect(lessonWindow(lesson, at(now)).state).toBe(state);
  });

  it('sends its edges: 15 minutes before the start and the end itself', () => {
    expect(lessonWindow(lesson, at('2026-12-18T08:00:00.000Z'))).toEqual({
      state: 'early',
      opens_at: '2026-12-18T09:45:00.000Z',
      closes_at: '2026-12-18T10:30:00.000Z',
    });
  });

  it('answers the call check', () => {
    expect(isInsideLessonWindow(lesson, at('2026-12-18T09:50:00.000Z'))).toBe(true);
    expect(isInsideLessonWindow(lesson, at('2026-12-18T11:00:00.000Z'))).toBe(false);
  });
});

describe('nextWindowLesson', () => {
  const later = { starts_at: '2026-12-19T10:00:00.000Z', ends_at: '2026-12-19T10:30:00.000Z' };

  it('picks the open lesson before a later one, whatever the order given', () => {
    expect(nextWindowLesson([later, lesson], at('2026-12-18T10:05:00.000Z'))).toBe(lesson);
  });

  it('skips a lesson whose window closed', () => {
    expect(nextWindowLesson([lesson, later], at('2026-12-18T12:00:00.000Z'))).toBe(later);
  });

  it('is null when nothing is ahead', () => {
    expect(nextWindowLesson([lesson], at('2026-12-18T12:00:00.000Z'))).toBeNull();
  });
});
