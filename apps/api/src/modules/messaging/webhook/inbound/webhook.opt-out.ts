import { optOutAsked, type OptOutAnswer } from '@ab/shared';
import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { MARKETING_STOPS, type MarketingStops, type OptOutTarget } from '@/common/rules/marketing';
import type { InboundEvent } from '@/modules/messaging/webhook/webhook.events';
import { WebhookRepo, type Contact } from '@/modules/messaging/webhook/shared/webhook.repo';
import type { OptOutInput } from './webhook.opt-out.types';

/** Our only marketing template today; the one reply to it that makes the package phrase a stop. */
const MARKETING_TEMPLATES: ReadonlySet<string> = new Set(['follow_up_slots']);

/** Who the audit row is about: the guardian, else the teacher; null = nobody to stop for. */
function targetOf(who: Contact): OptOutTarget | null {
  if (who.guardian) return { entity: 'guardians', entityId: who.guardian.id };
  return who.teacher ? { entity: 'teachers', entityId: who.teacher.id } : null;
}

/** The sender and the audit target of a non-lead's possible stop; null = nothing to write. */
function stopPlan(sender: OptOutInput['sender']) {
  const target = sender ? targetOf(sender.who) : null;
  return sender && target ? { ...sender, target } : null;
}

/**
 * A marketing stop by a person who is not a lead (docs/77 §8): our stop button, or a message that
 * is nothing but a stop phrase. A lead's stop keeps today's path (the follow-up pause, which the
 * leads trigger copies into the stop list). ask_staff changes nothing: only its kind is logged.
 */
@Injectable()
export class InboundOptOut {
  private readonly log = new Logger(InboundOptOut.name);

  constructor(
    private readonly queries: WebhookRepo,
    @Optional() @Inject(MARKETING_STOPS) private readonly stops?: MarketingStops,
  ) {}

  async check({ m, leadId, sender }: OptOutInput): Promise<void> {
    const plan = leadId === null ? stopPlan(sender) : null;
    if (plan === null) return;
    const answer = await this.answer(m, plan.who);
    if (answer === 'ask_staff') this.log.log(`inbound ${m.waMessageId}: opt_out ask_staff`);
    if (answer === 'stop') await this.write({ m, phone: plan.phone, target: plan.target });
  }

  private async write(input: {
    m: InboundEvent;
    phone: string;
    target: OptOutTarget;
  }): Promise<void> {
    const source = input.m.replyKey ? ('button' as const) : ('word' as const);
    const write = { ids: [input.phone], source, byId: null, target: input.target };
    // Best effort: a failed write must never undo the stored message (InboundService's undo).
    await this.stops?.stop(write).catch((e: unknown) => {
      this.log.warn(`marketing stop of ${input.m.waMessageId} not written: ${String(e)}`);
    });
  }

  private async answer(m: InboundEvent, who: Contact): Promise<OptOutAnswer> {
    const ask = {
      text: m.body ?? '',
      button: m.replyKey,
      sender: senderOf(who),
      answersMarketing: false,
    };
    const first = optOutAsked(ask);
    if (first !== 'ask_staff' || !m.replyTo) return first;
    return optOutAsked({ ...ask, answersMarketing: await this.answersMarketing(m) });
  }

  private async answersMarketing(m: InboundEvent): Promise<boolean> {
    const answered = m.replyTo ? await this.queries.outboundByWaId(m.replyTo) : null;
    return MARKETING_TEMPLATES.has(answered?.template_key ?? '');
  }
}

const senderOf = (who: Contact) => (who.guardian ? ('family' as const) : ('other' as const));
