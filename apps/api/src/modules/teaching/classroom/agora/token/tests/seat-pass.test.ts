import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  AGORA,
  LESSON_ROOM,
  MEETING_ROOM,
  NOW,
} from '@/modules/teaching/classroom/agora/agora.fakes';
import { signPass, verifyPass } from '@/modules/teaching/classroom/agora/token/seat-pass';

const HOUR_MS = 3_600_000;
const SEAT = { room: LESSON_ROOM, uid: 1001 };
const later = (ms: number): Date => new Date(NOW.getTime() + ms);

describe('the pass of a seat', () => {
  const pass = signPass(AGORA, SEAT, NOW);
  const [uid = '', exp = '', room = '', signature = ''] = pass.split('.');
  const check = (...parts: string[]) => verifyPass(AGORA, parts.join('.'), NOW);

  it('proves its room and number for the longest lesson, six hours, and no longer', () => {
    expect(verifyPass(AGORA, pass, NOW)).toEqual(SEAT);
    expect(verifyPass(AGORA, pass, later(6 * HOUR_MS - 1000))).toEqual(SEAT);
    expect(verifyPass(AGORA, pass, later(6 * HOUR_MS))).toBeNull();
  });

  it('is refused once any part of it is changed', () => {
    expect(check(uid, exp, room, signature)).toEqual(SEAT);
    expect(check('1002', exp, room, signature)).toBeNull();
    expect(check(uid, String(Number(exp) + 1), room, signature)).toBeNull();
    expect(check(uid, exp, MEETING_ROOM, signature)).toBeNull();
    expect(check(uid, exp, room, signature.slice(1))).toBeNull();
    expect(check(uid, exp, room, signature, 'more')).toBeNull();
  });

  it.each(['', '...', 'abc', '1.2.3.4', '1.2.é.é', '{}'])('%j is nobody’s pass', (odd) => {
    expect(verifyPass(AGORA, odd, NOW)).toBeNull();
  });

  it('is not signed with the certificate itself, and dies with it', () => {
    const said = `${uid}.${exp}.${room}`;
    const bare = createHmac('sha256', AGORA.appCertificate).update(said).digest('base64url');
    expect(signature).not.toBe(bare);
    const renewed = { appCertificate: '00000000000000000000000000000000' };
    expect(verifyPass(renewed, pass, NOW)).toBeNull();
  });

  it('a signed pass still has to name a number Agora takes, and a room', () => {
    expect(verifyPass(AGORA, signPass(AGORA, { ...SEAT, uid: 0 }, NOW), NOW)).toBeNull();
    expect(verifyPass(AGORA, signPass(AGORA, { ...SEAT, room: '' }, NOW), NOW)).toBeNull();
  });
});
