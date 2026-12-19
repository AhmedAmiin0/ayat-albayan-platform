import { z } from 'zod';

const callSignal = z.object({ kind: z.enum(['lesson_call', 'lesson_call_cancel']) });
const callPush = z.object({ kind: z.literal('lesson_call') });

/**
 * A data-only call or its cancel: the native call screen answers it, so the app shows no banner
 * of its own. The titled `lesson_call` is the visible fallback for phones without the module.
 */
export function isSilentCall(content: { title?: string | null; data?: unknown }): boolean {
  return callSignal.safeParse(content.data).success && !content.title;
}

/** A push about a lesson call (the family app lets it through in the foreground). */
export const isCallPush = (data: unknown): boolean => callPush.safeParse(data).success;
