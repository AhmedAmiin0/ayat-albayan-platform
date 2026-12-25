import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { MARKETING_STOPS, type MarketingStops } from '@/common/rules/marketing';
import type { DueMessage } from '@/modules/messaging/whatsapp/sender/sender.due';
import { WaError } from '@/modules/messaging/whatsapp/whatsapp.types';
import { marketingOriginSchema } from './origin.schemas';

/** Meta's refusal of a marketing template to a person who turned marketing off on WhatsApp. */
const META_MARKETING_REFUSED = 131050;

const marketingTemplate = (row: DueMessage): boolean =>
  row.template_key !== null &&
  (row.template_key === 'follow_up_slots' ||
    marketingOriginSchema.safeParse(row.origin_kind).success);

const refusedByMeta = (error: unknown): boolean =>
  error instanceof WaError && error.info.code === META_MARKETING_REFUSED;

/** Meta's 131050 on a marketing template is the person's own stop: kept, of source meta. */
@Injectable()
export class MarketingRefusal {
  private readonly log = new Logger(MarketingRefusal.name);

  constructor(@Optional() @Inject(MARKETING_STOPS) private readonly stops?: MarketingStops) {}

  async check(row: DueMessage, error: unknown): Promise<void> {
    if (!this.stops || !refusedByMeta(error) || !marketingTemplate(row)) return;
    const target = { entity: 'messages', entityId: row.id };
    const stop = {
      ids: [row.phone_e164],
      source: 'meta' as const,
      byId: null,
      messageId: row.id,
      target,
    };
    await this.stops.stop(stop).catch((e: unknown) => {
      this.log.warn(`marketing stop of message ${row.id} not written: ${String(e)}`);
    });
  }
}
