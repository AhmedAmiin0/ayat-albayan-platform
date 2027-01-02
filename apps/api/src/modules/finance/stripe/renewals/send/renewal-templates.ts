import { type RenewalProblem, renewalProblemSchema, type TemplateButton } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { loadEnv } from '@/config/env/env';
import { stripeReady } from '@/config/env/env.stripe';
import { renderable, SendGate, TemplatesRepo } from '@/modules/messaging/whatsapp';
import { FINISHED_TEMPLATE, LINK_TEMPLATE, RENEWAL_LINK_SLOTS } from './renewal-texts';

type Row = Awaited<ReturnType<TemplatesRepo['sendable']>>[number];

const highestSlot = (body: string): number =>
  Math.max(0, ...[...body.matchAll(/\{\{(\d+)\}\}/g)].map(([, n]) => Number(n)));

const waitsForValue = (button: TemplateButton): boolean =>
  button.type === 'url' && button.url.includes('{{1}}');

/** Approved with exactly the blanks we fill, and nothing else to fill. */
const usable = (rows: readonly Row[], want: { key: string; slots: number }): boolean =>
  rows
    .filter((row) => row.key === want.key)
    .some((row) => {
      const { body_ar, buttons } = renderable(row);
      return highestSlot(body_ar) === want.slots && !buttons.some(waitsForValue);
    });

/** Whether the two templates and the payments are ready to be used. */
@Injectable()
export class RenewalTemplates {
  constructor(
    private readonly templates: TemplatesRepo,
    private readonly gate: SendGate,
  ) {}

  /** What stands in the way; empty when nothing does. */
  async ready(): Promise<RenewalProblem[]> {
    const [rows, sending] = await Promise.all([this.templates.sendable(), this.sending()]);
    const stands = {
      payments_off: !stripeReady(loadEnv()),
      link_template: !usable(rows, { key: LINK_TEMPLATE, slots: RENEWAL_LINK_SLOTS.length }),
      finished_template: !usable(rows, { key: FINISHED_TEMPLATE, slots: 1 }),
      messages_off: !sending,
    };
    return renewalProblemSchema.options.filter((problem) => stands[problem]);
  }

  /** Unread switches count as off: nothing may leave on a guess. */
  private async sending(): Promise<boolean> {
    const switches = await this.gate.switches().catch(() => null);
    return switches !== null && switches.open && switches.automaticOn;
  }
}
