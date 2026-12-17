import { z } from 'zod';
import { lessonResourceKindSchema } from '../../messaging';

// The lesson-resources bucket's rules (migration 20261218000300): the API, the bucket and every
// client check the same types and caps, so a file refused here is refused everywhere.

const MiB = 1024 * 1024;

export const LESSON_RESOURCE_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'audio/mp4',
  'audio/aac',
  'audio/mpeg',
  'audio/ogg',
  'audio/webm',
] as const;
export const lessonResourceMimeSchema = z.enum(LESSON_RESOURCE_MIMES, {
  message: 'attachment_type',
});
export type LessonResourceMime = z.infer<typeof lessonResourceMimeSchema>;

/** The kinds that hold an uploaded object; a link holds a URL only. */
export const lessonStoredKindSchema = lessonResourceKindSchema.exclude(['link']);
export type LessonStoredKind = z.infer<typeof lessonStoredKindSchema>;

const mimeRuleSchema = z.object({ maxBytes: z.int().positive(), voice: z.boolean() });

/** Each type's cap, and whether a voice note may be of that type (audio only). */
export const LESSON_RESOURCE_RULES = z
  .record(lessonResourceMimeSchema, mimeRuleSchema)
  .readonly()
  .decode({
    'image/jpeg': { maxBytes: 10 * MiB, voice: false },
    'image/png': { maxBytes: 10 * MiB, voice: false },
    'image/webp': { maxBytes: 10 * MiB, voice: false },
    'application/pdf': { maxBytes: 20 * MiB, voice: false },
    'audio/mp4': { maxBytes: 10 * MiB, voice: true },
    'audio/aac': { maxBytes: 10 * MiB, voice: true },
    'audio/mpeg': { maxBytes: 10 * MiB, voice: true },
    'audio/ogg': { maxBytes: 10 * MiB, voice: true },
    'audio/webm': { maxBytes: 10 * MiB, voice: true },
  });

/** The bucket's file_size_limit: the largest cap of any type. */
export const LESSON_RESOURCE_MAX_BYTES = 20 * MiB;
export const LESSON_RESOURCE_TITLE_MAX = 120;
export const LESSON_RESOURCE_URL_MAX = 2000;
/** A voice note longer than an hour is not a voice note. */
export const LESSON_VOICE_MAX_MS = 3_600_000;

interface StoredFile {
  kind: LessonStoredKind;
  mime: LessonResourceMime;
  size: number;
}

const withinCap = (f: StoredFile): boolean => f.size <= LESSON_RESOURCE_RULES[f.mime].maxBytes;
const voiceIsAudio = (f: StoredFile): boolean =>
  f.kind === 'file' || LESSON_RESOURCE_RULES[f.mime].voice;

export const storedFileFields = {
  kind: lessonStoredKindSchema,
  mime: lessonResourceMimeSchema,
  size: z.int().min(1).max(LESSON_RESOURCE_MAX_BYTES, { message: 'attachment_too_large' }),
};

/** Refinements every stored-file body shares: its type's cap, and a voice note is audio. */
export const storedFileChecks = <T extends z.ZodType<StoredFile>>(schema: T): T =>
  schema
    .refine(withinCap, { message: 'attachment_too_large', path: ['size'] })
    .refine(voiceIsAudio, { message: 'attachment_type', path: ['mime'] });

/** POST …/resources/upload-url: the file about to be uploaded (→ SignedUpload). */
export const lessonResourceUploadSchema = storedFileChecks(z.object(storedFileFields));
export type LessonResourceUpload = z.output<typeof lessonResourceUploadSchema>;
