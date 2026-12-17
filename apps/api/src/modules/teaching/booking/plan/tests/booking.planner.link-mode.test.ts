import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakePlanner, leadRequest, NOW, TEACHER } from '@/modules/teaching/booking/booking.fakes';

// settings.meeting_link_auto never changes what the family is sent: the lesson's stored link
// (docs/71 Part 3); the lesson rows keep it either way.

describe('BookingPlanner — meeting link mode', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('static (the default): the confirmation carries the teacher\'s Jitsi room', async () => {
    const { payload } = await fakePlanner().planner.prepare(leadRequest());
    expect(payload.messages[0]).toMatchObject({ template_key: 'booking_confirmation', template_params: { button: 'ab-abrar' } });
    expect(payload.lessons[0]?.meeting_link).toBe(TEACHER.meeting_link);
  });

  it('auto: the same confirmation with the fixed link, which the lesson still holds', async () => {
    const { planner } = fakePlanner({ meeting_link_auto: true });
    const { payload, invoiceMaxBytes } = await planner.prepare(leadRequest());
    expect(payload.messages).toEqual([
      {
        guardian_id: null,
        phone_e164: '+966501234567',
        template_key: 'booking_confirmation',
        template_params: { '1': 'رِيم', '2': 'الأحد 4 أكتوبر 17:00', button: 'ab-abrar' },
      },
    ]);
    expect(payload.lessons[0]?.meeting_link).toBe(TEACHER.meeting_link);
    expect(payload.rule.meeting_link).toBeNull();
    expect(invoiceMaxBytes).toBe(10 * 1024 * 1024);
  });

  it('auto: an explicit Meet link of the booking is kept on the lessons and sent', async () => {
    const link = 'https://meet.google.com/abc-defg-hij';
    const { payload } = await fakePlanner({ meeting_link_auto: true }).planner.prepare(leadRequest({ meetingLink: link }));
    expect(payload.messages[0]?.template_key).toBe('booking_confirmation_meet');
    expect(payload.lessons[0]?.meeting_link).toBe(link);
    expect(payload.rule.meeting_link).toBe(link);
  });
});
