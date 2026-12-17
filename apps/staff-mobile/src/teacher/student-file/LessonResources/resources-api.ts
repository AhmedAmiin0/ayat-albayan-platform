import { lessonResourceKeys, lessonResourcesApi } from '@ab/client-core';
import type { QueryClient } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';

/** Her lesson's resources: the list, the slot, the row and the delete (docs/72 Part 7 item 5). */
export const resourcesApi = lessonResourcesApi(call);

/** Every list of the lesson's resources: hers, the staff's and the family's. */
export const refreshResources = (client: QueryClient, lessonId: string) =>
  client.invalidateQueries({ queryKey: lessonResourceKeys.ofLesson(lessonId) });
