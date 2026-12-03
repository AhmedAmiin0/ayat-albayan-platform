import { fakePolicy } from '@/modules/messaging/notification-rules/policy/policy.fakes';
import type { NotificationPolicy } from '@/modules/messaging/notification-rules/policy/policy';
import { systemResolver, type PermissionResolver } from '@/common/auth/permissions';
import type { Db } from '@/common/db/db.module';
import { PushSessionsRepo } from '@/common/push/dispatch/push-sessions.repo';
import { PushAudienceRepo } from './push-audience.repo';
import { PushAudience } from './push.audience';

/** A PushAudience over a fake db; the system roles' permissions unless `resolve` says otherwise. */
export function pushAudience(
  db: Db,
  opts: { resolve?: PermissionResolver; policy?: NotificationPolicy } = {},
): PushAudience {
  return new PushAudience(
    new PushAudienceRepo(db),
    new PushSessionsRepo(db),
    opts.resolve ?? systemResolver,
    opts.policy ?? fakePolicy(),
  );
}
