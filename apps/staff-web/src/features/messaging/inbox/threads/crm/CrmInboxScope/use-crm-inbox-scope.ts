import type { CrmInboxPreviewRole } from '@ab/shared';
import { useState } from 'react';
import type { CrmOpened, CrmScope } from '@/features/messaging/inbox/threads/crm/crm-inbox.types';
import { useCrmInboxOn } from '@/features/messaging/inbox/threads/crm/use-crm-inbox-on';

export function useCrmInboxScope(): CrmScope {
  const [preview, setPreview] = useState<CrmInboxPreviewRole | undefined>(undefined);
  const [opened, open] = useState<CrmOpened | null>(null);
  return { on: useCrmInboxOn(), preview, setPreview, opened, open };
}
