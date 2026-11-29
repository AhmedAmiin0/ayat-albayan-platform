import { describe, expect, it } from 'vitest';
import { bookingRequest, IDS, leadRequest } from '@/modules/teaching/booking/booking.fakes';
import { isLeadBooking } from './booking-request.branch';

describe('isLeadBooking: which of the two booking shapes a parsed request has', () => {
  it('a lead with a new student and guardian is the lead path', () => {
    expect(isLeadBooking(leadRequest())).toBe(true);
  });

  it('existing students are not the lead path, with or without a lead id', () => {
    expect(isLeadBooking(bookingRequest())).toBe(false);
    expect(isLeadBooking(bookingRequest({ leadId: IDS.lead }))).toBe(false);
  });
});
