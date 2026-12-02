import { formatAmount } from '@ab/money';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService } from '@/common/push/push.service';

/** An earning this recent is news; an older one was told already, or before this bell existed. */
const FRESH_MS = 5 * 60_000;

interface Earned {
  id: string;
  assistant_id: string;
  amount: number;
  currency: string;
  student: { code: string | null; name: string } | null;
}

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
    @Inject(DB) private readonly db: Db,
    private readonly push: PushService,
  ) {}

  // ponytail: reads the academy's commission audit rows (audit_log_entity_idx leads with entity) to
  // find the last FRESH_MS; fine for thousands of them, an (entity, at) index if they ever reach
  // the hundreds of thousands.
  async notify(now = new Date()): Promise<void> {
    try {
      const events = await this.freshEvents(now);
      if (events.length === 0) return;
      const rows = await this.earned([...new Set(events.map((e) => e.entity_id))]);
      await this.ringEach(events, new Map(rows.map((r) => [r.id, r])));
    } catch (e) {
      this.log.warn(`commission bell failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  private async freshEvents(now: Date) {
    const events = await this.db
      .from('audit_log')
      .select('id, entity_id')
      .eq('entity', 'assistant_commissions')
      .in('action', ['earn', 'reinstate'])
      .gte('at', new Date(now.getTime() - FRESH_MS).toISOString());
    if (events.error) throw new Error(events.error.message);
    return events.data;
  }

  private async earned(ids: string[]): Promise<Earned[]> {
    const rows = await this.db
      .from('assistant_commissions')
      .select('id, assistant_id, amount, currency, student:students(code, name)')
      .in('id', ids)
      .eq('status', 'earned')
      .overrideTypes<Earned[], { merge: false }>();
    if (rows.error) throw new Error(rows.error.message);
    return rows.data;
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
