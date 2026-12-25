import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { overlayNumbers } from '@/common/configuration/integrations/numbers-overlay';
import { wakeOn } from '@/common/jobs';
import { MARKETING_ALLOWED, type MarketingAllowed } from '@/common/rules/marketing';
import { lineEnvs, loadEnv } from '@/config/env/env';
import { promisesOnce } from '@/modules/messaging/whatsapp/drivers/driver-caps';
import { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';
import type { TemplateRow } from '@/modules/messaging/whatsapp/whatsapp.types';
import { chatRowOf } from './chat-out.mapper';
import { ChatOutRepo } from './chat-out.repo';
import { queueChatInputSchema, type ChatRefusal, type QueueChatInput } from './chat-out.schemas';
import type { QueueChatMessage, QueueChatResult } from './chat-out.types';

/** WhatsApp's customer-service window: free text only this long after the person wrote. */
const WINDOW_MS = 24 * 60 * 60_000;

interface Ask {
  input: QueueChatInput;
  phone: string;
  now: Date;
}

const refused = (refusal: ChatRefusal): QueueChatResult => ({ ok: false, refusal });

/** The sender's line or number, as the driver that would send it. */
function senderEnv(sender: QueueChatInput['sender']) {
  const numbers = overlayNumbers();
  if (numbers === null) return lineEnvs(loadEnv())[sender.line];
  return numbers.find((n) => n.id === sender.numberId)?.env ?? null;
}

/**
 * queueChatMessage: the one door for a message a job writes. Refusals are named; the same dedup
 * key twice gives the same row (the database's unique key decides a race, never a read first).
 * Reuses the jobs' enqueue (queueMessages); created_by stays empty.
 */
@Injectable()
export class ChatOutService implements QueueChatMessage {
  constructor(
    private readonly repo: ChatOutRepo,
    private readonly sender: SenderRepo,
    @Optional() @Inject(MARKETING_ALLOWED) private readonly marketing?: MarketingAllowed,
  ) {}

  async queue(raw: QueueChatInput): Promise<QueueChatResult> {
    const input = queueChatInputSchema.parse(raw);
    const phone = await this.repo.phoneOf(input.contactId);
    if (phone === null) return refused('no_number');
    const refusal = await this.refusal({ input, phone, now: new Date() });
    if (refusal === null) return this.write(input, phone);
    return (await this.replay(input.dedupKey)) ?? refused(refusal);
  }

  private async refusal(ask: Ask): Promise<ChatRefusal | null> {
    if (!promisesOnce(senderEnv(ask.input.sender))) return 'number_not_direct';
    const template = await this.template(ask.input);
    if (template === 'missing') return 'template_not_ready';
    return template === null ? this.windowRefusal(ask) : this.marketingRefusal(ask, template);
  }

  private async windowRefusal(ask: Ask): Promise<ChatRefusal | null> {
    return (await this.windowClosed(ask)) ? 'window_closed' : null;
  }

  /** Only a marketing template asks the stop list. */
  private async marketingRefusal(ask: Ask, template: TemplateRow): Promise<ChatRefusal | null> {
    if (template.category !== 'marketing') return null;
    return (await this.allowed(ask.phone)) ? null : 'opted_out';
  }

  /** The approved template of a template content; null for a text; 'missing' when not ready. */
  private async template(input: QueueChatInput): Promise<TemplateRow | 'missing' | null> {
    if (input.content.kind !== 'template') return null;
    const key = input.content.key;
    return (await this.sender.approvedTemplates()).find((t) => t.key === key) ?? 'missing';
  }

  private async windowClosed({ input, phone, now }: Ask): Promise<boolean> {
    const last = await this.repo.lastInboundAt(phone, input.sender.line);
    return last === null || now.getTime() - Date.parse(last) > WINDOW_MS;
  }

  private allowed(phone: string): Promise<boolean> {
    const addresses = [{ channel: 'whatsapp' as const, externalId: phone }];
    return this.marketing ? this.marketing.allowed({ addresses }) : Promise.resolve(false);
  }

  private async write(input: QueueChatInput, phone: string): Promise<QueueChatResult> {
    const id = randomUUID();
    const written = await this.repo.queue(chatRowOf(input, { id, phone }));
    if (written === 0)
      return { ok: true, messageId: await this.repo.idOf(input.dedupKey), already: true };
    if (input.lane === null) wakeOn(written);
    return { ok: true, messageId: id, already: false };
  }

  /** A refused call whose key was queued before: that row, as a replay. */
  private async replay(dedupKey: string): Promise<QueueChatResult | null> {
    const id = await this.repo.idOf(dedupKey).catch(() => null);
    return id === null ? null : { ok: true, messageId: id, already: true };
  }
}
