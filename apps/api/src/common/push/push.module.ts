import { Global, Module } from '@nestjs/common';
import { threadRefsProviders } from '@/common/infra/crypto/thread-ref';
import { loadEnv, webPushEnv } from '@/config/env/env';
import { expoTransport } from './expo/expo-transport';
import { NotificationsController, WebPushController } from './notifications.controller';
import { NotificationsRepo } from './notifications.repo';
import { CallSignal } from './dispatch/call-signal';
import { CallSignalRepo } from './dispatch/call-signal.repo';
import { PushAudience } from './dispatch/push.audience';
import { PushChannels } from './dispatch/push.channels';
import { PUSH_TRANSPORT, PushService, type PushTransport } from './push.service';
import { fetchTransport, WEB_PUSH_KEYS, WEB_PUSH_TRANSPORT, WebPushSender, type WebPushKeysSource } from './web/web-push.sender';

/**
 * Global: the webhook, the sender, the booking and the jobs all inject PushService (docs/12 §6).
 * Also the bell's own routes (/me/notifications, /me/web-push; R-NOT-01, R-NOT-02), and the lesson
 * call's cancel (CallSignal, docs/79).
 */
@Global()
@Module({
  controllers: [NotificationsController, WebPushController],
  providers: [
    PushService,
    PushAudience,
    PushChannels,
    ...threadRefsProviders,
    CallSignal,
    CallSignalRepo,
    NotificationsRepo,
    WebPushSender,
    { provide: WEB_PUSH_TRANSPORT, useValue: fetchTransport },
    // WEB_PUSH_* read per send, like EXPO_*: all three unset (local, e2e) = browser push off.
    {
      provide: WEB_PUSH_KEYS,
      useValue: ((): ReturnType<WebPushKeysSource> =>
        webPushEnv(loadEnv())) satisfies WebPushKeysSource,
    },
    {
      provide: PUSH_TRANSPORT,
      // Read per call so the admin can change it in integrations without a restart.
      useFactory: (): PushTransport => (messages) => {
        const env = loadEnv();
        const conn = { base: env.EXPO_API_BASE, accessToken: env.EXPO_ACCESS_TOKEN };
        return expoTransport(conn)(messages);
      },
    },
  ],
  exports: [PushService, CallSignal],
})
export class PushModule {}
