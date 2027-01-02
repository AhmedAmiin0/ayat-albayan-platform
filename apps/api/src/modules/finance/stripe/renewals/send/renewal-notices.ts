import { chatNoticeData, type RenewalWhy } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService } from '@/common/push/push.service';
import type { RenewalFacts, RenewalRow } from '@/modules/finance/stripe/renewals/renewals.types';
import { RenewalsRepo } from '@/modules/finance/stripe/renewals/store';
import { RenewalMessagesRepo } from './renewal-messages.repo';

/** The notice opens the family's chat; without a number, the student. */
function placeOf({ student, guardian }: RenewalFacts): Record<string, string> {
  const [phone] = guardian.phones;
  return phone === undefined ? { studentId: student.id } : chatNoticeData(student.id, phone);
}

/** Tells the assistant who owns the student, at most once per reason. */
@Injectable()
export class RenewalNotices {
  constructor(
    private readonly push: PushService,
    private readonly messages: RenewalMessagesRepo,
    private readonly rows: RenewalsRepo,
  ) {}

  async tell(row: RenewalRow, facts: RenewalFacts, why: RenewalWhy): Promise<void> {
    const { noticeTitle, why: reasons } = ar.paymentLinks.auto;
    const event = {
      subject: `package_renewal:${row.subscription_id}:${why}`,
      title: noticeTitle,
      vars: { student: facts.student.name, left: reasons[why] },
      data: placeOf(facts),
    };
    const owners = await this.messages.owners(facts.student.id);
    await this.push.notifySales('payment_due', event, owners);
    await this.rows.told(row.subscription_id, why);
  }
}
