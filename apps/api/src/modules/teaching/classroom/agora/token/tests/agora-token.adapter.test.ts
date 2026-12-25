import type { JoinRole } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { AGORA, LESSON_ROOM, NOW } from '@/modules/teaching/classroom/agora/agora.fakes';
import {
  mintScreenToken,
  mintSeatToken,
} from '@/modules/teaching/classroom/agora/token/agora-token.adapter';
import { readAgoraToken } from '@/modules/teaching/classroom/agora/token/agora-token.fakes';

const HOUR = 3600;
const read = (token: string) => readAgoraToken(token, AGORA.appCertificate);
const mint = (role: JoinRole, ttlSeconds?: number) =>
  read(mintSeatToken(AGORA, { room: LESSON_ROOM, uid: 1001, role, ttlSeconds }, NOW));

describe('mintSeatToken', () => {
  it('is signed for this room and this number only, from our clock', () => {
    const token = mint('teacher');
    expect(token).toMatchObject({ appId: AGORA.appId, room: LESSON_ROOM, uid: '1001' });
    expect(token.signed).toBe(true);
    expect(token.issuedAt).toBe(NOW.getTime() / 1000);
  });

  it.each(['teacher', 'admin', 'assistant', 'sales', 'guest'] as const)(
    '%s joins and sends sound, picture and data for the whole token',
    (role) => {
      const life = 4 * HOUR;
      expect(mint(role).seconds).toBe(life);
      expect(mint(role).privileges).toEqual({ 1: life, 2: life, 3: life, 4: life });
    },
  );

  it('a guardian has no data privilege at all: 0 would mean «never ends» to Agora', () => {
    const life = 15 * 60;
    expect(mint('guardian', life).privileges).toEqual({ 1: life, 2: life, 3: life });
  });

  it('lives as long as asked, never over four hours nor under five minutes', () => {
    expect(mint('guest', 900).seconds).toBe(900);
    expect(mint('teacher', 9 * HOUR).seconds).toBe(4 * HOUR);
    expect(mint('teacher', 20).seconds).toBe(300);
    expect(mint('teacher', -5).seconds).toBe(300);
  });
});

describe('mintScreenToken', () => {
  it('sends picture and sound only, whoever the seat is', () => {
    const input = { room: LESSON_ROOM, uid: 2001, role: 'teacher', ttlSeconds: 900 } as const;
    const token = read(mintScreenToken(AGORA, input, NOW));
    expect(token).toMatchObject({ room: LESSON_ROOM, uid: '2001', seconds: 900, signed: true });
    expect(token.privileges).toEqual({ 1: 900, 2: 900, 3: 900 });
  });
});
