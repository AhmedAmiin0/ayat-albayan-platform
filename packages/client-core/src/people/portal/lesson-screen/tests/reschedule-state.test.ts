import { describe, expect, it } from 'vitest';
import { cardOptions, rescheduleState } from '../reschedule-state';
import { aPortalLesson } from './lesson-screen.builder';

const NOW = new Date('2026-11-16T10:00:00Z');

describe('«طلب تغيير الموعد» on the student lesson screen (docs/72 Part 7 item 2)', () => {
  it('an own open lesson: the request can be made', () => {
    expect(rescheduleState(aPortalLesson().build(), NOW)).toEqual({ kind: 'open' });
  });

  it('a waiting request: pending with the asked start, withdraw offered', () => {
    const lesson = aPortalLesson().pending('2026-11-18T14:30:00.000Z').build();
    expect(rescheduleState(lesson, NOW)).toEqual({
      kind: 'pending',
      proposedStartsAt: '2026-11-18T14:30:00.000Z',
    });
  });

  it('a declined request can be asked again', () => {
    const lesson = aPortalLesson().rejected().build();
    expect(rescheduleState(lesson, NOW)).toEqual({ kind: 'open' });
  });

  it('nothing to offer: no lesson, a group lesson, a started lesson or an older API', () => {
    const started = new Date('2026-11-17T15:31:00Z');
    expect(rescheduleState(null, NOW)).toEqual({ kind: 'none' });
    expect(rescheduleState(aPortalLesson().group().build(), NOW)).toEqual({ kind: 'none' });
    expect(rescheduleState(aPortalLesson().build(), started)).toEqual({ kind: 'none' });
    expect(rescheduleState(aPortalLesson().withoutFamily().build(), NOW)).toEqual({
      kind: 'none',
    });
  });
});

describe('the next lesson card’s own options', () => {
  it('leave the request and its withdraw to the section below the card', () => {
    expect(cardOptions(aPortalLesson().build(), NOW)).toEqual(['confirm', 'decline']);
    const pending = aPortalLesson().pending('2026-11-18T14:30:00.000Z').build();
    expect(cardOptions(pending, NOW)).toEqual(['confirm', 'decline']);
  });

  it('none once the lesson started', () => {
    expect(cardOptions(aPortalLesson().build(), new Date('2026-11-17T15:31:00Z'))).toEqual([]);
  });
});
