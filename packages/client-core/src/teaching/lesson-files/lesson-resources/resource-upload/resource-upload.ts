import {
  lessonResourceCreateSchema,
  lessonResourceUploadSchema,
  type LessonResourceView,
} from '@ab/shared';
import { z } from 'zod';
import { resourceProblemSchema, type ResourceProblem } from './resource-upload.schemas';
import type { ResourceUploadDeps, ResourceUploadInput } from './resource-upload.types';

// Sign → upload → create, web and phone alike: checked here as the API checks it (type, the
// type's cap, a voice note is audio), the app's own slot upload, then the resource row.

/** A refusal before or during the upload, by its problem. */
export class ResourceUploadError extends Error {
  readonly problem: ResourceProblem;

  constructor(problem: ResourceProblem) {
    super(problem);
    this.problem = problem;
  }
}

/** The shared contract's refusals, by their message. */
const PROBLEM_OF = z.record(z.string(), resourceProblemSchema).readonly().decode({
  attachment_type: 'type',
  attachment_too_large: 'too_large',
});

const problemOf = (error: z.ZodError): ResourceProblem =>
  PROBLEM_OF[error.issues[0]?.message ?? ''] ?? 'type';

type Slot = Pick<ResourceUploadInput, 'kind'> & { mime: string; size: number };
const checked = (slot: Slot) =>
  lessonResourceUploadSchema.safeParse({ kind: slot.kind, mime: slot.mime, size: slot.size });

/** null when the file may go; else the reason the screen shows. */
export function resourceProblem(slot: Slot): ResourceProblem | null {
  const parsed = checked(slot);
  return parsed.success ? null : problemOf(parsed.error);
}

const bodyOf = (input: ResourceUploadInput, path: string) => {
  const { file } = input;
  const stored = { mime: file.mime, size: file.size, path };
  const voice = input.kind === 'voice';
  const extra = voice
    ? { kind: 'voice', title: input.title, duration_ms: Math.round(input.durationMs) }
    : { kind: 'file', name: file.name, title: input.title };
  return lessonResourceCreateSchema.parse({ ...stored, ...extra });
};

/** Slot, upload, create; throws ResourceUploadError on a refusal or a failed upload. */
export async function uploadLessonResource(
  deps: ResourceUploadDeps,
  input: ResourceUploadInput,
): Promise<LessonResourceView> {
  const parsed = checked({ kind: input.kind, mime: input.file.mime, size: input.file.size });
  if (!parsed.success) throw new ResourceUploadError(problemOf(parsed.error));
  const signed = await deps.api.uploadUrl({ lessonId: input.lessonId, file: parsed.data });
  const bytes = { body: input.file.body, contentType: parsed.data.mime };
  const { error } = await deps.upload(signed, bytes);
  if (error) throw new ResourceUploadError('failed');
  return deps.api.create({ lessonId: input.lessonId, body: bodyOf(input, signed.path) });
}
