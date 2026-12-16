import type { SignedUpload } from '@ab/shared';
import type { SlotUploadResult, UploadFile } from '../../../../core/http';
import type { LessonResourcesApi } from '../lesson-resources-api.types';

/** A picked file or a recorded voice note, whatever picked or recorded it. */
export interface PickedResource {
  name: string;
  mime: string;
  size: number;
  body: UploadFile['body'];
}

export interface ResourceUploadDeps {
  api: Pick<LessonResourcesApi, 'uploadUrl' | 'create'>;
  /** The app's slot upload (slotUploader over its supabase-js client, web or phone). */
  upload: (signed: SignedUpload, file: UploadFile) => Promise<SlotUploadResult>;
}

/** A file keeps its name as title unless the teacher gave one; a voice note needs its own. */
export type ResourceUploadInput =
  | { lessonId: string; kind: 'file'; file: PickedResource; title?: string }
  | { lessonId: string; kind: 'voice'; file: PickedResource; title: string; durationMs: number };
