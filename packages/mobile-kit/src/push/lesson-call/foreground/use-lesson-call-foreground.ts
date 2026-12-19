import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import type { CallLink } from '../lesson-call.types';
import { liveCallDeps } from '../signal/live-deps';
import { onCallData } from '../signal/on-call-data';

/**
 * With the app open a call push shows the same call activity as from the lock screen (docs/79
 * §5), and its cancel stops it. `link` must be stable (a module-level function).
 */
export function useLessonCallForeground(link: CallLink): void {
  useEffect(() => {
    const deps = liveCallDeps(link);
    const sub = Notifications.addNotificationReceivedListener((notification) => {
      void onCallData(notification.request.content.data, deps).catch(() => undefined);
    });
    return () => sub.remove();
  }, [link]);
}
