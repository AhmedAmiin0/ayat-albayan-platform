import { describe, expect, it } from 'vitest';
import { AGORA, LESSON_ROOM } from '@/modules/teaching/classroom/agora/agora.fakes';
import { AgoraApi } from '@/modules/teaching/classroom/agora/rest';
import { answer, apiAnswering } from './agora-api.fakes';

const channel = (data: object) => () => answer(200, { success: true, data });

describe('AgoraApi.inside', () => {
  it('asks Agora for the people of this room', async () => {
    const { api, sent } = apiAnswering(channel({ channel_exist: false }));
    await api.inside(LESSON_ROOM);
    const url = `https://api.agora.io/dev/v1/channel/user/${AGORA.appId}/${LESSON_ROOM}`;
    expect(sent()).toMatchObject([{ url, method: 'GET' }]);
  });

  it.each([
    ['a call with someone', { channel_exist: true, mode: 1, total: 1, users: [1001] }, 'someone'],
    ['a stream with a host', { channel_exist: true, mode: 2, broadcasters: [1001] }, 'someone'],
    ['a stream with a listener', { channel_exist: true, mode: 2, audience: [7] }, 'someone'],
    ['a room with nobody', { channel_exist: true, mode: 1, total: 0, users: [] }, 'nobody'],
    ['no such room', { channel_exist: false }, 'absent'],
  ])('%s', async (_what, data, probe) => {
    expect(await apiAnswering(channel(data)).api.inside(LESSON_ROOM)).toBe(probe);
  });

  it.each([
    ['a wrong key', 401, 'refused'],
    ['no right to it', 403, 'refused'],
    ['too many calls', 429, 'unknown'],
    ['a server error', 503, 'unknown'],
  ])('%s (%d) is %s', async (_what, status, probe) => {
    expect(await apiAnswering(() => answer(status)).api.inside(LESSON_ROOM)).toBe(probe);
  });

  it('an answer we cannot read, or without success, is unknown', async () => {
    const odd = [answer(200, { success: false }), answer(200, 'oops'), answer(200, { data: 1 })];
    for (const res of odd) {
      expect(await apiAnswering(() => res).api.inside(LESSON_ROOM)).toBe('unknown');
    }
  });

  it('never throws: no connection is unknown, no keys is refused', async () => {
    const down = new AgoraApi(AGORA, () => Promise.reject(new TypeError('fetch failed')));
    expect(await down.inside(LESSON_ROOM)).toBe('unknown');
    expect(await apiAnswering(() => answer(200), null).api.inside(LESSON_ROOM)).toBe('refused');
  });

  it('no answer in time is unknown', async () => {
    const late = new DOMException('late', 'TimeoutError');
    expect(await new AgoraApi(AGORA, () => Promise.reject(late)).inside(LESSON_ROOM)).toBe(
      'unknown',
    );
  });
});
