import { crmListTabs, crmTabWords, type CrmListTabs } from '@ab/client-core';
import type { CrmInboxPreviewRole } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { CrmViewer } from './crm-inbox.types';

export const TAB_WORDS = crmTabWords(t.crm.inbox.tabs);

/** The tabs this viewer (or the previewed role) shows; the rules live in client-core. */
export const listTabs = (
  viewer: CrmViewer,
  preview: CrmInboxPreviewRole | undefined,
): CrmListTabs => crmListTabs({ role: viewer.role, keys: viewer.keys, preview });
