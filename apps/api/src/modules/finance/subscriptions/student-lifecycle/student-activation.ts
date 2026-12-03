import { packageMove, paymentMove } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { StudentStatusRepo } from './student-status.repo';

const paymentRow = z.object({ kind: z.literal('payment'), amount: z.unknown() });

/** A positive recorded payment (not a refund) is what turns a trial student into subscribed. */
export function activatesStudent(row: unknown): boolean {
  const parsed = paymentRow.safeParse(row);
  return parsed.success && Number(parsed.data.amount) > 0;
}

/** Positive payment activates via compare-and-set (docs/11 §7); paused or churned untouched. */
@Injectable()
export class StudentActivation {
  constructor(private readonly statuses: StudentStatusRepo) {}

  async afterPayment(studentId: string, actorId: string, paymentId: string): Promise<boolean> {
    const student = await this.statuses.student(studentId);
    const plan = student ? paymentMove(student.status) : null;
    if (!plan) return false;
    const move = { studentId, from: plan.from, to: plan.to };
    const after = { via: 'payment', payment_id: paymentId, from: plan.from, reason: plan.reason };
    return this.statuses.move(move, { actorId, after });
  }

  /** A new package takes a churned student to pending_subscription; a payment then activates. */
  async afterPackage(studentId: string, actorId: string, subscriptionId: string): Promise<boolean> {
    const student = await this.statuses.student(studentId);
    const plan = student ? packageMove(student.status) : null;
    if (!plan) return false;
    const after = {
      via: 'package',
      subscription_id: subscriptionId,
      from: plan.from,
      reason: plan.reason,
    };
    return this.statuses.move({ studentId, from: plan.from, to: plan.to }, { actorId, after });
  }
}
