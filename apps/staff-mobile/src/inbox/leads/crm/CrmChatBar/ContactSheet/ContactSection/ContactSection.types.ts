import type { ReactNode } from 'react';
import type { ContactLine } from '@/inbox/leads/crm/CrmChatBar/ContactSheet/ContactSheet.types';

export interface ContactSectionProps {
  title: string;
  /** Said when there are no lines and no children. */
  empty: string;
  lines: readonly ContactLine[];
  children?: ReactNode;
}
