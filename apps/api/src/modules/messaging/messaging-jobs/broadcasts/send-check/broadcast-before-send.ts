import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { MARKETING_ALLOWED, type MarketingAllowed } from '@/common/rules/marketing';
import {
  BeforeSendRegistry,
  type BeforeSendOwner,
  type BeforeSendRow,
  type BeforeSendVerdict,
} from '@/modules/messaging/whatsapp';
import { broadcastVerdict } from './before-send';
import { sendCheckSchema } from './send-check.schemas';
import { BroadcastsSettings } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { BroadcastRunRepo } from '@/modules/messaging/messaging-jobs/broadcasts/store';

/**
 * The owner of origin 'broadcast' (docs/77-crm-campaigns-plan rules 8, 10, 11, 16): asked per
 * row right before the claim. It only reads; a write here could meet the slice's locks the
 * other way round. A failed read throws and the registry makes the row wait.
 */
@Injectable()
export class BroadcastBeforeSend implements BeforeSendOwner, OnModuleInit {
  constructor(
    private readonly owners: BeforeSendRegistry,
    private readonly repo: BroadcastRunRepo,
    private readonly settings: BroadcastsSettings,
    @Inject(MARKETING_ALLOWED) private readonly marketing: MarketingAllowed,
  ) {}

  onModuleInit(): void {
    this.owners.register('broadcast', this);
  }

  async beforeSend(row: BeforeSendRow): Promise<BeforeSendVerdict> {
    const [sectionOn, raw] = await Promise.all([
      this.settings.sectionOn(),
      this.repo.sendCheck(row.messageId),
    ]);
    const check = sendCheckSchema.parse(raw);
    const addresses = check.addresses.map((externalId) => ({
      channel: 'whatsapp' as const,
      externalId,
    }));
    const allowed = check.test || (await this.marketing.allowed({ addresses }));
    return broadcastVerdict({ check, sectionOn, allowed, now: new Date() });
  }
}
