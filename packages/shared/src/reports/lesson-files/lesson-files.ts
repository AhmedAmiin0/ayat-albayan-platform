import { z } from 'zod';
import { attachmentUploadSchema } from '../schema';

// Lesson files (migration 20261117150200) in the report-attachments bucket, 25 MiB cap.

/** A homework sheet, a teacher's voice note, a whiteboard snapshot, or other teacher material. */
export const LESSON_FILE_KINDS = ['homework', 'voice_note', 'whiteboard', 'material'] as const;
export const lessonFileKindSchema = z.enum(LESSON_FILE_KINDS);
export type LessonFileKind = z.infer<typeof lessonFileKindSchema>;

/** How a client shows the file: a picture, a PDF, the audio player, or a file to download. */
export const LESSON_FILE_MEDIA = ['image', 'pdf', 'audio', 'file'] as const;
export type LessonFileMedia = (typeof LESSON_FILE_MEDIA)[number];

const MEDIA_BY_TOP: Readonly<Record<string, LessonFileMedia>> = { image: 'image', audio: 'audio' };

/** By the mime's top type; anything else the bucket admits is a PDF. */
export function lessonFileMediaOf(mime: string): LessonFileMedia {
  return MEDIA_BY_TOP[mime.split('/')[0] ?? ''] ?? 'pdf';
}

const title = z.string().trim().min(1).max(120);

/**
 * One lesson file as staff see it; no storage path (a signed link is minted per tap). A kind or
 * medium that a later api added reads as teacher material and a plain file.
 */
export const lessonFileViewSchema = z.object({
  id: z.string(),
  lesson_id: z.string(),
  kind: lessonFileKindSchema.catch('material'),
  title: z.string().nullable(),
  mime: z.string(),
  size: z.number(),
  media: z.enum(LESSON_FILE_MEDIA).catch('file'),
  visible_to_family: z.boolean(),
  created_at: z.string(),
});
export type LessonFileView = z.output<typeof lessonFileViewSchema>;

/** POST /lessons/:id/files/upload-url: the file's type, size and kind (checked before signing). */
export const lessonFileUploadSchema = attachmentUploadSchema.extend({
  kind: lessonFileKindSchema,
});
export type LessonFileUpload = z.output<typeof lessonFileUploadSchema>;

/** POST /lessons/:id/files: registers the uploaded object under this lesson. */
export const lessonFileRegisterSchema = lessonFileUploadSchema.extend({
  path: z.string().min(1),
  title: title.optional(),
  visible_to_family: z.boolean().default(true),
});
export type LessonFileRegister = z.output<typeof lessonFileRegisterSchema>;

/** Toggles whether the student and guardian see the file. */
export const lessonFileVisibilitySchema = z.object({ visible: z.boolean() });
export type LessonFileVisibility = z.output<typeof lessonFileVisibilitySchema>;
