import { Button } from '@ab/web-kit';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions';
import type { SubscribeOffersProps } from './SubscribeOffers.types';
import { useSubscribeOffers } from './use-subscribe-offers';

/** After a regular package: the subscription of each booked student (R-SUB-01). */
export function SubscribeOffers(props: SubscribeOffersProps) {
  const { offers, dialog, close } = useSubscribeOffers(props);
  return (
    <>
      {offers.map((offer) => (
        <Button key={offer.student.id} type="button" onClick={offer.open}>
          {offer.label}
        </Button>
      ))}
      {dialog && (
        <CreateSubscriptionDialog student={dialog.student} onClose={close} onSaved={dialog.saved} />
      )}
    </>
  );
}
