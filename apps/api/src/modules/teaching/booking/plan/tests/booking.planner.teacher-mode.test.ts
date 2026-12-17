import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakePlanner, leadRequest, NOW, TEACHER } from '@/modules/teaching/booking/booking.fakes';

// The family keeps the stored link whatever the teacher's meeting mode (docs/71 Part 3): the
// classroom reaches families only as lesson_join_link.

const MODES = [
  ['platform', false],
  ['platform', true],
  ['static', true],
  [null, true],
  [null, false],
] as const;

describe('BookingPlanner — per-teacher meeting mode', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it.each(MODES)('mode %s, academy auto %s: the confirmation names the stored link', async (mode, auto) => {
    const { planner, queries } = fakePlanner({ meeting_link_auto: auto });
    queries.teacher.mockResolvedValue({ ...TEACHER, meeting_mode: mode });
    const { payload } = await planner.prepare(leadRequest());
    expect(payload.messages[0]).toMatchObject({
      template_key: 'booking_confirmation',
      template_params: { button: 'ab-abrar' },
    });
    expect(payload.lessons[0]?.meeting_link).toBe(TEACHER.meeting_link);
  });

  it('a platform teacher with a Meet link: booking_confirmation_meet with its code', async () => {
    const { planner, queries } = fakePlanner();
    queries.teacher.mockResolvedValue({ ...TEACHER, meeting_mode: 'platform' });
    const link = 'https://meet.google.com/abc-defg-hij';
    const { payload } = await planner.prepare(leadRequest({ meetingLink: link }));
    expect(payload.messages[0]).toMatchObject({
      template_key: 'booking_confirmation_meet',
      template_params: { button: 'abc-defg-hij' },
    });
  });

  it('a platform teacher without any link: the plain confirmation', async () => {
    const { planner, queries } = fakePlanner();
    queries.teacher.mockResolvedValue({ ...TEACHER, meeting_link: null, meeting_mode: 'platform' });
    const { payload } = await planner.prepare(leadRequest());
    expect(payload.messages[0]?.template_key).toBe('booking_confirmation_plain');
  });
});
