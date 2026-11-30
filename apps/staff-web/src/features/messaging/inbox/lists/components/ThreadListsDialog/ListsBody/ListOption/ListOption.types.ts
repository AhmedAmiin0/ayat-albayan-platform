import type { ChatList } from '@ab/shared';

export interface ListOptionProps {
  list: ChatList;
  checked: boolean;
  onToggle: (id: string, on: boolean) => void;
}
