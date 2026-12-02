import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { LanguageSwitch, Cartouche, Logo, t } from '@ab/web-kit';
import {
  publicFeedbackQuery,
  publicProblem,
  type PublicProblem,
} from '@/features/teaching/feedback/api';
import { FeedbackForm } from './FeedbackForm';
import { ThankYou } from './ThankYou';
import { FormSkeleton } from './FormSkeleton';
import { RetryNotice } from './RetryNotice';

type Closing = 'sent' | 'already' | 'expired' | 'invalid';

const CLOSING_ORDER = ['already', 'expired', 'invalid'] as const;

/** Which closing screen applies, if any: a sent form, a used link, or a link that is not valid. */
function closingOf(
  outcome: 'sent' | PublicProblem | null,
  loadProblem: PublicProblem | null,
  used: boolean,
): Closing | null {
  if (outcome === 'sent') return 'sent';
  const seen = new Set([outcome, loadProblem, used ? 'already' : null]);
  return CLOSING_ORDER.find((c) => seen.has(c)) ?? null;
}

/** No login; wrong, expired or used links get a closing screen; throttling keeps a retry. */
export function FeedbackPublicPage({ token }: { token: string }) {
  const query = useQuery(publicFeedbackQuery(token));
  const [outcome, setOutcome] = useState<'sent' | PublicProblem | null>(null);
  const loadProblem = query.isError ? publicProblem(query.error) : null;
  const closing = closingOf(outcome, loadProblem, query.data?.alreadySubmitted === true);

  return (
    <main className="min-h-screen bg-page px-4 py-6 sm:py-10">
      <div className="mx-auto grid w-full max-w-[520px] gap-5">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <LanguageSwitch />
        </div>
        <Cartouche>{t.feedback.title}</Cartouche>
        {query.isPending && <FormSkeleton />}
        <RetryNotice problem={loadProblem} onRetry={() => void query.refetch()} />
        {closing && <ThankYou kind={closing} />}
        {query.data && !closing && (
          <FeedbackForm token={token} form={query.data} onDone={setOutcome} />
        )}
      </div>
    </main>
  );
}
