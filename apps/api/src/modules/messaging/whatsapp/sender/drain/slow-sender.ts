import {
  Injectable,
  type BeforeApplicationShutdown,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { stopWithin } from '@/common/jobs';
import { loadEnv } from '@/config/env/env';
import { BackgroundJob } from '@/config/role/background-job';
import { SendGate } from '@/modules/messaging/whatsapp/gate/send-gate';
import { MessageWorker } from '@/modules/messaging/whatsapp/sender/message.worker';
import { SlowReads } from '@/modules/messaging/whatsapp/sender/pass/slow-reads';
import { senderTiming } from '@/modules/messaging/whatsapp/sender/sender-timing';
import { SENDER_LOCKS } from './lane-locks';
import { SlowLane } from './slow-lane';

/** Runs the slow lane on its own timer, beside MessageSender's chat and main lanes. */
@BackgroundJob({ name: 'message-sender-slow' })
@Injectable()
export class SlowSender implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private readonly lane: SlowLane;

  constructor(gate: SendGate, worker: MessageWorker, reads: SlowReads) {
    this.lane = new SlowLane({
      gate,
      worker,
      locks: SENDER_LOCKS,
      waiting: (now) => reads.waiting(now),
      anyDue: (now, lane) => reads.anyDue(now, lane),
      items: (now) => reads.items(now),
    });
  }

  onApplicationBootstrap(): void {
    this.lane.start(senderTiming(loadEnv().MESSAGE_SENDER_POLL_MS).firstMs);
  }

  async beforeApplicationShutdown(): Promise<void> {
    await stopWithin(this.lane);
  }
}
