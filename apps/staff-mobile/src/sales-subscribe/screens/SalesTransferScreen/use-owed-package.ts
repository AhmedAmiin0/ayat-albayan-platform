import type { SalesFamilyView, SalesMoneySubscriptionView } from '@ab/shared';
import { useState } from 'react';
import { useTransferEntries } from '@/sales-subscribe/hooks/use-transfer-entries';
import { chosenOpen, openPackages, withHeld } from '@/sales-subscribe/lib/family';
import { besides, heldSubs } from '@/sales-subscribe/lib/transfer-entries';
import type { DraftChange } from '@/sales-subscribe/lib/transfer-entries.types';
import { listed } from './transfer-phase';

interface FamilyList {
  data: SalesFamilyView | undefined;
  dataUpdatedAt: number;
}

/** The package on the screen, with what was entered for it; `first`: the one the screen is for. */
export function useOwedPackage(family: FamilyList, first: string | undefined) {
  const entries = useTransferEntries();
  const [picked, setPicked] = useState<string>();
  const wanted = picked ?? first;
  const open = openPackages(family.data);
  const packages = heldSubs(entries.all, wanted).reduce(withHeld, open);
  const sub = chosenOpen(packages, wanted);
  const entry = entries.of(sub?.id);
  return {
    open,
    packages,
    sub,
    entry,
    done: entry?.booked,
    others: besides(entries.all, sub?.id),
    pick: (id: string) => {
      setPicked(id);
      if (sub && sub.id !== id) entries.left(sub.id, family.dataUpdatedAt);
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
    booked: entries.booked,
  };
}
