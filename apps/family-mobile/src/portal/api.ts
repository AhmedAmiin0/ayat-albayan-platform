import {
  lessonResourcesApi,
  lessonWindowQueryOptions,
  portalLessonSends,
  portalQueries,
  portalSends,
  portalSlotsQuery,
  runningLessonQueryOptions,
} from '@ab/client-core';
import { call } from '@ab/mobile-kit';

// The family portal's reads and writes (docs/50 §7): routes, schemas and rules live in
// @ab/client-core (the web portal binds the same ones); this binds them to the app's API client.

const client = call;

export const portal = portalQueries(client);
export const portalSend = portalSends(client);
export const portalLessonSend = portalLessonSends(client);
export const familySlotsQuery = portalSlotsQuery(client);
export const portalResources = lessonResourcesApi(client);

/** The family chat's lesson reads (docs/72 Part 7 items 3 and 4). */
export function chatLessonQueries(studentId: string) {
  const ref = { audience: 'portal', studentId } as const;
  return {
    running: runningLessonQueryOptions(client, ref),
    window: lessonWindowQueryOptions(client, ref),
  };
}
