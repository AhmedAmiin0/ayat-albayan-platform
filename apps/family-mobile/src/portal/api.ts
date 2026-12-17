import {
  lessonResourcesApi,
  portalLessonSends,
  portalQueries,
  portalSends,
  portalSlotsQuery,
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
