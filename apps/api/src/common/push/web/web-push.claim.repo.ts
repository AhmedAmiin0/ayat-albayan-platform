import type { WebPushSubscriptionInput } from '@ab/shared';
import { ConflictException } from '@nestjs/common';
import { maybe } from '@/common/db/errors';
import type { Db } from '@/common/db/db.module';
import { DEVICE_IN_USE, mayClaimDevice } from '@/common/push/expo/push-claim';
import { liveSessions } from '@/common/push/dispatch/push.sessions';
import { PushSessionsRepo } from '@/common/push/dispatch/push-sessions.repo';

async function isLiveSession(db: Db, sessionId: string | null): Promise<boolean> {
  return (
    sessionId !== null && (await liveSessions(new PushSessionsRepo(db), [sessionId])).has(sessionId)
  );
}

/**
 * PUT /me/web-push: 409 when the endpoint is a browser bound to ANOTHER profile's live session and
 * the request does not carry that subscription's own keys (mayClaimDevice). The same browser signed
 * in as someone else re-sends its PushSubscription unchanged (same p256dh and auth secret, which
 * only its holder can read), so it moves; an endpoint alone never does. A row from before migration
 * 700 (no session) is not live: the API never pushes to it anyway.
 */
export async function assertBrowserClaim(
  db: Db,
  input: { profileId: string; sub: WebPushSubscriptionInput },
): Promise<void> {
  const data = maybe(
    await db
      .from('web_push_subscriptions')
      .select('profile_id, session_id, p256dh, auth')
      .eq('endpoint', input.sub.endpoint)
      .maybeSingle(),
  );
  if (!data || data.profile_id === input.profileId) return;
  const proven = data.p256dh === input.sub.keys.p256dh && data.auth === input.sub.keys.auth;
  const live = !proven && (await isLiveSession(db, data.session_id));
  if (!mayClaimDevice(input.profileId, { profileId: data.profile_id, live, proven })) {
    throw new ConflictException(DEVICE_IN_USE);
  }
}
