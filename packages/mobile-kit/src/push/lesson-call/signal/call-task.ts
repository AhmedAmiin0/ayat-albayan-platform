import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { z } from 'zod';
import type { CallLink } from '../lesson-call.types';
import { liveCallDeps } from './live-deps';
import { onCallData } from './on-call-data';

/** Its own task beside the staff app's sync task: expo-notifications runs every registered one. */
export const LESSON_CALL_TASK = 'ab-lesson-call';

const decodeJson: (text: string) => unknown = JSON.parse;

const payloadSchema = z.object({ data: z.object({ dataString: z.string() }) });

/** The push's own data (Android hands it as a JSON string); null for anything else. */
export function taskCallData(payload: unknown): unknown {
  const parsed = payloadSchema.safeParse(payload);
  if (!parsed.success) return null;
  try {
    return decodeJson(parsed.data.data.dataString);
  } catch {
    return null;
  }
}

/**
 * Defined from the app's entry when the bundle loads: a data-only call push that wakes a killed
 * app runs only this, which hands the ring to the native call screen (docs/79 §5).
 */
export function defineLessonCallTask(options: { link: CallLink }): void {
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(LESSON_CALL_TASK, ({ data }) =>
    onCallData(taskCallData(data), liveCallDeps(options.link)).catch(() => undefined),
  );
  // Registered on every launch (idempotent); a phone without the native module just skips it.
  void Notifications.registerTaskAsync(LESSON_CALL_TASK).catch(() => undefined);
}
