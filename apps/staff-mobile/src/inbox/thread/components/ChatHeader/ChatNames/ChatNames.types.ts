import type { ChatHeaderProps } from '@/inbox/thread/components/ChatHeader/ChatHeader.types';

export type ChatNamesProps = Pick<
  ChatHeaderProps,
  'title' | 'subtitle' | 'status' | 'onTitlePress'
>;
