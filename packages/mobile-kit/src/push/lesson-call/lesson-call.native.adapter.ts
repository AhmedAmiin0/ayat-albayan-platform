import { requireOptionalNativeModule } from 'expo';
import { z } from 'zod';
import type { LessonCallPort } from './lesson-call.port';
import type { NativeLessonCall } from './lesson-call.types';

const answerOf = z.boolean().catch(false);

function adapterOver(native: NativeLessonCall): LessonCallPort {
  return {
    available: true,
    show: (params) => native.show(params),
    cancel: (ringId) => native.cancel(ringId),
    canFullScreen: () =>
      Promise.resolve()
        .then(() => answerOf.parse(native.canUseFullScreenIntent()))
        .catch(() => false),
    openFullScreenSettings: () => native.openFullScreenSettings(),
    answer: () => native.answer(),
    decline: () => native.decline(),
  };
}

/** The Kotlin module (packages/mobile-kit/modules/lesson-call); null when this build lacks it. */
export function nativeLessonCall(): LessonCallPort | null {
  const native = requireOptionalNativeModule<NativeLessonCall>('LessonCall');
  return native ? adapterOver(native) : null;
}
