import { z } from 'zod';
import { cleanFileName, lessonResourceKindSchema } from '../../messaging';
import {
  LESSON_RESOURCE_TITLE_MAX,
  LESSON_RESOURCE_URL_MAX,
  LESSON_VOICE_MAX_MS,
  storedFileChecks,
  storedFileFields,
} from './lesson-resource-limits.schemas';

// A lesson's resources (docs/72 Part 7 item 5). The teacher gives every title; it is shown to the
// family as given, minus control and bidi characters (a spoofed «‮fdp.exe»). A file's title
// defaults to its cleaned file name. No body or view carries a person's name or phone.

const cleaned = (max: number) =>
  z
    .string()
    .max(1000)
    .transform((raw) => cleanFileName(raw, max))
    .pipe(z.string().min(1));

const title = cleaned(LESSON_RESOURCE_TITLE_MAX);
const path = z.string().min(1).max(512);

const link = z.strictObject({
  kind: z.literal('link'),
  title,
  url: z.url({ protocol: /^https$/, message: 'resource_url' }).max(LESSON_RESOURCE_URL_MAX),
});

const file = storedFileChecks(
  z.strictObject({
    ...storedFileFields,
    kind: z.literal('file'),
    title: title.optional(),
    name: cleaned(200),
    path,
  }),
);

const voice = storedFileChecks(
  z.strictObject({
    ...storedFileFields,
    kind: z.literal('voice'),
    title,
    path,
    duration_ms: z.int().min(0).max(LESSON_VOICE_MAX_MS),
  }),
);

/** POST …/resources: a link at once, or a file or voice note after its upload (path as signed). */
export const lessonResourceCreateSchema = z.discriminatedUnion('kind', [link, file, voice]);
export type LessonResourceCreate = z.output<typeof lessonResourceCreateSchema>;

/**
 * One resource as its readers see it. `url` is a link's address, or a file's short-lived signed
 * address (null when signing failed: the list still loads). No storage path.
 */
export const lessonResourceViewSchema = z.object({
  id: z.uuid(),
  lesson_id: z.uuid(),
  kind: lessonResourceKindSchema,
  title: z.string(),
  url: z.string().nullable(),
  mime: z.string().nullable(),
  size_bytes: z.int().nullable(),
  duration_ms: z.int().nullable(),
  created_at: z.string(),
});
export type LessonResourceView = z.infer<typeof lessonResourceViewSchema>;

/** A lesson's live resources, newest first. */
export const lessonResourceListSchema = z.object({ items: z.array(lessonResourceViewSchema) });
export type LessonResourceList = z.infer<typeof lessonResourceListSchema>;
