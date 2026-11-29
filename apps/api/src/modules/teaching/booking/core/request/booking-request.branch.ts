import type { BookingRequest } from '@ab/shared';
import { z } from 'zod';
import type { LeadBooking } from './booking-request.branch.types';

// The request is already parsed by bookingRequestSchema, whose two shapes are exclusive: only the
// lead path carries a newStudent.
const leadShape = z.looseObject({ newStudent: z.looseObject({}) });

export const isLeadBooking = (req: BookingRequest): req is LeadBooking =>
  leadShape.safeParse(req).success;
