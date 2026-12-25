import type { Permission } from '@ab/catalog';
import { Injectable } from '@nestjs/common';
import { forbidden } from '@/common/http/errors';
import { StaffPeopleRepo } from '@/modules/people/staff/records/store';
import { HrPartGate } from '@/modules/platform/hr-gate';

const RIGHT: Permission = 'staff.papers';

/** Whoever holds a row's login reads its papers as their own, so to give one needs that right. */
export function assertMayGiveLogin(held: readonly Permission[]): void {
  if (!held.includes(RIGHT)) throw forbidden('permission_not_held', { permission: RIGHT });
}

/** The same where a login is given to a teacher, whose row takes it over (docs/81-hr.md §4). */
@Injectable()
export class StaffLoginRule {
  constructor(
    private readonly gate: HrPartGate,
    private readonly people: StaffPeopleRepo,
  ) {}

  async assertMayLink(held: readonly Permission[], teacherId: string): Promise<void> {
    const isOnFile =
      (await this.gate.on('staff_file')) && (await this.people.hasTeacher(teacherId));
    if (isOnFile) assertMayGiveLogin(held);
  }
}
