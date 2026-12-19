import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { LessonCall } from '../../../../ui/call/LessonCall';
import type { LessonCallRootProps } from './LessonCallRoot.types';
import { useLessonCallRoot } from './use-lesson-call-root';

/**
 * The whole React tree of the call activity: the kit call screen and nothing of the app (no
 * router, no session), so the lock screen shows only the call (docs/79 §4).
 */
export function LessonCallRoot(props: LessonCallRootProps) {
  const { call, ready } = useLessonCallRoot(props);
  if (!call || !ready) return null;
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <LessonCall {...call} />
    </SafeAreaProvider>
  );
}
