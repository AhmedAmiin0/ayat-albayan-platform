import { defineRoute } from '@ab/core';
import { roomEventReportSchema } from './room-events.schemas';

/** A room page's trace line, staff and guests alike (no login); 204, 429 when hammered. */
export const roomEventRoutes = {
  report: defineRoute({
    method: 'POST',
    path: '/public/classroom/events',
    body: roomEventReportSchema,
    response: 'empty',
    isPublic: true,
    tags: ['classroom'],
  }),
};
