import { useMetaApps } from '@/ops/meta-apps/use-meta-apps';

/** A cached list stays on screen through a failed refetch. */
export function useMetaAppsList() {
  const apps = useMetaApps();
  return {
    apps: apps.data,
    failed: apps.isError && apps.data === undefined,
    retry: () => void apps.refetch(),
  };
}
