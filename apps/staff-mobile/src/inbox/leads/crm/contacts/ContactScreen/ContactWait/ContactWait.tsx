import { EmptyState, ErrorState, SkeletonCard, t } from '@ab/mobile-kit';
import type { ContactWaitProps } from './ContactWait.types';

/** Before the contact shows: the section off, its read under way, or a read that failed. */
export function ContactWait({ state, onRetry }: ContactWaitProps) {
  return (
    <>
      {state === 'loading' ? <SkeletonCard /> : null}
      {state === 'failed' ? <ErrorState message={t.common.notFound} onRetry={onRetry} /> : null}
      {state === 'off' ? <EmptyState title={t.crm.contacts.phone.off} /> : null}
    </>
  );
}
