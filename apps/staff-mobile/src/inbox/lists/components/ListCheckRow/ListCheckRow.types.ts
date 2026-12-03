import type { ChatList } from '@ab/shared';

export interface ListCheckRowProps {
  list: ChatList;
  /** This chat is in the list. */
  checked: boolean;
  onToggle: () => void;
}
