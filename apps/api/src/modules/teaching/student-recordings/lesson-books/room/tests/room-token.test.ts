import { lessonRoomName } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { mintToken, signJwt } from '@/modules/teaching/classroom/livekit/livekit-token';
import { roomOfToken } from '@/modules/teaching/student-recordings/lesson-books/room/room-token';

const CFG = { apiKey: 'APIkey', apiSecret: 'a-long-livekit-secret-for-tests-only' };
const NOW = new Date('2026-12-20T09:00:00Z');
const ROOM = lessonRoomName('e1000000-0000-4000-8000-000000000001');
const token = (over: { at?: Date; secret?: string; key?: string } = {}) =>
  mintToken(
    { apiKey: over.key ?? CFG.apiKey, apiSecret: over.secret ?? CFG.apiSecret },
    { room: ROOM, role: 'guest', name: 'طالب', identity: 'guest-1' },
    over.at ?? NOW,
  );

describe('roomOfToken: the LiveKit room a join token was signed for (HS256, our API key)', () => {
  it("a student's and a guardian's join token name their lesson's room", () => {
    expect(roomOfToken(CFG, token(), NOW)).toBe(ROOM);
  });

  it('another secret or another API key is null', () => {
    expect(roomOfToken(CFG, token({ secret: 'another-secret-of-another-server' }), NOW)).toBeNull();
    expect(roomOfToken(CFG, token({ key: 'APIother' }), NOW)).toBeNull();
  });

  it('expired, or not yet valid, is null', () => {
    const old = new Date(NOW.getTime() - 5 * 3600_000);
    expect(roomOfToken(CFG, token({ at: old }), NOW)).toBeNull();
    const later = new Date(NOW.getTime() + 3600_000);
    expect(roomOfToken(CFG, token({ at: later }), NOW)).toBeNull();
  });

  it('a token without a room grant, or not a token at all, is null', () => {
    const exp = Math.floor(NOW.getTime() / 1000) + 600;
    const bare = signJwt(CFG.apiSecret, { iss: CFG.apiKey, exp, video: { roomJoin: true } });
    expect(roomOfToken(CFG, bare, NOW)).toBeNull();
    expect(roomOfToken(CFG, 'not.a.token', NOW)).toBeNull();
    expect(roomOfToken(CFG, '', NOW)).toBeNull();
  });
});
