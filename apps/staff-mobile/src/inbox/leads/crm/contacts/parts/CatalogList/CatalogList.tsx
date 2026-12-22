import { ErrorLine, ErrorState, Note, SkeletonCard } from '@ab/mobile-kit';
import { ActionRows } from '@/inbox/leads/crm/contacts/parts/ActionRows';
import type { CatalogListProps } from './CatalogList.types';

/** Tags or fields: loading, failed (with a retry), empty and the rows each look their own. */
export function CatalogList(p: CatalogListProps) {
  return (
    <>
      {p.state === 'loading' ? <SkeletonCard /> : null}
      {p.state === 'failed' ? <ErrorState message={p.failed} onRetry={p.onRetry} /> : null}
      {p.state === 'empty' ? <Note>{p.empty}</Note> : null}
      {p.error ? <ErrorLine message={p.error} /> : null}
      <ActionRows rows={p.rows} />
    </>
  );
}
