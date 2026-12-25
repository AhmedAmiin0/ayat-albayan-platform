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

/**
 * The same where another page gives the login: to a teacher, whose row takes it over, or by a new
 * number, email or password, which lets somebody sign in as the person (docs/81-hr.md §4).
 */
@Injectable()
export class StaffLoginRule {
  constructor(
    private readonly gate: HrPartGate,
    private readonly people: StaffPeopleRepo,
  ) {}

  /** A teacher who gets a login, or another number. */
  assertMayLink(held: readonly Permission[], teacherId: string): Promise<void> {
    return this.ask(held, () => this.people.hasTeacher(teacherId));
  }

  /** A login that gets another number, email or password. */
  assertMayChangeSignIn(held: readonly Permission[], loginId: string): Promise<void> {
    return this.ask(held, async () => (await this.people.ofLogin(loginId)) !== null);
  }

  private async ask(held: readonly Permission[], isOnFile: () => Promise<boolean>): Promise<void> {
    if ((await this.gate.on('staff_file')) && (await isOnFile())) assertMayGiveLogin(held);
  }
}
