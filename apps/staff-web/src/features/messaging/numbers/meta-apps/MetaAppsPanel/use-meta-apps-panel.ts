import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { metaAppsQuery } from '@/features/messaging/numbers/meta-apps/meta-apps-api';

export function useMetaAppsPanel() {
  const list = useQuery(metaAppsQuery);
  const [adding, setAdding] = useState(false);
  return {
    apps: list.data ?? [],
    failed: list.isError,
    empty: list.data?.length === 0,
    adding,
    startAdding: () => setAdding(true),
    stopAdding: () => setAdding(false),
  };
}
