import type { LeadStatus } from '@ab/catalog';
import type { ReactNode } from 'react';

/**
 * The row's one choice (single, as WhatsApp): every chat, the unread ones, those waiting for her
 * reply, one lead stage, or one list by id.
 */
export type ChatChoice = 'all' | 'unread' | 'waiting' | { stage: LeadStatus } | { list: string };

export interface ChatListChipsProps {
  value: ChatChoice;
  onChange: (choice: ChatChoice) => void;
  /** A teacher's row has no lists. */
  lists?: boolean;
  children?: ReactNode;
}
