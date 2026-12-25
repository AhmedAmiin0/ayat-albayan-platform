// Notifications as Agora sends them, and the parts that take them (test-only).
import { vi } from 'vitest';
import { hmacSha256Hex } from '@/common/infra/crypto/hmac';
import { AGORA, LESSON_ROOM, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import type { Seat, SeatEvent } from '@/modules/teaching/classroom/agora/seats';

/** 2026-10-05T16:05:00Z in the whole seconds Agora sends. */
export const TS = 1_791_216_300;
export const AT = '2026-10-05T16:05:00.000Z';

export const posted = (eventType: number, payload: object = {}): object => ({
  noticeId: 'notice-1',
  productId: 1,
  eventType,
  notifyMs: TS * 1000 + 250,
  payload: { channelName: LESSON_ROOM, uid: 1001, platform: 7, clientSeq: 1, ts: TS, ...payload },
});

export const signatureOf = (raw: Buffer | string): string =>
  hmacSha256Hex(AGORA.webhookSecret, [raw]);

export function notices(held: Seat | null = seat()) {
  return {
    seats: {
      byUid: vi.fn().mockResolvedValue(held),
      placeOf: vi.fn(async ({ at }: SeatEvent) => ({ at, fresh: true })),
    },
    servers: { serverOf: vi.fn().mockResolvedValue('agora') },
    usage: {
      joined: vi.fn().mockResolvedValue(undefined),
      left: vi.fn().mockResolvedValue(undefined),
    },
    presence: { record: vi.fn().mockResolvedValue(undefined) },
    api: { closeChannel: vi.fn().mockResolvedValue(undefined) },
  };
}
