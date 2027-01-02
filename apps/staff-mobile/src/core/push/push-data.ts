import { PUSH_KINDS, type PushKind } from '@ab/catalog';
import { OPEN_CHAT, threadRefSchema } from '@ab/shared';
import { z } from 'zod';

// A push's `data` is PushService's { kind, ...event.data } (docs/12 §6): untrusted JSON, so every
// field is checked before it reaches a route.

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

export function pushKind(data: unknown): PushKind | null {
  const kind = isRecord(data) ? data['kind'] : undefined;
  return PUSH_KINDS.find((k) => k === kind) ?? null;
}

export function pushField(data: unknown, key: string): string | null {
  const value = isRecord(data) ? data[key] : undefined;
  return typeof value === 'string' && value ? value : null;
}

/** The phone a message push is about, if it carries a usable one. */
export function pushPhone(data: unknown): string | null {
  const phone = pushField(data, 'phone');
  return phone && /^\+\d{6,15}$/.test(phone) ? phone : null;
}

/** The phone of the chat a notice names as its place (chatNoticeData), whatever its kind. */
export const pushChatPhone = (data: unknown): string | null =>
  pushField(data, 'open') === OPEN_CHAT ? pushPhone(data) : null;

/** A push about a student: its id goes into a route path, so only a uuid is read. */
const pushStudentSchema = z.object({ studentId: z.uuid() });

/** The student a push is about (one schema for every route that opens a student), else null. */
export function pushStudentId(data: unknown): string | null {
  const parsed = pushStudentSchema.safeParse(data);
  return parsed.success ? parsed.data.studentId : null;
}

/** A teacher's chat push carries the chat's opaque ref, never the number (docs/71 §2). */
const pushThreadRefSchema = z.object({ thread_ref: threadRefSchema });

export function pushThreadRef(data: unknown): string | null {
  const parsed = pushThreadRefSchema.safeParse(data);
  return parsed.success ? parsed.data.thread_ref : null;
}

/** The key of the chat a message push is about: a teacher's ref, else staff's number. */
export const pushThreadKey = (data: unknown): string | null =>
  pushThreadRef(data) ?? pushPhone(data);

const pushLessonSchema = z.object({ lessonId: z.uuid() });

/** The staff room of the lesson a push is about (docs/79: a ring to join), else null. */
export function pushLessonRoom(data: unknown): string | null {
  const parsed = pushLessonSchema.safeParse(data);
  return parsed.success ? `/room/lesson/${parsed.data.lessonId}` : null;
}
