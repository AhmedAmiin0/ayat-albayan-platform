import { pushTarget, roomHeld } from '@ab/client-core';
import {
  isAttendPush,
  isCallPush,
  isChatPush,
  isMeetingPush,
  isOpenChatPush,
  isSilentCall,
  notificationsListQuery,
  QUIET_PUSH,
  refreshOnChatPush,
  refreshOnUpdatePush,
  SHOWN_PUSH,
  useLessonCallForeground,
} from '@ab/mobile-kit';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { openAlert } from '@/nav';
import { answerAttend } from '@/push/attend-answer';
import { familyCallLink } from '@/push/call-link';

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
  const data = response?.notification.request.content.data;
  refreshOnUpdatePush(client, data);
  const target = pushTarget(data);
  if (target) openAlert(target);
}

/** A started meeting: the bell never lists it, so its notice shows, but not over a room. */
const isMeetingNews = (data: unknown): boolean => isMeetingPush(data) && !roomHeld.getState().held;

/** A chat message, over a room too, unless its chat is the screen in front (docs/31 §2). */
const isChatNews = (data: unknown): boolean => isChatPush(data) && !isOpenChatPush(data, 'portal');

const SHOWN_OPEN = [isAttendPush, isCallPush, isMeetingNews, isChatNews];

/**
 * The ask, the rings (docs/76 §5), the fallback lesson call (docs/79 §5), a started meeting
 * (docs/81 §4) and a chat message show in the app.
 */
const showsOpen = ({ request: { content } }: Notifications.Notification): boolean =>
  !isSilentCall(content) && SHOWN_OPEN.some((shows) => shows(content.data));

/** With the app open only those show; other kinds stay quiet as before. */
const inForeground = (n: Notifications.Notification) =>
  Promise.resolve(showsOpen(n) ? SHOWN_PUSH : QUIET_PUSH);

/** Received with the app open: what the push is about is read again now, not at its next poll. */
function refreshOnPush(client: QueryClient, { request }: Notifications.Notification): void {
  const { data } = request.content;
  refreshOnUpdatePush(client, data);
  refreshOnChatPush(client, data, 'portal');
  const bell = notificationsListQuery.queryKey;
  if (isChatPush(data)) void client.invalidateQueries({ queryKey: bell });
}

/**
 * R-MOB-01: also when the tap started the app; mounted by the tabs so the router is ready. An
 * update push received with the app open brings the update cover up at once.
 */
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
    const received = Notifications.addNotificationReceivedListener((n) => refreshOnPush(client, n));
    return () => {
      sub.remove();
      received.remove();
      Notifications.setNotificationHandler(null);
    };
  }, [client]);
}
