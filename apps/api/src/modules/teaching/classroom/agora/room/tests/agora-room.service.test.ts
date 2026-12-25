import { describe, expect, it } from 'vitest';
import { errorCode } from '@/common/http/errors';
import { AGORA, LESSON_ROOM, NOW, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import { readAgoraToken } from '@/modules/teaching/classroom/agora/token/agora-token.fakes';
import { agoraRoom, passOf } from './agora-room.fakes';

const CALL = { pass: passOf(), ip: '203.0.113.7' };
const read = (token: string) => readAgoraToken(token, AGORA.appCertificate);
const teacher = seat({ role: 'teacher', identity: 'teacher-0123456789ab' });

describe('POST …/people', () => {
  it('names everyone of the room, and says nothing else of the seats', async () => {
    const { service, seats } = agoraRoom();
    const { people } = await service.people(CALL, NOW);
    const { room: _room, removed_at: _removed, retired_screens: _old, ...person } = seat();
    expect(people).toEqual([person]);
    expect(seats.peopleIn).toHaveBeenCalledWith(LESSON_ROOM);
  });

  it('says who may share now: staff by their role, the family side once allowed', async () => {
    const { service, seats } = agoraRoom();
    const allowed = seat({ share_allowed: true });
    seats.peopleIn.mockResolvedValue([teacher, seat(), allowed, seat({ role: 'guardian' })]);
    const { people } = await service.people(CALL, NOW);
    expect(people.map((person) => person.share_allowed)).toEqual([true, false, true, false]);
  });
});

describe('POST …/token', () => {
  it('a guest gets fifteen minutes on the same number', async () => {
    const { token } = await agoraRoom().service.token(CALL, NOW);
    expect(read(token)).toMatchObject({ uid: '1001', room: LESSON_ROOM, seconds: 900 });
  });

  it('the role is the seat’s: a teacher gets four hours, a guardian no data', async () => {
    const long = await agoraRoom(teacher).service.token(CALL, NOW);
    expect(read(long.token).seconds).toBe(4 * 3600);
    const guardian = await agoraRoom(seat({ role: 'guardian' })).service.token(CALL, NOW);
    expect(Object.keys(read(guardian.token).privileges)).toEqual(['1', '2', '3']);
  });
});

describe('POST …/screen', () => {
  const ask = { ...CALL, kind: 'board' } as const;

  it('a teacher gets a token on the seat’s second number, without data', async () => {
    const { service, seats } = agoraRoom(teacher);
    const { token, uid } = await service.screen(ask, NOW);
    expect(uid).toBe(2001);
    expect(read(token)).toMatchObject({ uid: '2001', privileges: { 1: 14_400 } });
    expect(Object.keys(read(token).privileges)).toEqual(['1', '2', '3']);
    expect(seats.showScreen).toHaveBeenCalledWith(teacher, 'board');
  });

  it.each(['guest', 'guardian'] as const)(
    'a %s needs to be allowed: 403 share_not_allowed, and nothing is stored',
    async (role) => {
      const { service, seats } = agoraRoom(seat({ role }));
      const failed = await service.screen(ask, NOW).catch((e: unknown) => e);
      expect(errorCode(failed)).toBe('share_not_allowed');
      expect(seats.showScreen).not.toHaveBeenCalled();
      const allowed = agoraRoom(seat({ role, share_allowed: true }));
      const { token } = await allowed.service.screen(ask, NOW);
      expect(read(token)).toMatchObject({ uid: '2001', seconds: 900 });
    },
  );
});
