import type { UserRole } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, pgError } from '@/common/db/errors';
import { phoneAware } from '@/modules/people/users/users.errors';
import { phoneTaken } from '@/modules/people/users/store/users.links.repo';
import { selfWritable, type AccountRow, type AccountStore, type SelfPatch } from './account.ports';

interface RoleName {
  key: string;
  name_ar: string;
  name_en: string | null;
}

const NO_NAME = { key: null, name_ar: null, name_en: null };
const roleView = (base: UserRole, name: RoleName | null): AccountRow['role'] => ({
  base,
  ...(name ?? NO_NAME),
});

/**
 * AccountStore on the service-role client: the caller's own profile row, whitelisted writes only.
 */
@Injectable()
export class AccountRepo implements AccountStore {
  constructor(@Inject(DB) private readonly db: Db) {}

  async get(id: string): Promise<AccountRow | null> {
    const data = maybe(
      await this.db
        .from('profiles')
        .select(
          'id, full_name, phone_e164, avatar_path, role, role_id, teacher:teachers!teachers_profile_id_fkey(id)',
        )
        .eq('id', id)
        .maybeSingle(),
    );
    if (!data) return null;
    const name = await this.roleName(data.role, data.role_id);
    const teacher_id = [data.teacher].flat()[0]?.id ?? null;
    const role = roleView(data.role, name);
    return {
      id: data.id,
      full_name: data.full_name,
      phone_e164: data.phone_e164,
      avatar_path: data.avatar_path,
      role,
      teacher_id,
    };
  }

  async update(id: string, patch: SelfPatch): Promise<void> {
    const { error } = await this.db.from('profiles').update(selfWritable(patch)).eq('id', id);
    if (error) throw phoneAware(error);
  }

  phoneTaken(phone: string, exceptId: string): Promise<boolean> {
    return phoneTaken(this.db, { phone, except: exceptId });
  }

  /** The held custom role's names, else the base role's system role. */
  private async roleName(base: UserRole, roleId: string | null): Promise<RoleName | null> {
    const query = this.db.from('roles').select('key, name_ar, name_en');
    const { data, error } = await (
      roleId ? query.eq('id', roleId) : query.eq('is_system', true).eq('base_role', base)
    ).limit(1);
    if (error) throw pgError(error);
    return data[0] ?? null;
  }
}
