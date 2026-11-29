import type { AssistantTermsView } from '@ab/money';
import { t } from '@ab/web-kit';
import { earningsTermsLines } from './earnings-terms';

const p = t.assistantPortal.earnings;

/** Read-only, as the administration set them. */
export function EarningsTerms({ terms }: { terms: AssistantTermsView | null }) {
  const { salary, commission } = earningsTermsLines(terms);
  return (
    <section aria-labelledby="terms-title" className="grid gap-2 border-b border-rule pb-5">
      <h2 id="terms-title" className="font-display text-h3 font-bold">
        {p.terms}
      </h2>
      {!salary && !commission && <p className="text-sm text-ink-2">{p.noTerms}</p>}
      {salary && (
        <p className="text-sm">
          <span className="font-semibold">{p.salary}: </span>
          {salary}
        </p>
      )}
      {commission && (
        <p className="text-sm">
          <span className="font-semibold">{p.commission}: </span>
          {commission.text}
          <span className="mt-0.5 block text-xs text-ink-3">{commission.note}</span>
        </p>
      )}
      {!commission && salary && <p className="text-xs text-ink-3">{p.noCommission}</p>}
    </section>
  );
}
