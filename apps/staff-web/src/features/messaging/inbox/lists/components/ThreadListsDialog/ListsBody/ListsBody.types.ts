import type { ChatList } from '@ab/shared';

export interface ListsBodyProps {
  lists: { isPending: boolean; isError: boolean; data?: readonly ChatList[] };
  member: ReadonlySet<string>;
  onToggle: (id: string, on: boolean) => void;
}
