import type { LessonResourceCreate, LessonResourceView } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { ResourceUploadDeps, ResourceUploadInput } from './resource-upload';

/** `invalidate`: the app's QueryClient.invalidateQueries by key; `upload`: its slot upload. */
export interface ResourceWritePorts {
  call: Call;
  invalidate: (key: readonly unknown[]) => Promise<void>;
  upload: ResourceUploadDeps['upload'];
}

interface Write<I, O> {
  mutationFn: (input: I) => Promise<O>;
  /** Every list of the lesson's resources reads again. */
  onSuccess: (data: unknown, input: I) => Promise<void>;
}

export interface LinkInput {
  lessonId: string;
  body: Extract<LessonResourceCreate, { kind: 'link' }>;
}

/** TanStack mutation options of the teacher's resource writes. */
export interface LessonResourceWrites {
  upload: Write<ResourceUploadInput, LessonResourceView>;
  link: Write<LinkInput, LessonResourceView>;
  remove: Write<{ id: string; lessonId: string }, unknown>;
}
