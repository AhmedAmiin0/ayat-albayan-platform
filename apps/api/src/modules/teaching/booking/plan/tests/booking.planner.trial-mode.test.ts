import type { AcademySettings } from '@ab/settings';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bookingRequest,
  fakePlanner,
  leadRequest,
  NOW,
  TEACHER,
} from '@/modules/teaching/booking/booking.fakes';

// A trial booking's confirmation follows settings.trial_lessons_platform, a package booking
// settings.meeting_link_auto; the booked teacher's own meeting_mode wins over both.

const TRIAL_ON = { meeting_link_auto: false, trial_lessons_platform: true };
const TRIAL_OFF = { meeting_link_auto: true, trial_lessons_platform: false };

const keyOf = async (
  settings: Partial<AcademySettings>,
  input: { trial: boolean; mode?: string | null },
): Promise<string | undefined> => {
  const { planner, queries } = fakePlanner(settings);
  queries.teacher.mockResolvedValue({ ...TEACHER, meeting_mode: input.mode ?? null });
  const req = input.trial ? leadRequest() : bookingRequest();
  const { payload } = await planner.prepare(req);
  expect(payload.lessons[0]?.meeting_link).toBe(TEACHER.meeting_link);
  return payload.messages[0]?.template_key;
};

describe('BookingPlanner — trial meeting mode', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('trial switch on, academy default off: a trial confirms as the platform variant', async () => {
    expect(await keyOf(TRIAL_ON, { trial: true })).toBe('booking_confirmation_plain');
  });

  it('the registry defaults: a trial goes to our classroom', async () => {
    expect(await keyOf({}, { trial: true })).toBe('booking_confirmation_plain');
  });

  it('trial switch off, academy default on: a trial confirms with the fixed link', async () => {
    expect(await keyOf(TRIAL_OFF, { trial: true })).toBe('booking_confirmation');
  });

  it('a package booking ignores the trial switch and follows meeting_link_auto', async () => {
    expect(await keyOf(TRIAL_ON, { trial: false })).toBe('booking_confirmation');
    expect(await keyOf(TRIAL_OFF, { trial: false })).toBe('booking_confirmation_plain');
  });

  it("the teacher's own mode wins over the trial switch", async () => {
    expect(await keyOf(TRIAL_ON, { trial: true, mode: 'static' })).toBe('booking_confirmation');
    expect(await keyOf(TRIAL_OFF, { trial: true, mode: 'platform' })).toBe(
      'booking_confirmation_plain',
    );
  });
});
