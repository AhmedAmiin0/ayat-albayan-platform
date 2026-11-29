import { Inject, Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { ChannelBell } from '@/modules/teaching/student-channels/notify/channel-bell';

/** What follows a change: the audit trail and the recipients' bell rows (max-params). */
@Injectable()
export class ChannelEditsAfter {
  constructor(
    @Inject(AuditService) readonly audit: AuditService,
    @Inject(ChannelBell) readonly bell: ChannelBell,
  ) {}
}
