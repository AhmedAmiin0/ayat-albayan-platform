import { requireOptionalNativeModule } from 'expo';
import { z } from 'zod';
import type { CaptureGuard } from './capture-guard.port';

/**
 * The lesson-call module's switch for the app's secure windows (SecureWindows.kt). Builds made
 * before it have the module without the function, or no module: the expo guard works alone there.
 */
const secureWindows = z.object({
  setCaptureBlocked: z.function({ input: [z.boolean()], output: z.void() }),
});

const guardOver = (native: z.infer<typeof secureWindows>): CaptureGuard => ({
  block: () => Promise.resolve().then(() => native.setCaptureBlocked(true)),
  allow: () => Promise.resolve().then(() => native.setCaptureBlocked(false)),
});

/** Android: the default of every window, now and after Android rebuilds an activity. */
export function nativeCaptureGuard(): CaptureGuard | null {
  const native = requireOptionalNativeModule<z.infer<typeof secureWindows>>('LessonCall');
  const present = secureWindows.safeParse(native).success;
  return present && native ? guardOver(native) : null;
}
