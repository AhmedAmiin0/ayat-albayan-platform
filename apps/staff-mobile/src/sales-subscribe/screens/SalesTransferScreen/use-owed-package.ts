import type { SalesFamilyView, SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import { useState } from 'react';
import { useTransferEntries } from '@/sales-subscribe/hooks/use-transfer-entries';
import { chosenOpen, openPackages, withHeld } from '@/sales-subscribe/lib/family';
import type { DraftChange } from '@/sales-subscribe/lib/transfer-entries.types';
import { listed } from './transfer-phase';

interface Booked {
  subscriptionId: string;
  payment: SalesPaymentView;
}

const bookedFor = (booked: Booked | null, id: string | undefined): SalesPaymentView | undefined =>
  booked?.subscriptionId === id ? booked?.payment : undefined;

/** The package on the screen, with what was entered for it; `first`: the one the screen is for. */
export function useOwedPackage(family: SalesFamilyView | undefined, first: string | undefined) {
  const entries = useTransferEntries();
  const [picked, setPicked] = useState<string>();
  const [booked, setBooked] = useState<Booked | null>(null);
  const wanted = picked ?? first;
  const open = openPackages(family);
  // The package an entry is on stays, although a new read no longer lists it (paid or cancelled
  // meanwhile): the entry must neither vanish nor move to another package.
  const held = entries.of(wanted);
  const packages = withHeld(open, held?.draft ? held.sub : undefined);
  const sub = chosenOpen(packages, wanted);
  return {
    open,
    packages,
    sub,
    entry: entries.of(sub?.id),
    done: bookedFor(booked, wanted),
    pick: (id: string) => {
      setPicked(id);
      setBooked(null);
    },
    /** A late change of a package that has left the screen must not bring it back. */
    changeOf: (at: SalesMoneySubscriptionView) => (clientRequestId: string, next: DraftChange) => {
      setPicked((id) => (listed(packages, id) ? id : at.id));
      entries.change({ sub: at, clientRequestId }, next);
    },
    cancelled: (id: string) => {
      setPicked((at) => (at === id ? undefined : at));
      entries.drop(id);
    },
    booked: (payment: SalesPaymentView, subscriptionId: string) => {
      setBooked({ payment, subscriptionId });
      entries.booked(subscriptionId);
    },
  };
}
