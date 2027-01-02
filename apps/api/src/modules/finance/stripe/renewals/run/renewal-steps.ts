import { Injectable } from '@nestjs/common';
import { nextStep, priceVerdict } from '@/modules/finance/stripe/renewals/plan';
import type { Step } from '@/modules/finance/stripe/renewals/renewals.types';
import { RenewalQuotes, RenewalSender } from '@/modules/finance/stripe/renewals/send';
import { RenewalsRepo } from '@/modules/finance/stripe/renewals/store';
import { RenewalClosing } from './renewal-closing';
import type { PlainStep, Turn } from './run.types';

/** Decides the next step of a row and carries it out. */
@Injectable()
export class RenewalSteps {
  private readonly plain: Readonly<Record<PlainStep, (turn: Turn) => Promise<unknown>>> = {
    wait: () => Promise.resolve(),
    forget: ({ input }) => this.rows.forget(input.row.subscription_id),
    send_link: (turn) => this.sendLink(turn),
    send_notice: ({ input }) => this.sender.notice(input.row, input.facts),
    back_to_link: ({ input }) =>
      this.rows.move({ id: input.row.subscription_id, from: 'notice_sent', to: 'link_sent' }),
  };

  constructor(
    private readonly rows: RenewalsRepo,
    private readonly closing: RenewalClosing,
    private readonly sender: RenewalSender,
    private readonly quotes: RenewalQuotes,
  ) {}

  /** One step. With the rule off, what is still queued is called back, also of a row that stays. */
  async take(turn: Turn): Promise<void> {
    const step = nextStep(turn.input);
    if (turn.input.mode === 'off' && step.do !== 'close') await this.closing.withdraw(turn);
    await this.carryOut(step, turn);
  }

  private carryOut(step: Step, turn: Turn): Promise<unknown> {
    const { row, facts } = turn.input;
    if (step.do === 'tell') return this.closing.tell(turn, step.why);
    if (step.do === 'close') return this.closing.close(turn, step);
    return step.do === 'send_reply'
      ? this.sender.reply(row, facts, step.to)
      : this.plain[step.do](turn);
  }

  /** The price is asked only now; any other than the finished package's is a person's to choose. */
  private async sendLink(turn: Turn): Promise<void> {
    const { row, facts } = turn.input;
    const quote = await this.quotes.of(facts.finished);
    const isSamePrice = quote !== null && priceVerdict(facts.finished, quote) === 'send';
    const sending = isSamePrice ? await this.sender.link(row, facts, quote) : 'other_terms';
    if (sending !== 'other_terms') return;
    await this.carryOut(nextStep({ ...turn.input, verdict: 'price' }), turn);
  }
}
