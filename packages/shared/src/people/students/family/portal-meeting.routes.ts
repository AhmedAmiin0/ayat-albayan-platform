import { defineRoute } from '@ab/core';
import { roomJoinResultSchema } from '@ab/schedule';
import { z } from 'zod';

/**
 * A meeting the student was invited to, opened from its chat card (docs/72 Part 7 item 8). The api
 * answers 404 unless `:id` is the login's own student and that student is on the meeting's list.
 */
export const portalMeetingRoutes = {
  /** A guest in the meeting's room; 410 once it ended, 403/410 outside a scheduled one's window. */
  join: defineRoute({
    method: 'POST',
    path: '/portal/students/:id/meetings/:meetingId/join',
    params: z.object({ id: z.uuid(), meetingId: z.uuid() }),
    response: roomJoinResultSchema,
    permissions: ['self.portal'],
    tags: ['portal'],
  }),
};
