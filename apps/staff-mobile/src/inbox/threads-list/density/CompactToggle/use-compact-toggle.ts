import { inboxDensity, useCompactList } from '@/inbox/threads-list/density/inbox-density';

export function useCompactToggle() {
  const compact = useCompactList();
  return { compact, flip: () => inboxDensity.getState().setCompact(!compact) };
}
