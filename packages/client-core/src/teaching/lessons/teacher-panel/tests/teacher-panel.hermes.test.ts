import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { familyRequestsOf, lastHeldOf } from '../teacher-panel';
import {
  aPanelLesson,
  aPanelStudent,
  aProposal,
  NOW,
  OTHER,
  STUDENT,
} from '../testing/panel-lesson.builder';

// The phones' Hermes (React Native 0.86.3) has no Array.prototype.toSorted and Node has it, so
// these tests take it away to run the panel as the phones do.
const toSorted = Object.getOwnPropertyDescriptor(Array.prototype, 'toSorted') ?? {};
const on = (day: string) => `2026-12-${day}T14:00:00.000Z`;

beforeEach(() => {
  Reflect.deleteProperty(Array.prototype, 'toSorted');
});
afterEach(() => {
  Object.defineProperty(Array.prototype, 'toSorted', toSorted);
});

describe('teacher panel on an engine without Array.prototype.toSorted', () => {
  it('the engine here really lacks it', () => {
    expect(Reflect.has(Array.prototype, 'toSorted')).toBe(false);
  });

  it('the student file opens with no lessons yet, or none loaded', () => {
    expect(familyRequestsOf([], STUDENT)).toEqual([]);
    expect(familyRequestsOf(undefined, STUDENT)).toEqual([]);
  });

  it('family requests on this student come soonest lesson first', () => {
    const family = aProposal('family');
    const lessons = [
      aPanelLesson('l3', { starts_at: on('25'), pending_proposal: family }),
      aPanelLesson('l1', { starts_at: on('20'), pending_proposal: family }),
      aPanelLesson('l2', { starts_at: on('19'), pending_proposal: aProposal('teacher') }),
      aPanelLesson('l4', { pending_proposal: family, students: [aPanelStudent(OTHER)] }),
    ];
    expect(familyRequestsOf(lessons, STUDENT).map((r) => r.lessonId)).toEqual(['l1', 'l3']);
  });

  it('the last held lesson is the latest one before now, whatever the list order', () => {
    const lessons = [
      aPanelLesson('late', { starts_at: on('10'), status: 'late' }),
      aPanelLesson('old', { starts_at: on('01'), status: 'completed' }),
      aPanelLesson('mid', { starts_at: on('05'), status: 'completed' }),
    ];
    expect(lastHeldOf(lessons, STUDENT, NOW)?.id).toBe('late');
    expect(lastHeldOf([], STUDENT, NOW)).toBeNull();
    expect(lastHeldOf(undefined, STUDENT, NOW)).toBeNull();
  });
});
