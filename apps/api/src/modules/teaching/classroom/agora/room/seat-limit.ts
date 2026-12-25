import { HttpStatus } from '@nestjs/common';
import { httpError } from '@/common/http/errors';
import { WindowCounter } from '@/modules/teaching/feedback';
import type { SeatAsk } from './agora-room.types';

const tooMany = (ok: boolean): void => {
  if (!ok) throw httpError(HttpStatus.TOO_MANY_REQUESTS, 'too_many_requests');
};

/**
 * The seat routes' limit, per 10 minutes, in memory per API instance (WindowCounter). A class of
 * students can share one address, and each of them reads the room again whenever someone comes in,
 * so the counts are looser than a join's. The key is the seat's number, never its pass.
 */
export class SeatLimit {
  private readonly perIp = new WindowCounter(600);
  private readonly perSeat: Record<SeatAsk, WindowCounter> = {
    people: new WindowCounter(120),
    token: new WindowCounter(30),
  };

  /** 429 too_many_requests; counted before the pass is read. */
  assertCaller(ip: string, now: Date): void {
    tooMany(this.perIp.allow(ip, now.getTime()));
  }

  /** 429 too_many_requests for a seat whose pass is good. */
  assertSeat(ask: SeatAsk, uid: number, now: Date): void {
    tooMany(this.perSeat[ask].allow(String(uid), now.getTime()));
  }
}
