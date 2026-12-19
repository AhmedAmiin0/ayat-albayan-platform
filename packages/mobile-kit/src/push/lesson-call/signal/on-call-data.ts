import {
  type LessonCallCancelData,
  lessonCallCancelDataSchema,
  type LessonCallPushData,
  lessonCallPushDataSchema,
} from '@ab/schedule';
import { z } from 'zod';
import { firstSight } from './seen-rings';
import { showParamsOf } from './show-params';
import type { CallDeps } from './signal.types';

const signalSchema = z.discriminatedUnion('kind', [
  lessonCallPushDataSchema,
  lessonCallCancelDataSchema,
]);

async function ring(data: LessonCallPushData, deps: CallDeps): Promise<void> {
  if (!firstSight(data.ringId)) return;
  const viewer = await deps.viewer();
  deps.port.show(showParamsOf(data, { url: deps.link(data), apiUrl: deps.apiUrl(), viewer }));
}

/** Remembered as seen too, so a ring the cancel overtook never starts. */
function stop(data: LessonCallCancelData, deps: CallDeps): Promise<void> {
  firstSight(data.ringId);
  deps.port.cancel(data.ringId);
  return Promise.resolve();
}

/**
 * A push's data (the task's, or the foreground listener's): `lesson_call` rings, its cancel stops
 * the ring; any other kind or a malformed payload does nothing (docs/79 §5).
 */
export async function onCallData(data: unknown, deps: CallDeps): Promise<void> {
  const parsed = signalSchema.safeParse(data);
  if (!parsed.success) return;
  const signal = parsed.data;
  await (signal.kind === 'lesson_call' ? ring(signal, deps) : stop(signal, deps));
}
