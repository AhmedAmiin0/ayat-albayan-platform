import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { QUEUE_CHAT_MESSAGE, type QueueChatMessage } from '@/modules/messaging/whatsapp';
import { BusyStop } from './busy-stop';
import { StopBellsService } from './stop-bells';

/** What a pass writes besides the runs: the queue door, the busy stop and the bells. */
@Injectable()
export class PassWriters {
  constructor(
    readonly busy: BusyStop,
    readonly bells: StopBellsService,
    // forwardRef: whatsapp imports the numbers module, which holds this one.
    @Inject(forwardRef(() => QUEUE_CHAT_MESSAGE)) readonly queue: QueueChatMessage,
  ) {}
}
