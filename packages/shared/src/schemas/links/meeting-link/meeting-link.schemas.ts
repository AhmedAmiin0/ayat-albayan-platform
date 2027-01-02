import { z } from 'zod';

/** A meeting invitation's personal token: 32 random bytes as base64url. */
export const meetingLinkToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

export const staffMeetingBy = z.enum(['id', 'token']);

/**
 * What a staff member's link names the meeting by: its own id, which opens nothing without a staff
 * sign-in, or an invitee's personal token, which lets whoever holds it in as a guest.
 */
export const staffMeetingKeySchema = z.union([
  z.uuid().transform((key) => ({ by: staffMeetingBy.enum.id, key })),
  meetingLinkToken.transform((key) => ({ by: staffMeetingBy.enum.token, key })),
]);
export type StaffMeetingLink = z.infer<typeof staffMeetingKeySchema>;
