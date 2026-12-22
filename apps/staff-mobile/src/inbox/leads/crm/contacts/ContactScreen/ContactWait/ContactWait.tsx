import { EmptyState, ErrorState, SkeletonCard, t } from '@ab/mobile-kit';
import type { ContactWaitProps } from './ContactWait.types';

/** Before the contact shows: off, loading, gone (404) or a failed read, which is not «gone». */
export function ContactWait({ state, onRetry }: ContactWaitProps) {
  return (
    <>
      {state === 'loading' ? <SkeletonCard /> : null}
      {state === 'missing' ? <ErrorState message={t.common.notFound} onRetry={onRetry} /> : null}
      {state === 'failed' ? <ErrorState message={t.common.loadFailed} onRetry={onRetry} /> : null}
      {state === 'off' ? <EmptyState title={t.crm.contacts.phone.off} /> : null}
    </>
  );
}
