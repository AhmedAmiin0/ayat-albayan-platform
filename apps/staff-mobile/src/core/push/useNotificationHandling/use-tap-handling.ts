import { refreshOnUpdatePush, type Can } from '@ab/mobile-kit';
import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useNavigationContainerRef } from 'expo-router';
import { useEffect, type RefObject } from 'react';
import { z } from 'zod';
import { answerAttend } from '@/core/push/attend-answer';
import { showNewestMessage } from '@/core/push/chat-push';
import { routeIn, type PushTree } from '@/core/push/notification-route';
import { tapRouter } from '@/core/push/tap-route';

/**
 * The last tapped push, forgotten as it is read, so a later mount of either tree (sign-in
 * again) never replays it. null when there is none or the native module can't say (Expo Go, jest).
 */
function takeLastResponse(): Notifications.NotificationResponse | null {
  try {
    const last = Notifications.getLastNotificationResponse();
    if (last) Notifications.clearLastNotificationResponse();
    return last;
  } catch {
    return null;
  }
}

/** A tap response is plain JSON from the native module: a malformed one carries no data. */
const tapShape = z.object({
  notification: z.object({ request: z.object({ content: z.object({ data: z.unknown() }) }) }),
});

const tapData = (response: unknown): unknown =>
  tapShape.safeParse(response).data?.notification.request.content.data;

/**
 * A tapped push opens the right screen of this tree, also when the tap started the app. `canRef`
 * holds the role's permissions as they are at tap time (the handler outlives renders).
 */
export function useTapHandling(tree: PushTree, canRef: RefObject<Can>): void {
  const client = useQueryClient();
  // The root navigator, read at tap time: the tabs that mount this hook sit under an open chat.
  const nav = useNavigationContainerRef();
  useEffect(() => {
    const taps = tapRouter(nav);
    const open = (response: Notifications.NotificationResponse | null) => {
      answerAttend({ tree, response, client });
      const data = tapData(response);
      refreshOnUpdatePush(client, data);
      showNewestMessage(tree, data);
      const href = routeIn(tree, data, canRef.current);
      if (href) taps.open(href);
    };
    open(takeLastResponse()); // the tap that started the app, if any
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      takeLastResponse();
      open(response);
    });
    return () => {
      sub.remove();
      taps.stop();
    };
  }, [tree, nav, client, canRef]);
}
