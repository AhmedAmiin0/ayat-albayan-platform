import { Injectable, Logger } from '@nestjs/common';
import { OptOutsRepo } from './opt-outs.repo';
import type { MarketingAllowed, OptOutAddress } from '@/common/rules/marketing';

/** MarketingAllowed over message_opt_outs. A failed read refuses: a stop is never overlooked. */
@Injectable()
export class DbMarketingAllowed implements MarketingAllowed {
  private readonly log = new Logger(DbMarketingAllowed.name);

  constructor(private readonly repo: OptOutsRepo) {}

  async allowed({ addresses }: { addresses: readonly OptOutAddress[] }): Promise<boolean> {
    if (addresses.length === 0) return true;
    try {
      return (await this.repo.openFor(addresses)).length === 0;
    } catch (e) {
      this.log.warn(
        `marketing stops unreadable, not allowed: ${e instanceof Error ? e.message : String(e)}`,
      );
      return false;
    }
  }
}
