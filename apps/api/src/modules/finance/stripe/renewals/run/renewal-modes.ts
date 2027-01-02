import { errorMessage } from '@ab/core';
import { Injectable, Logger } from '@nestjs/common';
import { loadEnv } from '@/config/env/env';
import { stripeReady } from '@/config/env/env.stripe';
import type { RenewalMode } from '@/modules/finance/stripe/renewals/renewals.types';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import { SendGate } from '@/modules/messaging/whatsapp';

/** What the admin's switches allow now, read once per run. */
@Injectable()
export class RenewalModes {
  private readonly log = new Logger(RenewalModes.name);

  constructor(
    private readonly policy: NotificationPolicy,
    private readonly gate: SendGate,
  ) {}

  /** null: the rules cannot be read, and off would close rows that are only waiting. */
  async current(): Promise<RenewalMode | null> {
    const rule = await this.policy.known('package_renewal');
    if (!rule) return null;
    if (!rule.enabled) return 'off';
    return (await this.maySend()) ? 'on' : 'blocked';
  }

  /**
   * Both switches of the sender, and the payments: without them every address is dead. Unread
   * switches count as closed, so the rows wait.
   */
  private async maySend(): Promise<boolean> {
    try {
      const { open, automaticOn } = await this.gate.switches();
      return open && automaticOn && stripeReady(loadEnv());
    } catch (e) {
      this.log.warn(`send switches unread, package renewals wait: ${errorMessage(e)}`);
      return false;
    }
  }
}
