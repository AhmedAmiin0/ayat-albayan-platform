import { defineRoute, id } from '@ab/core';
import { z } from 'zod';
import { channelMediaPageSchema, channelMediaQuerySchema } from './channel-media-tabs.schemas';

const tags = ['student-channels'] as const;

/** The teacher's and the family's saved media of one chat (the thread's own access rules). */
export const channelMediaRoutes = {
  teacher: defineRoute({
    method: 'GET',
    path: '/teachers/me/channels/:studentId/media',
    params: z.object({ studentId: id() }),
    query: channelMediaQuerySchema,
    response: channelMediaPageSchema,
    permissions: ['self.teacher'],
    tags,
  }),
  portal: defineRoute({
    method: 'GET',
    path: '/portal/students/:id/channel/media',
    params: z.object({ id: id() }),
    query: channelMediaQuerySchema,
    response: channelMediaPageSchema,
    permissions: ['self.portal'],
    tags,
  }),
};
