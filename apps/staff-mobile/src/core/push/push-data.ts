import { PUSH_KINDS, type PushKind } from '@ab/catalog';
import { z } from 'zod';

// A push's `data` is PushService's { kind, ...event.data } (docs/12 §6): untrusted JSON, so every
// field is checked before it reaches a route.

const pushKindSchema = z.object({ kind: z.enum(PUSH_KINDS) });

export function pushKind(data: unknown): PushKind | null {
  return pushKindSchema.safeParse(data).data?.kind ?? null;
}

export function pushField(data: unknown, key: string): string | null {
  return z.object({ [key]: z.string().min(1) }).safeParse(data).data?.[key] ?? null;
}

/** The phone a message push is about, if it carries a usable one. */
export function pushPhone(data: unknown): string | null {
  const phone = pushField(data, 'phone');
  return phone && /^\+\d{6,15}$/.test(phone) ? phone : null;
}

/** A push about a student: its id goes into a route path, so only a uuid is read. */
const pushStudentSchema = z.object({ studentId: z.uuid() });

/** The student a push is about (one schema for every route that opens a student), else null. */
export function pushStudentId(data: unknown): string | null {
  const parsed = pushStudentSchema.safeParse(data);
  return parsed.success ? parsed.data.studentId : null;
}
