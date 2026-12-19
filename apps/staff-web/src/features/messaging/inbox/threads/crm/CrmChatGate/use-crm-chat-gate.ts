import type { CrmInboxPreviewRole } from '@ab/shared';
import { useCrmScope } from '@/features/messaging/inbox/threads/crm/crm-inbox-context';

/** The role being previewed, if any. */
export const useCrmChatGate = (): CrmInboxPreviewRole | undefined => useCrmScope().preview;
