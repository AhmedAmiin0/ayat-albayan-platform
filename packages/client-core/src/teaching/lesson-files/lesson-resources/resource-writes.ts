import { lessonResourceCreateSchema } from '@ab/shared';
import { lessonResourcesApi } from './lesson-resources-api';
import { lessonResourceKeys } from './lesson-resources.keys';
import { ResourceUploadError, uploadLessonResource, type ResourceProblem } from './resource-upload';
import type { LessonResourceWrites, LinkInput, ResourceWritePorts } from './resource-writes.types';

/** Her file, voice note, link and delete on a lesson (docs/72 Part 7 item 5), web and phone. */
export function lessonResourceWrites(ports: ResourceWritePorts): LessonResourceWrites {
  const api = lessonResourcesApi(ports.call);
  const deps = { api, upload: ports.upload };
  const refresh = (_data: unknown, input: { lessonId: string }) =>
    ports.invalidate(lessonResourceKeys.ofLesson(input.lessonId));
  return {
    upload: { mutationFn: (input) => uploadLessonResource(deps, input), onSuccess: refresh },
    link: {
      mutationFn: ({ lessonId, body }) => api.create({ lessonId, body }),
      onSuccess: refresh,
    },
    remove: { mutationFn: ({ id }) => api.remove(id), onSuccess: refresh },
  };
}

/** A link's body checked as the API checks it (https, a title); null when it would be refused. */
export function linkBody(title: string, url: string): LinkInput['body'] | null {
  const parsed = lessonResourceCreateSchema.safeParse({ kind: 'link', title, url: url.trim() });
  return parsed.success && parsed.data.kind === 'link' ? parsed.data : null;
}

/** Why an upload failed, as the screens say it (a refusal before it left, or the upload). */
export const uploadProblem = (error: unknown): ResourceProblem =>
  error instanceof ResourceUploadError ? error.problem : 'failed';
