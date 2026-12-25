import { Inject, Injectable } from '@nestjs/common';
import { ROLE_STORE, type RoleStore } from '@/modules/people/roles/roles.store';
import { StaffLoginRule } from '@/modules/people/staff';
import { notFound } from '@/common/http/errors';
import type { RecordLink } from './lifecycle/users.record-linker.types';
import type { UserState } from './users.logic';
import type { Actor } from './users.rules';
import { USER_STORE, type StaffProfile, type UserStore } from './store/users.store';

type NamedRecord = Pick<RecordLink, 'kind' | 'request'>;
/** Loads the role + profile state the rules of users.logic.ts judge. */
@Injectable()
export class UserAccess {
  constructor(
    @Inject(ROLE_STORE) private readonly roles: RoleStore,
    @Inject(USER_STORE) private readonly store: UserStore,
    private readonly staffFiles: StaffLoginRule,
  ) {}

  async state(): Promise<UserState> {
    const [roles, profiles] = await Promise.all([this.roles.roles(), this.store.staff()]);
    return { roles, profiles };
  }

  /** The state plus the target profile (404 user_not_found). A student / guardian is not in state.profiles. */
  async target(id: string): Promise<{ state: UserState; target: StaffProfile }> {
    const [state, target] = await Promise.all([this.state(), this.store.profile(id)]);
    if (!target) throw notFound('user_not_found');
    return { state, target };
  }

  /** A teacher's login opens their staff file too, so naming one asks that file's rule first. */
  async assertMayLink(actor: Actor, record: NamedRecord | undefined): Promise<void> {
    const teacherId = record?.kind === 'teacher' ? record.request.linked_id : undefined;
    if (teacherId) await this.staffFiles.assertMayLink(actor.permissions, teacherId);
  }

  /** A new number, email or password lets somebody sign in as another person: that rule too. */
  async assertMayChangeSignIn(actor: Actor, loginId: string): Promise<void> {
    if (actor.id !== loginId)
      await this.staffFiles.assertMayChangeSignIn(actor.permissions, loginId);
  }
}
