import { APP_SIDE_ROLES, type AppSide } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { readAll } from '@/common/db/read-all';

/** Who holds a phone of each app (service role). */
@Injectable()
export class AppUpdateRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Enabled profiles of that app's roles with at least one bound phone, each once. */
  async deviceHolders(side: AppSide): Promise<string[]> {
    const bindings = await readAll((from, to) =>
      this.db
        .from('push_device_sessions')
        .select('profile_id, profiles!inner(role, disabled_at)')
        .in('profiles.role', [...APP_SIDE_ROLES[side]])
        .is('profiles.disabled_at', null)
        .order('token')
        .range(from, to),
    );
    return [...new Set(bindings.map((b) => b.profile_id))];
  }
}
