import { Module } from '@nestjs/common';
import { BroadcastAccessModule } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { BroadcastBeforeSend } from './broadcast-before-send';
import { BroadcastRunRepo } from '@/modules/messaging/messaging-jobs/broadcasts/store';

/** Registers the campaign owner with the sender's registry (WhatsappModule is global). */
@Module({ imports: [BroadcastAccessModule], providers: [BroadcastRunRepo, BroadcastBeforeSend] })
export class BroadcastSendCheckModule {}
