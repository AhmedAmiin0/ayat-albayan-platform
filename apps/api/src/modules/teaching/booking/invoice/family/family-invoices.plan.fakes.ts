// Test-only data for invoicePlan: two families, two children each (R-PAY-03).
import { HttpException } from '@nestjs/common';
import type { FamilyMember } from '@/modules/teaching/booking/core/types';
import { IDS } from '@/modules/teaching/booking/booking.fakes';

export const S4 = '88888888-8888-4888-8888-888888888888';
export const RIYADH = '+966552147730';
export const CAIRO = '+201001234567';
export const RIYADH_KIDS = [
  { studentId: IDS.s1, guardianId: IDS.g1, phone: RIYADH },
  { studentId: IDS.s2, guardianId: IDS.g1, phone: RIYADH },
];
export const CAIRO_KIDS = [
  { studentId: IDS.s3, guardianId: IDS.g2, phone: CAIRO },
  { studentId: S4, guardianId: IDS.g2, phone: CAIRO },
];
export const file = (name: string) => ({ source: 'upload', path: `req/${name}.png` }) as const;

/** What BookingParties.resolve gives for these members, in the body's order. */
export const whoOf = (members: readonly FamilyMember[]) => ({
  members: [...members],
  booked: members.map((m) => ({
    name: m.studentId,
    guardian: { id: m.guardianId, phone_e164: m.phone, tz: 'Asia/Riyadh' },
  })),
});

interface Body {
  code: string;
  message: string;
  studentId?: string;
}

/** The 400 body `run` throws. */
export function bodyOf(run: () => unknown): Body {
  try {
    run();
  } catch (e) {
    if (e instanceof HttpException) return e.getResponse() as Body;
  }
  throw new Error('expected an HttpException');
}

/** The 400 code `run` throws. */
export const codeOf = (run: () => unknown): string => bodyOf(run).code;
