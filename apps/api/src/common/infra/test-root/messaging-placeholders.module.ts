import { Global, Module } from '@nestjs/common';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import { InboundMedia, InboundMediaRepo } from '@/modules/messaging/whatsapp';

/**
 * Globals AppModule gets from the WhatsApp and notification-rules modules, whose own graphs reach
 * most of the app: empty placeholders that a test overrides when its routes use them.
 */
const PLACEHOLDERS = [NotificationPolicy, InboundMedia, InboundMediaRepo];

@Global()
@Module({
  providers: PLACEHOLDERS.map((provide) => ({ provide, useValue: {} })),
  exports: PLACEHOLDERS,
})
export class MessagingPlaceholders {}
