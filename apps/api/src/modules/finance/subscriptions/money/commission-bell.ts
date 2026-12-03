import { formatAmount } from '@ab/money';
import { Injectable, Logger } from '@nestjs/common';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService } from '@/common/push/push.service';
import { CommissionBellRepo } from './commission-bell.repo';
import type { Earned } from './commission-bell.types';

/** EGP uses the web's symbol, site currencies theirs, else the ISO code; read at send. */
function currencyText(currency: string): string {
  const names: Readonly<Record<string, string | undefined>> = {
    ...ar.pricing.currencies,
    EGP: ar.payouts.currency,
  };
  return names[currency] ?? currency;
}

/** One bell per commission audit row (migration 751), deduped; bell only, never throws. */
@Injectable()
export class CommissionBell {
  private readonly log = new Logger(CommissionBell.name);

  constructor(
    private readonly repo: CommissionBellRepo,
    private readonly push: PushService,
  ) {}

  async notify(now = new Date()): Promise<void> {
    try {
      const events = await this.repo.freshEvents(now);
      if (events.length === 0) return;
      const rows = await this.repo.earned([...new Set(events.map((e) => e.entity_id))]);
      await this.ringEach(events, new Map(rows.map((r) => [r.id, r])));
    } catch (e) {
      this.log.warn(`commission bell failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  private async ringEach(
    events: readonly { id: string; entity_id: string }[],
    byId: ReadonlyMap<string, Earned>,
  ): Promise<void> {
    for (const e of events) {
      const row = byId.get(e.entity_id);
      if (row) await this.ring(e.id, row);
    }
  }

  private ring(event: string, row: Earned): Promise<void> {
    // LRI … PDI around the signed number: the RTL body keeps «+50», not «50+».
    const amount = `⁦+${formatAmount(row.amount)}⁩ ${currencyText(row.currency)}`;
    return this.push.notifyProfiles({
      kind: 'commission_earned',
      profileIds: [row.assistant_id],
      subject: event,
      bellOnly: true,
      vars: { amount, code: row.student?.code ?? '', student: row.student?.name ?? '' },
      data: { commissionId: row.id },
    });
  }
}
