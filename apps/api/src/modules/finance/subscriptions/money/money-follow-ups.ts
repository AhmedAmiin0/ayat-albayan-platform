import { Injectable } from '@nestjs/common';
import { LeadConversion } from '@/modules/finance/subscriptions/student-lifecycle/lead-conversion.repo';
import {
  activatesStudent,
  StudentActivation,
} from '@/modules/finance/subscriptions/student-lifecycle/student-activation';
import { deletedPaymentOf } from '@/modules/finance/subscriptions/student-lifecycle/deleted-payment';
import { FollowUpEnv } from './follow-up.env';

interface Write {
  entity: string;
  entityId?: string;
  action: string;
  before?: unknown;
  after?: unknown;
}

interface Ids {
  studentId: string;
  actorId: string;
}

/** New package converts the lead (R-LEAD-01), ends a churn; a payment activates; idempotent. */
@Injectable()
export class MoneyFollowUps {
  constructor(
    private readonly leads: LeadConversion,
    private readonly students: StudentActivation,
    private readonly env: FollowUpEnv,
  ) {}

  async after(write: Write, ids: { studentId: string; actorId: string }): Promise<void> {
    const deleted = deletedPaymentOf(write.before);
    if (write.entity === 'payments' && write.action === 'delete' && deleted)
      await this.env.revert.afterDelete(deleted, ids);
    if (write.action === 'create') await this.created(write, ids);
    // A payment created, edited or deleted, a price changed (admin, sales or Stripe): the triggers
    // may have earned one.
    await this.env.commissions.notify();
  }

  private async created(write: Write, ids: { studentId: string; actorId: string }): Promise<void> {
    if (write.entity === 'subscriptions') await this.packageCreated(write, ids);
    if (write.entity === 'payments' && write.entityId && activatesStudent(write.after))
      await this.students.afterPayment(ids.studentId, ids.actorId, write.entityId);
  }

  private async packageCreated(write: Write, ids: Ids): Promise<void> {
    await this.leads.afterPackage(ids.studentId, ids.actorId);
    const { entityId } = write;
    if (entityId) await this.students.afterPackage(ids.studentId, ids.actorId, entityId);
  }
}
