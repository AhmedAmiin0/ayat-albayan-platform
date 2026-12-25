import { describe, expect, it } from 'vitest';
import { errorCode } from '@/common/http/errors';
import { NOW } from '@/modules/teaching/classroom/agora/agora.fakes';
import { SeatLimit } from '@/modules/teaching/classroom/agora/room/seat-limit';
import { agoraRoom, passOf } from './agora-room.fakes';

const times = (n: number, call: () => void): void => {
  Array.from({ length: n }).forEach(call);
};
const codeOf = (call: () => void): string | undefined => {
  try {
    call();
  } catch (e) {
    return errorCode(e);
  }
  return undefined;
};

describe('SeatLimit', () => {
  it('one seat gets 30 tokens in ten minutes; another seat still gets its own', () => {
    const limit = new SeatLimit();
    times(30, () => limit.assertSeat('token', 1001, NOW));
    expect(codeOf(() => limit.assertSeat('token', 1001, NOW))).toBe('too_many_requests');
    expect(codeOf(() => limit.assertSeat('token', 1002, NOW))).toBeUndefined();
    const later = new Date(NOW.getTime() + 10 * 60_000);
    expect(codeOf(() => limit.assertSeat('token', 1001, later))).toBeUndefined();
  });

  it('reading who is inside has its own, looser count: it never uses up the tokens', () => {
    const limit = new SeatLimit();
    times(120, () => limit.assertSeat('people', 1001, NOW));
    expect(codeOf(() => limit.assertSeat('people', 1001, NOW))).toBe('too_many_requests');
    expect(codeOf(() => limit.assertSeat('token', 1001, NOW))).toBeUndefined();
  });

  it('one address gets 600 calls, so trying passes stops before any read', async () => {
    const { service, seats } = agoraRoom();
    const call = (pass: string) =>
      service.people({ pass, ip: '203.0.113.9' }, NOW).catch((e: unknown) => errorCode(e));
    for (const _ of Array.from({ length: 600 })) await call('made-up');
    expect(await call(passOf())).toBe('too_many_requests');
    expect(seats.byUid).not.toHaveBeenCalled();
  });
});
