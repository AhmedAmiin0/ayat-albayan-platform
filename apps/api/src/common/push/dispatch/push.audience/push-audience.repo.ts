import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';

/** The profile and student reads of PushAudience; the audience answers their errors. */
@Injectable()
export class PushAudienceRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  enabledProfiles(ids: readonly string[]) {
    return this.db
      .from('profiles')
      .select('id, role, push_tokens')
      .in('id', [...ids])
      .is('disabled_at', null);
  }

  selfContactLogins(ids: readonly string[]) {
    return this.db
      .from('students')
      .select('profile_id')
      .in('profile_id', [...ids])
      .eq('contact_is_self', true);
  }

  enabledOfRole(role: 'admin' | 'sales') {
    return this.db.from('profiles').select('id').eq('role', role).is('disabled_at', null);
  }
}
