import { closedReasonKey, closedSteps } from '@ab/client-core';
import { ClosedSteps } from '@ab/web-kit/components/channel/closed/ClosedSteps';
import type { Props } from './ClosedChannel.types';
import { c } from './closed-channel.helpers';
import { Diamond } from './Diamond';

/**
 * Before the subscription and the teacher's assignment, the card of what is
 * left (FamChatWebClosed / FamChatWebClosedTeacher): the title, who talks here, and the three
 * steps with the current one marked; the line of its reason stays as the card's status.
 */
export function ClosedChannel({ label, name, reason }: Props) {
  const key = closedReasonKey(reason);
  const steps = closedSteps(key);
  return (
    <section aria-label={label} className="grid gap-3">
      {name && <h2 className="font-display text-h3 font-bold">{name}</h2>}
      <div className="mx-auto grid w-full max-w-xl animate-fade-up gap-3 rounded-lg border border-rule bg-card p-5 text-center">
        <Diamond />
        <h3 className="font-display text-h3 font-bold text-balance">
          {steps.length > 0 ? c.closedCard.title : c.closedReasons[key]}
        </h3>
        <p role="status" className="sr-only">
          {c.closedReasons[key]}
        </p>
        {steps.length > 0 && <p className="text-sm text-ink-2">{c.closedCard.body}</p>}
        <ClosedSteps steps={steps} />
      </div>
    </section>
  );
}
