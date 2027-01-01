import type { SalesFamilyView } from '@ab/shared';
import { useState } from 'react';
import { useCurrent } from '@/sales-subscribe/hooks/use-current';
import { useTransferEntries } from '@/sales-subscribe/hooks/use-transfer-entries';
import { chosenOpen, openPackages, withHeld } from '@/sales-subscribe/lib/family';
import { besides, heldSubs } from '@/sales-subscribe/lib/transfer-entries';
import type { DraftChange } from '@/sales-subscribe/lib/transfer-entries';

interface FamilyList {
  data: SalesFamilyView | undefined;
  dataUpdatedAt: number;
  phone: string;
}

/** The package on the screen, with what was entered for it; `first`: the one the screen is for. */
export function useOwedPackage(family: FamilyList, first: string | undefined) {
  const open = openPackages(family.data);
  const entries = useTransferEntries(family);
  const [picked, setPicked] = useState<string>();
  const wanted = picked ?? first;
  const packages = heldSubs(entries.all, wanted).reduce(withHeld, open);
  const sub = chosenOpen(packages, wanted);
  const entry = entries.of(sub?.id);
  const current = useCurrent({ packages, shown: sub?.id });
  return {
    open,
    packages,
    sub,
    entry,
    done: entry?.booked,
    meanwhile: entries.meanwhile(entry),
    others: besides(entries.all, sub?.id),
    pick: (id: string) => {
      setPicked(id);
      if (sub && sub.id !== id) entries.left(sub.id, family.dataUpdatedAt);
    },
    screen: entries.screen,
    idOf: entries.idOf,
    /**
     * A file may come after its form has left the screen: it goes to the package as it is by then,
     * and brings back neither that form nor a package that is gone.
     */
    changeOf: (id: string) => {
      const clientRequestId = entries.idOf(id);
      return (next: DraftChange) => {
        const now = current();
        const at = now.packages.find((p) => p.id === id);
        if (!at) return;
        if (now.shown === id) setPicked(id);
        entries.change({ sub: at, clientRequestId }, next);
      };
    },
    cancelled: (id: string) => {
      setPicked((at) => (at === id ? undefined : at));
      entries.drop(id);
    },
    booked: entries.booked,
  };
}
