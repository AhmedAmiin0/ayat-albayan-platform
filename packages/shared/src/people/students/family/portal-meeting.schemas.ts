import { z } from 'zod';

/** A meeting a family's student was invited to: the portal join's ids (docs/72 Part 7 item 8). */
export const portalMeetingRefSchema = z.object({ studentId: z.uuid(), meetingId: z.uuid() });
export type PortalMeetingRef = z.infer<typeof portalMeetingRefSchema>;
