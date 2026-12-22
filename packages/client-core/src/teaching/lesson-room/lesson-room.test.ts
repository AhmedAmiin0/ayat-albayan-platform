import { describe, expect, it } from 'vitest';
import { parsedCall } from '../../core/http/testing/answering-call';
import { lessonRoomSends } from './lesson-room';

const LESSON = '00000000-0000-4000-8000-000000000001';
const WHO = 'guest-0123456789ab';
const room = `/lessons/${LESSON}/room/participants`;

const make = (answer: (path: string) => Promise<unknown>) => {
  const api = parsedCall();
  api.onWrite((request) => answer(request.path));
  return { api, sends: lessonRoomSends(api.call) };
};

describe('lessonRoomSends (R-CLS)', () => {
  it('«إنهاء الحلقة للجميع» answers the stamp, parsed', async () => {
    const { api, sends } = make(async () => ({ endedAt: '2026-11-16T10:00:00.000Z' }));
    await expect(sends.end(LESSON)).resolves.toEqual({ endedAt: '2026-11-16T10:00:00.000Z' });
    expect(api.writes()).toEqual([{ method: 'POST', path: `/lessons/${LESSON}/end` }]);
  });

  it('«أعِد فتح الحلقة» posts the reopen and answers the room state, parsed', async () => {
    const state = {
      endedAt: null,
      reopened: true,
      end_opens_at: '2026-11-16T10:35:00.000Z',
      server_now: '2026-11-16T10:10:00.000Z',
    };
    const { api, sends } = make(async () => state);
    await expect(sends.reopen(LESSON)).resolves.toEqual(state);
    expect(api.writes()).toEqual([{ method: 'POST', path: `/lessons/${LESSON}/room/reopen` }]);
  });

  it('refuses an end answer without the stamp', async () => {
    await expect(make(async () => ({})).sends.end(LESSON)).rejects.toThrow();
  });

  it('mutes one source and removes one person', async () => {
    const { api, sends } = make(async () => undefined);
    await sends.mute({ lessonId: LESSON, identity: WHO, source: 'camera' });
    await sends.remove({ lessonId: LESSON, identity: WHO });
    expect(api.writes()).toEqual([
      { method: 'POST', path: `${room}/${WHO}/mute`, body: { source: 'camera' } },
      { method: 'POST', path: `${room}/${WHO}/remove` },
    ]);
  });

  it("allows or stops one guest's screen share", async () => {
    const { api, sends } = make(async () => undefined);
    await sends.share({ lessonId: LESSON, identity: WHO, allow: true });
    await sends.share({ lessonId: LESSON, identity: WHO, allow: false });
    expect(api.writes()).toEqual([
      { method: 'POST', path: `${room}/${WHO}/share`, body: { allow: true } },
      { method: 'POST', path: `${room}/${WHO}/share`, body: { allow: false } },
    ]);
  });

  it('escapes an identity in the path', async () => {
    const { api, sends } = make(async () => undefined);
    await sends.remove({ lessonId: LESSON, identity: 'a b' });
    expect(api.writes()).toEqual([{ method: 'POST', path: `${room}/a%20b/remove` }]);
  });

  it('«كتم الجميع» mutes every microphone and reports the first refusal', async () => {
    const refusal = new Error('cannot_mute');
    const { api, sends } = make(async (p) =>
      p.includes('guest-2') ? Promise.reject(refusal) : undefined,
    );
    await expect(
      sends.muteAll({ lessonId: LESSON, identities: ['guest-1', 'guest-2'] }),
    ).rejects.toBe(refusal);
    expect(api.writes()).toHaveLength(2);
    await expect(
      sends.muteAll({ lessonId: LESSON, identities: ['guest-1'] }),
    ).resolves.toBeUndefined();
  });
});
