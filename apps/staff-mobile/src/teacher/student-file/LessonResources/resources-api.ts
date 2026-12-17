import { lessonResourceWrites, lessonResourcesApi } from '@ab/client-core';
import type { QueryClient } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';
import { uploadSigned } from '@/core/lib/http/upload-slot';

/** Her lesson's resource list (docs/72 Part 7 item 5). */
export const resourcesApi = lessonResourcesApi(call);

/** Her writes from the phone; each refreshes every list of the lesson. */
export function resourceWrites(client: QueryClient) {
  const invalidate = (queryKey: readonly unknown[]) => client.invalidateQueries({ queryKey });
  return lessonResourceWrites({ call, invalidate, upload: uploadSigned });
}
