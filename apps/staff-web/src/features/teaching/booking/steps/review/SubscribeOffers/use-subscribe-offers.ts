import { useState } from 'react';
import { t } from '@ab/web-kit';
import type { StudentLabel as PickedStudent } from '@ab/shared';
import type { SubscribeOffersProps, SubscribeOffersView } from './SubscribeOffers.types';

const LABELS = {
  named: (s: PickedStudent) => t.booking.subscribeFor.replace('{name}', s.name),
  plain: () => t.inbox.subscription.make,
} as const;

export function useSubscribeOffers(props: SubscribeOffersProps): SubscribeOffersView {
  const [picked, setPicked] = useState<PickedStudent | null>(null);
  const label = LABELS[props.named ? 'named' : 'plain'];
  return {
    offers: props.targets.map((student) => ({
      student,
      label: label(student),
      open: () => setPicked(student),
    })),
    dialog: picked && {
      student: picked,
      saved: () => {
        setPicked(null);
        props.onSubscribed(picked);
      },
    },
    close: () => setPicked(null),
  };
}
