import { pushTarget } from '@ab/client-core';
import { isAttendPush, isCallPush, isSilentCall, useLessonCallForeground } from '@ab/mobile-kit';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { openAlert } from '@/nav';
import { answerAttend } from './attend-answer';
import { familyCallLink } from './call-link';

/**
 * The tapped push that started the app, forgotten as it is read so a later mount never replays
 * it; null when there is none or the native module cannot say (Expo Go, tests).
 */
function takeLastTap(): Notifications.NotificationResponse | null {
  try {
    const last = Notifications.getLastNotificationResponse();
    if (last) Notifications.clearLastNotificationResponse();
    return last;
  } catch {
    return null;
  }
}

/** Opens what a push names, as its bell row would (@ab/client-core pushTarget). */
function openTap(response: Notifications.NotificationResponse | null, client: QueryClient): void {
  answerAttend(response, client);
  const target = pushTarget(response?.notification.request.content.data);
  if (target) openAlert(target);
}

const SHOWN: Notifications.NotificationBehavior = {
  shouldShowBanner: true,
  shouldShowList: true,
  shouldPlaySound: true,
  shouldSetBadge: false,
};
const QUIET: Notifications.NotificationBehavior = {
  shouldShowBanner: false,
  shouldShowList: false,
  shouldPlaySound: false,
  shouldSetBadge: false,
};

/** The ask, the rings (docs/76 §5) and the fallback lesson call (docs/79 §5) show in the app. */
const showsOpen = (n: Notifications.Notification): boolean => {
  const { data } = n.request.content;
  return !isSilentCall(n.request.content) && (isAttendPush(data) || isCallPush(data));
};

/** With the app open only those show; other kinds stay quiet as before. */
const inForeground = (n: Notifications.Notification) =>
  Promise.resolve(showsOpen(n) ? SHOWN : QUIET);

/** R-MOB-01: also when the tap started the app; mounted by the tabs so the router is ready. */
export function usePushTaps(): void {
  const client = useQueryClient();
  useLessonCallForeground(familyCallLink);
  useEffect(() => {
    Notifications.setNotificationHandler({ handleNotification: inForeground });
    openTap(takeLastTap(), client);
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      takeLastTap();
      openTap(response, client);
    });
    return () => {
      sub.remove();
      Notifications.setNotificationHandler(null);
    };
  }, [client]);
}
