import { describe, expect, it } from 'vitest';
import { bookingBodySchema } from './booking-request';

const T = '6f1c2b8e-0d0a-4c8e-9a51-2a6b0f6d9e11';
const S1 = '0b7c6a52-6a7e-4b38-9a3f-1c2d3e4f5a61';
const SUB = '7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const COURSE = {
  kind: 'package',
  studentIds: [S1],
  teacherId: T,
  byday: [5, 6],
  startTimeLocal: '09:00',
  tz: 'Asia/Riyadh',
  durationMin: 45,
  startsOn: '2026-12-25',
  package: '8',
};

describe('BookingRequest: the course of a package (subscriptionId)', () => {
  it('keeps the package an existing student books the days of', () => {
    expect(bookingBodySchema.parse({ ...COURSE, subscriptionId: SUB })).toMatchObject({
      subscriptionId: SUB,
    });
  });

  it('stays optional: a booking without it is unchanged', () => {
    expect(bookingBodySchema.parse(COURSE)).not.toHaveProperty('subscriptionId');
  });

  it('refuses an id that is not a uuid', () => {
    expect(bookingBodySchema.safeParse({ ...COURSE, subscriptionId: 'x' }).success).toBe(false);
  });
});
