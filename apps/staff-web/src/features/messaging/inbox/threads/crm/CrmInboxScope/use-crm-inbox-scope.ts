import { createCrmInboxScope, useCrmScope as useScopeSlice } from '@ab/client-core';
import { useState } from 'react';
import type { CrmScope } from '@/features/messaging/inbox/threads/crm/crm-inbox.types';
import { useCrmInboxOn } from '@/features/messaging/inbox/threads/crm/use-crm-inbox-on';

/** One scope store per inbox page: the list and the chat beside it read the same one. */
export function useCrmInboxScope(): CrmScope {
  const [store] = useState(createCrmInboxScope);
  const { setPreview, open } = store.getState();
  return {
    on: useCrmInboxOn(),
    preview: useScopeSlice(store, (s) => s.preview),
    opened: useScopeSlice(store, (s) => s.opened),
    setPreview,
    open,
  };
}
