import { ConflictException, UnauthorizedException } from '@nestjs/common';
import type { Db } from '@/common/db/db.module';
import { DEVICE_IN_USE, deviceKeyHash, mintDeviceKey } from '@/common/push/expo/push-claim';
import { pgError } from '@/common/db/errors';

export interface DeviceClaim {
  userId: string;
  token: string;
  /** The key this device got on its last registration (registerPush keeps it); absent = none yet. */
  deviceKey?: string | undefined;
  /** The FCM / APNs token behind the Expo token; only its sha256 reaches the database. */
  devicePushToken?: string | undefined;
  /** The device created the lesson_ring channel (docs/76 §5). */
  ringChannel?: boolean | undefined;
  /** The app has the lesson call screen (docs/79 §3). */
  callScreen?: boolean | undefined;
  /** Android 14+ lets the call screen show over the lock screen. */
  fullScreenOk?: boolean | undefined;
}

const hashOrNull = (value: string | undefined) => (value ? deviceKeyHash(value) : null);

/**
 * Binds `token` to the caller's session and returns the device key it now carries, in ONE locked
 * statement (migration 730's claim_push_device, the mayClaimDevice rule): 409 when the token is
 * bound to ANOTHER profile's live session and the request does not carry that binding's key (the
 * binding stays, contested: no push until its holder registers it again, since the phone may be in
 * the caller's hands now); 401 when the caller's session ended meanwhile. The key is kept when the
 * device proved it, else the fresh one minted here replaces the old holder's. Another FCM / APNs
 * token behind the same Expo token clears a DeviceNotRegistered mark (migration 20261221000200).
 */
export async function claimDevice(
  db: Db,
  claim: DeviceClaim & { sessionId: string },
): Promise<string> {
  const fresh = mintDeviceKey();
  const { data, error } = await db.rpc('claim_push_device', {
    p_token: claim.token,
    p_profile: claim.userId,
    p_session: claim.sessionId,
    p_new_hash: deviceKeyHash(fresh),
    // Always both, null when absent: this names the 6-argument function (migration
    // 20261221000200), never the 5-argument one kept for API copies on the old code.
    p_presented: hashOrNull(claim.deviceKey),
    p_fp: hashOrNull(claim.devicePushToken),
  });
  if (error) throw pgError(error);
  if (data === 'no_session') throw new UnauthorizedException('no_session');
  if (data === 'in_use') throw new ConflictException(DEVICE_IN_USE);
  if (data !== 'bound' && data !== 'proven') throw new Error(`claim_push_device: ${String(data)}`);
  return data === 'proven' && claim.deviceKey ? claim.deviceKey : fresh;
}
