import { describe, expect, it } from 'vitest';
import { AGORA, LESSON_ROOM } from '@/modules/teaching/classroom/agora/agora.fakes';
import { AgoraApi, AgoraError } from '@/modules/teaching/classroom/agora/rest';
import { answer, apiAnswering } from './agora-api.fakes';

const DONE = () => answer(200, { status: 'success', id: 1953 });
const FOUR_HOURS = 4 * 3600;
const BASIC = `Basic ${Buffer.from('customer-1:customer-secret-1').toString('base64')}`;

describe('AgoraApi, keeping someone out', () => {
  it('banUids writes one rule per number, for this room only, with the account’s key', async () => {
    const { api, sent } = apiAnswering(DONE);
    expect(await api.banUids(LESSON_ROOM, [1001, 2001], FOUR_HOURS)).toEqual([]);
    const rule = {
      appid: AGORA.appId,
      cname: LESSON_ROOM,
      time_in_seconds: FOUR_HOURS,
      privileges: ['join_channel'],
    };
    const call = { url: 'https://api.agora.io/dev/v1/kicking-rule', method: 'POST', auth: BASIC };
    expect(sent()).toEqual([
      { ...call, body: { ...rule, uid: 1001 } },
      { ...call, body: { ...rule, uid: 2001 } },
    ]);
  });

  it('closeChannel names no number, which is everyone in the room', async () => {
    const { api, sent } = apiAnswering(DONE);
    await api.closeChannel(LESSON_ROOM, 60);
    expect(sent()).toHaveLength(1);
    expect(sent()[0]?.body).toMatchObject({ cname: LESSON_ROOM, time_in_seconds: 60 });
    expect(sent()[0]?.body).not.toHaveProperty('uid');
  });

  it.each([
    [100_000, 86_430],
    [0, 10],
    [90.2, 91],
  ])('a ban of %d s is asked as %d: Agora reads 0 as «no ban»', async (asked, sentSeconds) => {
    const { api, sent } = apiAnswering(DONE);
    await api.closeChannel(LESSON_ROOM, asked);
    expect(sent()[0]?.body).toMatchObject({ time_in_seconds: sentSeconds });
  });

  it.each([
    ['a refused key', () => answer(401, { message: 'Unauthorized' }), 401],
    ['a server error', () => answer(500), 500],
    ['a 200 that is not a success', () => answer(200, { status: 'failed' }), 502],
    ['a 200 that is not JSON', () => answer(200, '<html>'), 502],
  ])('%s throws AgoraError', async (_what, res, status) => {
    const failed = apiAnswering(res).api.closeChannel(LESSON_ROOM, 60);
    const error = await failed.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AgoraError);
    expect(error).toMatchObject({ status });
  });

  it('no connection is an AgoraError too, and its text holds no key', async () => {
    const api = new AgoraApi(AGORA, () => Promise.reject(new TypeError('fetch failed')));
    const error = await api.closeChannel(LESSON_ROOM, 60).catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 502, code: 'network' });
    expect(String(error)).not.toContain(AGORA.customerSecret);
  });

  it('503 not_configured without the keys, and nothing is sent', async () => {
    const { api, sent } = apiAnswering(DONE, null);
    expect(api.configured).toBe(false);
    const failed = api.closeChannel(LESSON_ROOM, 60);
    await expect(failed).rejects.toMatchObject({ status: 503, code: 'not_configured' });
    expect(sent()).toEqual([]);
  });
});
