import { Injectable } from '@nestjs/common';
import { PushService } from '@/common/push/push.service';
import { MessageSender } from '@/modules/messaging/whatsapp';
import { NoticeGate } from './notice.gate';

/** The shared services ScheduleNotices talks to (one injectable, so constructors stay small). */
@Injectable()
export class NoticeDeps {
  constructor(
    readonly push: PushService,
    readonly gate: NoticeGate,
    readonly sender: MessageSender,
  ) {}
}
