import type { PriceListRef, StudentPricePlan } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { isSales } from '@/common/auth/roles';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden, notFound } from '@/common/http/errors';
import { SalesOwnershipRule } from '@/modules/sales/sales';
import { PriceListsRepo } from './price-lists.repo';
import { PriceTables } from './price-tables';
import type { PriceListRow, StudentPin } from './price-tables.types';

interface PlanChange {
  studentId: string;
  priceListId: string;
  actorId: string;
}

const refOf = ({ id, version }: PriceListRow): PriceListRef => ({ id, version });

/** A student's price version (docs/71 Part 4): read it, or move it (change plan, audited). */
@Injectable()
export class PricePlans {
  constructor(
    private readonly repo: PriceListsRepo,
    private readonly tables: PriceTables,
    private readonly audit: AuditService,
    private readonly owners: SalesOwnershipRule,
  ) {}

  /** A salesperson reads only her own students' plans while the ownership rule enforces. */
  async planFor(user: AuthUser, studentId: string): Promise<StudentPricePlan> {
    const own = isSales(user) ? await this.owners.scope(user) : null;
    if (own && !own.studentIds.includes(studentId)) throw forbidden('not_your_student');
    return this.plan(studentId);
  }

  async plan(studentId: string): Promise<StudentPricePlan> {
    const pin = await this.student(studentId);
    const [pinned, current] = await Promise.all([this.pinned(pin), this.tables.current()]);
    return { student_id: studentId, pinned: pinned && refOf(pinned), current: refOf(current) };
  }

  async change({ studentId, priceListId, actorId }: PlanChange): Promise<StudentPricePlan> {
    const target = await this.tables.byId(priceListId);
    if (!target) throw notFound('price_list_not_found');
    const before = await this.student(studentId);
    const moved = await this.repo.setStudentPlan(studentId, priceListId);
    if (!moved) throw notFound('student_not_found');
    await this.audit.record({
      actorId,
      entity: 'students',
      entityId: studentId,
      action: 'price_plan_change',
      before: { price_list_id: before.price_list_id },
      after: { price_list_id: priceListId },
    });
    return this.plan(studentId);
  }

  private async student(studentId: string): Promise<StudentPin> {
    const pin = await this.repo.studentPin(studentId);
    if (!pin) throw notFound('student_not_found');
    return pin;
  }

  private pinned({ price_list_id }: StudentPin): Promise<PriceListRow | null> {
    return price_list_id ? this.tables.byId(price_list_id) : Promise.resolve(null);
  }
}
