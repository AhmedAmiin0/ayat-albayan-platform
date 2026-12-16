import { describe, expect, it } from 'vitest';
import { joinExpiry, signTeacherJoin, signTeacherMeet, verifyTeacherMeet } from './join-token';

const SECRET = 's'.repeat(40);
const payload = {
  lessonId: '00000000-0000-4000-8000-0000000000d1',
  teacherId: '00000000-0000-4000-8000-0000000000b1',
  exp: joinExpiry('2026-11-06T12:30:00Z'),
};
const before = new Date('2026-11-06T12:00:00Z');

describe('the teacher meet token (GET /meet/:token)', () => {
  it('round-trips the lesson and teacher, as short as the join token', () => {
    const token = signTeacherMeet(SECRET, payload);
    expect(token).toHaveLength(71);
    expect(verifyTeacherMeet(SECRET, token, before)).toEqual(payload);
  });

  it('expires with the join link: two hours after the lesson ends', () => {
    const token = signTeacherMeet(SECRET, payload);
    expect(verifyTeacherMeet(SECRET, token, new Date('2026-11-06T14:30:00Z'))).toBeNull();
  });

  it('a join token of the same lesson never opens it, nor another secret', () => {
    expect(verifyTeacherMeet(SECRET, signTeacherJoin(SECRET, payload), before)).toBeNull();
    const other = signTeacherMeet('x'.repeat(40), payload);
    expect(verifyTeacherMeet(SECRET, other, before)).toBeNull();
    expect(signTeacherMeet(SECRET, payload)).not.toBe(signTeacherJoin(SECRET, payload));
  });
});
