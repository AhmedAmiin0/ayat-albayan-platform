import { lessonResourceWrites, lessonResourcesApi } from '@ab/client-core';
import type { QueryClient } from '@tanstack/react-query';
import { call } from '@ab/web-kit';
import { uploadSigned } from '@/lib/storage/upload-slot';

/** Her lesson's resource list (docs/72 Part 7 item 5). */
export const resourcesApi = lessonResourcesApi(call);

/** Her writes on it, each refreshing every list of the lesson (hers, staff's, the family's). */
export const resourceWrites = (client: QueryClient) =>
  lessonResourceWrites({
    call,
    upload: uploadSigned,
    invalidate: (queryKey) => client.invalidateQueries({ queryKey }),
  });
