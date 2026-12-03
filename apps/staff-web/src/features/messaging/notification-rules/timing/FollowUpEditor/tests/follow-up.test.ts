import { describe, expect, it } from 'vitest';
import { MAX_FOLLOW_UPS } from '@/features/messaging/notification-rules/rule-timing';
import {
  canAdd,
  removable,
  withHour,
  withNextHour,
  withoutHour,
} from '@/features/messaging/notification-rules/timing/FollowUpEditor/follow-up';
import type { FollowUp } from '@/features/messaging/notification-rules/timing/FollowUpEditor/FollowUpEditor.types';

const draft = (hours: string[]): FollowUp =>
  ({ kind: 'follow_up_slots', hours, from: '2', to: '7' }) satisfies FollowUp;

describe('follow-up hours', () => {
  it('replaces and removes one hour by its place', () => {
    expect(withHour(draft(['24', '48']), 1, '30').hours).toEqual(['24', '30']);
    expect(withoutHour(draft(['24', '48']), 1).hours).toEqual(['24']);
  });

  it('adds a day after the last one, capped at 720', () => {
    expect(withNextHour(draft(['24'])).hours).toEqual(['24', '48']);
    expect(withNextHour(draft(['710'])).hours).toEqual(['710', '720']);
  });

  it('starts from zero when the list is empty or the last hour is not a number', () => {
    expect(withNextHour(draft([])).hours).toEqual(['24']);
    expect(withNextHour(draft(['x'])).hours).toEqual(['x', '24']);
  });

  it('removes only the last of two or more', () => {
    expect(removable(['24'], 0)).toBe(false);
    expect(removable(['24', '48'], 0)).toBe(false);
    expect(removable(['24', '48'], 1)).toBe(true);
  });

  it('adds until the maximum', () => {
    expect(canAdd(Array.from({ length: MAX_FOLLOW_UPS - 1 }, () => '1'))).toBe(true);
    expect(canAdd(Array.from({ length: MAX_FOLLOW_UPS }, () => '1'))).toBe(false);
  });
});
