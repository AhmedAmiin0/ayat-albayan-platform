import type { PriceListVersion } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { versionsQuery } from '@/features/finance/price-versions/api';
import { versionText } from '@/features/finance/price-versions/version-text';
import { versionsView } from './price-versions-page.helpers';

/** The page opens on the current version until another is picked; a draft copies the current. */
export function usePriceVersionsPage() {
  const versions = useQuery(versionsQuery());
  const [picked, setPicked] = useState<string | null>(null);
  const [drafting, setDrafting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const view = versionsView(versions.data, picked);
  return {
    ...view,
    loading: versions.isPending,
    failed: versions.isError,
    empty: versions.isSuccess && view.current === null,
    canDraft: view.current !== null && !drafting,
    draftSource: drafting ? view.current : null,
    notice,
    pick: setPicked,
    startDraft: () => setDrafting(true),
    stopDraft: () => setDrafting(false),
    published: (made: PriceListVersion) => {
      setDrafting(false);
      setPicked(made.id);
      setNotice(versionText(t.priceVersions.published, made.version));
    },
    dismiss: () => setNotice(null),
  };
}
