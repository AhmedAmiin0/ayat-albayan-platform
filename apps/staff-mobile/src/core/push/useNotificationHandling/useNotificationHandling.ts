import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { refreshOnUpdatePush, usePermissions } from '@ab/mobile-kit';
import { resumeInbox } from '@/inbox';
import { refreshInbox, refreshLists } from '@/inbox/thread/hooks/inbox-sync';
import { pushKind, type PushTree } from '@/core/push/notification-route';
import { pushThreadKey } from '@/core/push/push-data';
import { refreshChats } from '@/core/push/chat-push';
import { refreshForPush } from '@/core/push/push-refresh';
import { leadKeys, notificationKeys } from '@/core/lib/keys';
import { foregroundBehavior } from './foreground-behavior';
import { useTapHandling } from './use-tap-handling';

/**
 * What pushes do in the app (R-MOB-01, R-NOT-01): show in the foreground, refresh the bell and the
 * thread (and the inbox) a message push is about, and open the right screen of this tree when one
 * is tapped, also when the tap started the app. Mounted once per tree, through usePushRegistration.
 */
export function useNotificationHandling(tree: PushTree = 'admin'): void {
  const client = useQueryClient();
  // The tap handler outlives renders: read the role's permissions as they are at tap time.
  const can = usePermissions();
  const canRef = useRef(can);
  useEffect(() => {
    canRef.current = can;
  }, [can]);

  useEffect(() => {
    Notifications.setNotificationHandler({
      handleNotification: (n) => Promise.resolve(foregroundBehavior(n, tree)),
    });
    const sub = Notifications.addNotificationReceivedListener((notification) => {
      const data = notification.request.content.data;
      // The bell's list and its badge both sit under the notifications root.
      void client.invalidateQueries({ queryKey: notificationKeys.all });
      const phone = pushThreadKey(data) ?? undefined;
      const kind = pushKind(data);
      const message = kind === 'new_lead' || kind === 'new_message';
      if (message) void client.invalidateQueries({ queryKey: leadKeys.all });
      refreshForPush(client, tree, kind); // docs/48: refreshes the thread, chats list and badge.
      refreshChats(client, tree, data);
      refreshOnUpdatePush(client, data);
      if (phone) void refreshInbox(client, phone);
      else if (message) refreshLists(client);
    });
    // A push that came while the app slept refreshed nothing (no JS ran): every tree re-reads its
    // chats on the way back, past any read stuck across the background (resumeInbox).
    const resume = AppState.addEventListener('change', (state) => {
      if (state === 'active') void resumeInbox(client);
    });
    return () => {
      sub.remove();
      resume.remove();
      Notifications.setNotificationHandler(null);
    };
  }, [client, tree]);

  useTapHandling(tree, canRef);
}
