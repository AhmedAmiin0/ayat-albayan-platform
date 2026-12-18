import { lessonRoomName } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { mintToken, signJwt } from '@/modules/teaching/classroom/livekit/livekit-token';
import { joinOfToken } from '@/modules/teaching/student-recordings/lesson-books/room/room-token';

const CFG = { apiKey: 'APIkey', apiSecret: 'a-long-livekit-secret-for-tests-only' };
const NOW = new Date('2026-12-20T09:00:00Z');
const ROOM = lessonRoomName('e1000000-0000-4000-8000-000000000001');
const JOIN = { room: ROOM, identity: 'guest-1' };
const token = (over: { at?: Date; secret?: string; key?: string } = {}) =>
  mintToken(
    { apiKey: over.key ?? CFG.apiKey, apiSecret: over.secret ?? CFG.apiSecret },
    { room: ROOM, role: 'guest', name: 'طالب', identity: 'guest-1', ttlSeconds: 900 },
    over.at ?? NOW,
  );

describe('joinOfToken: the room and identity a join token was signed for (HS256, our key)', () => {
  it("a student's and a guardian's join token name their lesson's room and identity", () => {
    expect(joinOfToken(CFG, token(), NOW)).toEqual(JOIN);
  });

  it('another secret or another API key is null', () => {
    expect(joinOfToken(CFG, token({ secret: 'another-secret-of-another-server' }), NOW)).toBeNull();
    expect(joinOfToken(CFG, token({ key: 'APIother' }), NOW)).toBeNull();
  });

  it('past its exp it still names its join: the gate bounds it by the room and the window', () => {
    const joined = new Date(NOW.getTime() - 20 * 60_000);
    expect(joinOfToken(CFG, token({ at: joined }), NOW)).toEqual(JOIN);
  });

  it('not yet valid is null', () => {
    const later = new Date(NOW.getTime() + 3600_000);
    expect(joinOfToken(CFG, token({ at: later }), NOW)).toBeNull();
  });

  it('a token without a room grant or an identity, or not a token at all, is null', () => {
    const exp = Math.floor(NOW.getTime() / 1000) + 600;
    const grantless = { iss: CFG.apiKey, sub: 'g', exp, video: { roomJoin: true } };
    const bare = signJwt(CFG.apiSecret, grantless);
    expect(joinOfToken(CFG, bare, NOW)).toBeNull();
    const nobody = signJwt(CFG.apiSecret, { iss: CFG.apiKey, exp, video: { room: ROOM } });
    expect(joinOfToken(CFG, nobody, NOW)).toBeNull();
    expect(joinOfToken(CFG, 'not.a.token', NOW)).toBeNull();
    expect(joinOfToken(CFG, '', NOW)).toBeNull();
  });
});
