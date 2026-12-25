import { Inject, Injectable, Optional } from '@nestjs/common';
import { NumberRoutes } from '@/modules/messaging/whatsapp/numbers/number-routes';
import { SlowRepo, type Lane, type PassItem } from '@/modules/messaging/whatsapp/sender/drain';
import { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';
import { passRead } from './pass-items';

/** What the slow lane reads: its probe, the other lanes' probe and its rows ready to drain. */
@Injectable()
export class SlowReads {
  constructor(
    private readonly slow: SlowRepo,
    private readonly queries: SenderRepo,
    /** Absent = module mode sends nothing, as MessageSender. */
    @Optional() @Inject(NumberRoutes) private readonly routes?: NumberRoutes,
  ) {}

  waiting(now: Date): Promise<boolean> {
    return this.slow.waiting(now);
  }

  /**
   * A row the chat or main pass would send now: due()'s own filters, so a row that can never go
   * (a template waiting for approval) does not hold the slow lane back for ever.
   */
  async anyDue(now: Date, lane: Lane): Promise<boolean> {
    const keys = (await this.queries.approvedTemplates()).map((t) => t.key);
    return (await this.queries.due({ keys, now, limit: 1, lane })).length > 0;
  }

  async items(now: Date): Promise<PassItem[]> {
    const rows = (keys: string[]) => this.slow.due({ keys, now });
    const read = await passRead({ queries: this.queries, routes: this.routes }, { now, rows });
    return read?.items ?? [];
  }
}
