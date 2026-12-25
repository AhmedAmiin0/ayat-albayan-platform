import { Module } from '@nestjs/common';
import { BroadcastBeforeSend } from './broadcast-before-send';
import { BroadcastRunRepo } from '@/modules/messaging/messaging-jobs/broadcasts/store';

/** Registers the campaign owner with the sender's registry (WhatsappModule is global). */
@Module({ providers: [BroadcastRunRepo, BroadcastBeforeSend] })
export class BroadcastSendCheckModule {}
