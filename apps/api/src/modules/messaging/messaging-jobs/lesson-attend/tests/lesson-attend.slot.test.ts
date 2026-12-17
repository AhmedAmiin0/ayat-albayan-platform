import { describe, expect, it } from 'vitest';
import { attendSlot } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.plan';
import { STARTS_AT, timing } from './lesson-attend.builder';

// docs/76 §5: T = 12:00, lead 60, first 10, second 5.

describe('attendSlot', () => {
  it.each([
    ['10:59:00', null],
    ['10:59:59', null],
    ['11:00:00', 'ask'],
    ['11:49:59', 'ask'],
    ['11:50:00', 'ring1'],
    ['11:54:59', 'ring1'],
    ['11:55:00', 'ring2'],
    ['11:59:59', 'ring2'],
    ['12:00:00', null],
    ['12:05:00', null],
  ] as const)('at %s → %s', (hhmmss, slot) => {
    expect(attendSlot(STARTS_AT, timing(hhmmss))).toBe(slot);
  });

  it('a lead at or under the first ring never asks: ring 1 is the first notice', () => {
    expect(attendSlot(STARTS_AT, timing('11:52:00', { askLeadMin: 10 }))).toBe('ring1');
    expect(attendSlot(STARTS_AT, timing('11:50:00', { askLeadMin: 10 }))).toBe('ring1');
    expect(attendSlot(STARTS_AT, timing('11:49:59', { askLeadMin: 10 }))).toBeNull();
    expect(attendSlot(STARTS_AT, timing('11:45:00', { askLeadMin: 8 }))).toBeNull();
  });

  it('follows the configured rings', () => {
    const t = { firstMin: 20, secondMin: 2 };
    expect(attendSlot(STARTS_AT, timing('11:40:00', t))).toBe('ring1');
    expect(attendSlot(STARTS_AT, timing('11:39:59', t))).toBe('ask');
    expect(attendSlot(STARTS_AT, timing('11:58:00', t))).toBe('ring2');
    expect(attendSlot(STARTS_AT, timing('11:57:59', t))).toBe('ring1');
  });
});
