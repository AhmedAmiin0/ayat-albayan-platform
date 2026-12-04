import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';

@Injectable()
export class NeedsGlobals {
  constructor(
    readonly audit: AuditService,
    readonly policy: NotificationPolicy,
  ) {}
}
