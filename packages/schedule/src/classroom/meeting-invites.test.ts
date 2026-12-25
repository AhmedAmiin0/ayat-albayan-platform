import { describe, expect, it } from 'vitest';
import {
  addMeetingInviteesSchema,
  mayInvitePhones,
  meetingInviteeInputSchema,
  meetingInviteeOptionsQuerySchema,
  updateMeetingSchema,
} from './meeting-invites';

const phone = (value: string) => ({ kind: 'phone', phone: value });
const accepts = (value: string): boolean =>
  meetingInviteeInputSchema.safeParse(phone(value)).success;

describe('mayInvitePhones', () => {
  it('admin and sales may, any other role or none may not', () => {
    expect(['admin', 'sales'].map(mayInvitePhones)).toEqual([true, true]);
    expect(['teacher', '', null, undefined].map(mayInvitePhones)).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});

describe('a typed phone', () => {
  it('has 6 to 32 characters once trimmed', () => {
    expect([5, 6, 32, 33].map((n) => accepts('1'.repeat(n)))).toEqual([false, true, true, false]);
    expect(meetingInviteeInputSchema.parse(phone('  +966500000000 '))).toEqual(
      phone('+966500000000'),
    );
    expect(accepts('  12345  ')).toBe(false);
  });
});

describe('addMeetingInviteesSchema', () => {
  it('takes 30 at once, not 31', () => {
    const some = (length: number) => ({
      invitees: Array.from({ length }, () => phone('+966500000000')),
    });
    expect(addMeetingInviteesSchema.safeParse(some(30)).success).toBe(true);
    expect(addMeetingInviteesSchema.safeParse(some(31)).success).toBe(false);
  });
});

describe('updateMeetingSchema', () => {
  it('takes any one of its fields, and an instant with an offset', () => {
    expect(updateMeetingSchema.safeParse({ startsAt: '2026-10-13T08:00:00+03:00' }).success).toBe(
      true,
    );
    expect(updateMeetingSchema.safeParse({ durationMin: 30 }).success).toBe(true);
    expect(updateMeetingSchema.safeParse({}).error?.issues[0]?.message).toBe('empty');
  });
});

describe('meetingInviteeOptionsQuerySchema', () => {
  it('trims the search', () => {
    expect(meetingInviteeOptionsQuerySchema.parse({ q: ' ali ' })).toEqual({ q: 'ali' });
  });
});
