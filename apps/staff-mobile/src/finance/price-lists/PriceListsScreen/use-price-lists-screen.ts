import type { PriceListVersion } from '@ab/shared';
import { useState } from 'react';
import { t, useHolds } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { usePriceVersions } from '@/finance/price-lists/hooks';
import { listView } from './price-lists-screen.helpers';

const w = t.mobilePriceLists;
const back = () => backWithin('/more');

/** The versions, the one whose prices are open, and the new version form. */
export function usePriceListsScreen() {
  const manage = useHolds('pricing.manage');
  const versions = usePriceVersions();
  const [openId, setOpenId] = useState<string | null>(null);
  const [drafting, setDrafting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const list = versions.data?.versions ?? [];
  const startNew = () => {
    setNotice(null);
    setDrafting(true);
  };
  const published = (made: PriceListVersion) => {
    setDrafting(false);
    setOpenId(made.id);
    setNotice(w.published.replace('{n}', String(made.version)));
  };
  return {
    ...listView({ list, loaded: versions.isSuccess, manage, drafting }),
    back,
    openId,
    notice,
    loading: versions.isPending,
    failed: versions.isError,
    retry: () => void versions.refetch(),
    toggle: (id: string) => setOpenId((open) => (open === id ? null : id)),
    startNew,
    published,
    cancelNew: () => setDrafting(false),
  };
}
