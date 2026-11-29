import { describe, expect, it } from 'vitest';
import { MEETING_ID } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import {
  CLOSED_PHONE,
  OPEN_PHONE,
  stored,
} from '@/modules/teaching/classroom/meetings/invites/meeting-invites.fakes';
import {
  familyMayHear,
  timesPatch,
} from '@/modules/teaching/classroom/meetings/schedule/meeting-schedule.rules';
import { movedStart } from '@/modules/teaching/classroom/meetings/schedule/meeting-schedule.service';

const START = '2026-10-06T08:00:00.000Z';
const END = '2026-10-06T09:00:00.000Z';
const family = (phone: string | null, status = 'sent') =>
  stored({
    meeting_id: MEETING_ID,
    kind: 'phone',
    phone_e164: phone,
    display_name: 'ولي أمر',
    channel: 'whatsapp',
    status,
  });
const chatTo = (allowed: string) => ({ mayChat: (phone: string) => phone === allowed });

describe('timesPatch', () => {
  it('writes both planned times together', () => {
    expect(timesPatch({ startsAt: START, plannedEndAt: END })).toEqual({
      starts_at: START,
      planned_end_at: END,
    });
  });

  it('writes no times when they do not change or one is missing', () => {
    expect(timesPatch(null)).toEqual({});
    expect(timesPatch({ startsAt: START, plannedEndAt: null })).toEqual({});
    expect(timesPatch({ startsAt: null, plannedEndAt: END })).toEqual({});
  });
});

describe('movedStart', () => {
  it('returns the new start of a move to another instant', () => {
    expect(movedStart({ startsAt: START }, '2026-10-05T12:00:00+00:00')).toBe(START);
    expect(movedStart({ startsAt: START }, null)).toBe(START);
  });

  it('is null when the start stays or does not change', () => {
    expect(movedStart({ startsAt: START }, '2026-10-06T08:00:00+00:00')).toBeNull();
    expect(movedStart({ startsAt: null }, START)).toBeNull();
    expect(movedStart(null, START)).toBeNull();
  });
});

describe('familyMayHear', () => {
  it('reaches a family that got the invitation, on a phone the caller may write to', () => {
    expect(familyMayHear(family(OPEN_PHONE), new Set([OPEN_PHONE]), chatTo(OPEN_PHONE))).toBe(true);
    expect(familyMayHear(family(OPEN_PHONE, 'window_closed'), new Set(), chatTo(OPEN_PHONE))).toBe(
      true,
    );
  });

  it('skips a phone the caller may not write to', () => {
    expect(familyMayHear(family(OPEN_PHONE), new Set([OPEN_PHONE]), chatTo(CLOSED_PHONE))).toBe(
      false,
    );
  });

  it('skips a family that never got the invitation or has no phone', () => {
    expect(familyMayHear(family(OPEN_PHONE), new Set(), chatTo(OPEN_PHONE))).toBe(false);
    expect(familyMayHear(family(null, 'window_closed'), new Set(), chatTo(''))).toBe(false);
  });
});
