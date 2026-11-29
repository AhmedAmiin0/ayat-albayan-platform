import { Injectable } from '@nestjs/common';
import { PushService } from '@/common/push/push.service';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import { MessageSender } from '@/modules/messaging/whatsapp';
import { TeacherLessonLinks } from '@/modules/teaching/lesson-links';

/** The shared services TeacherAlert talks to (one injectable: constructors stay at ≤ 4 params). */
@Injectable()
export class TeacherAlertDeps {
  constructor(
    readonly push: PushService,
    readonly policy: NotificationPolicy,
    readonly sender: MessageSender,
    readonly links: TeacherLessonLinks,
  ) {}
}
