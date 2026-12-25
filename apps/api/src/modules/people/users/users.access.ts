import { Inject, Injectable } from '@nestjs/common';
import { ROLE_STORE, type RoleStore } from '@/modules/people/roles/roles.store';
import { StaffLoginRule } from '@/modules/people/staff';
import { notFound } from '@/common/http/errors';
import type { RecordLink } from './lifecycle/users.record-linker.types';
import type { UserState } from './users.logic';
import type { Actor } from './users.rules';
import { USER_STORE, type StaffProfile, type UserRow, type UserStore } from './store/users.store';

type NamedRecord = Pick<RecordLink, 'kind' | 'request'>;
/** The login as it stands, and the number a request names (undefined = none). */
interface NumberChange {
  before: Pick<UserRow, 'id' | 'phone_e164'>;
  phone: string | null | undefined;
}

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

  /** Sign-in codes go to a login's number, so another one for somebody else asks that rule too. */
  async assertMayRenumber(actor: Actor, { before, phone }: NumberChange): Promise<void> {
    const isAnother = phone !== undefined && phone !== before.phone_e164;
    if (isAnother && actor.id !== before.id)
      await this.staffFiles.assertMayRenumber(actor.permissions, before.id);
  }
}
