import { describe, expect, it } from 'vitest';
import { at, sampleLesson } from '@/modules/messaging/reminders/reminders.fakes';
import { needsConfirmation } from './confirmation';
import { planReminders } from './reminders.plan';

const seat = sampleLesson({ rule: { counted_on: 'seat' } });
const DAY_BEFORE = '2026-10-03T14:00:00Z';
const HOUR_BEFORE = '2026-10-04T13:00:00Z';
const keysOf = (lesson: typeof seat, now: string) =>
  planReminders({
    lessons: [lesson],
    minutesBefore: 60,
    dayBefore: true,
    origin: '',
    now: at(now),
  }).map((r) => r.dedup_key);

describe('a lesson of a group course (docs/12 §7)', () => {
  it('sends no day-before text: its two buttons ask one family to answer for all', () => {
    expect(keysOf(seat, DAY_BEFORE)).toEqual([]);
    const counted = sampleLesson({ rule: { counted_on: 'package' } });
    expect(keysOf(counted, DAY_BEFORE)).toHaveLength(2);
  });

  it('still sends the same-day text to every family and to the teacher', () => {
    expect(keysOf(seat, HOUR_BEFORE)).toEqual([
      'lesson_reminder:lesson-1:g-riyadh',
      'lesson_reminder:lesson-1:g-london',
      'teacher_lesson_reminder:lesson-1:t-1',
    ]);
  });

  it('never needs a confirmation, so the office is not asked for one', () => {
    const when = { now: at(HOUR_BEFORE), minutesBefore: 60 };
    const own = sampleLesson({ id: 'own', rule: null });
    expect(needsConfirmation([seat, own], when).map((l) => l.id)).toEqual(['own']);
  });
});
