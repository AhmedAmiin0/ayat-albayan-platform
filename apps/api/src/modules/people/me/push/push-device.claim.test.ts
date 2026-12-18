import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { claimDevice } from './push-device.claim';

const CLAIM = { userId: 'p1', token: 'ExponentPushToken[x]', sessionId: 's1' };
const FCM = 'fcm-device-token';

describe('claimDevice error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ 'rpc:claim_push_device': [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(claimDevice(db, CLAIM))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ 'rpc:claim_push_device': [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(claimDevice(db, CLAIM))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});

describe('claimDevice: the FCM or APNs token behind the Expo token (20261221000200)', () => {
  it('sends p_fp, the sha256 of the device token, and never the token itself', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:claim_push_device': [{ data: 'bound' }] });
    await claimDevice(db, { ...CLAIM, devicePushToken: FCM });
    const [args] = argsOf('rpc:claim_push_device', 'rpc') ?? [];
    expect(args).toMatchObject({ p_fp: createHash('sha256').update(FCM).digest('hex') });
    expect(JSON.stringify(args)).not.toContain(FCM);
  });

  it('an older bundle that sends none: p_fp and p_presented still go, as null', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:claim_push_device': [{ data: 'bound' }] });
    await claimDevice(db, CLAIM);
    const [args] = argsOf('rpc:claim_push_device', 'rpc') ?? [];
    expect(args).toMatchObject({ p_fp: null, p_presented: null });
  });
});
