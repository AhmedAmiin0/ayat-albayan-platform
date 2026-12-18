import { createCrmInboxScope, useCrmScope, type CrmOpenedChat } from '@ab/client-core';
import type { CrmInboxPreviewRole } from '@ab/shared';

/** The phone's one scope: the list's preview and each chat opened from the gated list. */
export const crmScope = createCrmInboxScope();

export const useCrmPreview = (): CrmInboxPreviewRole | undefined =>
  useCrmScope(crmScope, (s) => s.preview);

/** The conversation of a chat opened from the gated list; null when opened another way. */
export const useCrmOpened = (thread: string): CrmOpenedChat | null =>
  useCrmScope(crmScope, (s) => s.opened[thread] ?? null);
