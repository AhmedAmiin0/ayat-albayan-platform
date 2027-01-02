import { crmDealsOfChatQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { usePermissions, usePublicConfig } from '@ab/web-kit';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { useCrmChat } from '@/features/messaging/inbox/threads/crm/use-crm-chat';
import type { DealsBlockProps } from './DealsBlock.types';
import { dealCalls, dealRow, dealsShown, dealsTree } from './deals-block.helpers';

/**
 * The chat's contact's deals: only with the pipeline section on, the custom source, pipeline.read
 * and contacts.read, never for a teacher. Read by the conversation id, so it works with the
 * contacts section off.
 */
export function useDealsBlock({ phone }: DealsBlockProps) {
  const config = usePublicConfig();
  const { can } = usePermissions();
  const chat = useCrmChat(phone);
  const tree = dealsTree(useInboxMode());
  const shown = dealsShown({ config, can, tree, chat: chat.id });
  const deals = useQuery({ ...crmDealsOfChatQuery(dealCalls, chat.id ?? ''), enabled: shown });
  const items = deals.data?.items ?? [];
  return {
    shown,
    deals,
    rows: items.map((d) => dealRow(d, tree ?? 'admin')),
    none: deals.isSuccess && items.length === 0,
  };
}
