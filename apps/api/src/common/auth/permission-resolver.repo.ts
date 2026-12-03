import type { UserRole } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';

const ROLE_COLUMNS = 'id, key, is_system, role_permissions(permission)';

/** The profile and role reads of the permission resolver; the resolver answers their errors. */
@Injectable()
export class PermissionResolverRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  profile(userId: string) {
    return this.db
      .from('profiles')
      .select('role, role_id, disabled_at')
      .eq('id', userId)
      .maybeSingle();
  }

  /** The profile's custom role, else the system role of its base role. */
  heldRole(profile: { role: UserRole; role_id: string | null }) {
    const query = this.db.from('roles').select(ROLE_COLUMNS);
    if (profile.role_id) return query.eq('id', profile.role_id).maybeSingle();
    return query.eq('is_system', true).eq('base_role', profile.role).maybeSingle();
  }
}
