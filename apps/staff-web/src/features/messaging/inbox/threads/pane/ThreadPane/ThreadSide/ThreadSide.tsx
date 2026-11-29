import { LeadPanel } from '@/features/messaging/inbox/lead/LeadPanel';
import { SubscribePanel } from '@/features/messaging/inbox/sales/SubscribePanel';
import type { ThreadSideProps } from './ThreadSide.types';

/** The lead's panel or the family's packages, beside the chat or in its sheet. */
export function ThreadSide({ view }: ThreadSideProps) {
  return (
    <>
      {view.isLead && <LeadPanel phone={view.phone} onNotice={view.setNotice} />}
      {view.family && <SubscribePanel people={view.family} />}
    </>
  );
}
