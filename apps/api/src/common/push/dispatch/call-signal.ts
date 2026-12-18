import { Inject, Injectable, Logger } from '@nestjs/common';
import type { PushTransport } from '@/common/push/expo/expo-deliver';
import { cancelMessages } from '@/common/push/expo/expo-kinds';
import { CallSignalRepo } from './call-signal.repo';
import { PUSH_TRANSPORT } from './push.channels';

/** Whose phones to stop, for which ring. */
interface CallCancel {
  ringId: string;
  profileIds: readonly string[];
}

/**
 * The lesson call's cancel (docs/79 §2): a data-only push to the callee's phones that draw the
 * call themselves (call_screen), so every other one stops ringing. A phone that got the visible
 * push has nothing to stop. No bell row. Never throws: ending a ring must not fail on it.
 */
@Injectable()
export class CallSignal {
  private readonly log = new Logger(CallSignal.name);

  constructor(
    @Inject(CallSignalRepo) private readonly repo: CallSignalRepo,
    @Inject(PUSH_TRANSPORT) private readonly transport: PushTransport,
  ) {}

  async cancel(input: CallCancel): Promise<void> {
    try {
      const tokens = await this.repo.callTokens(input.profileIds);
      if (tokens.length === 0) return;
      await this.transport(cancelMessages(tokens, input.ringId));
    } catch (e) {
      this.log.warn(`call cancel ${input.ringId}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}
