import { useSelection } from '@/features/messaging/inbox/messages/components/select/select-context';
import type { SelectManyItemProps } from './SelectManyItem.types';

export function useSelectManyItem({ message, pick }: SelectManyItemProps) {
  const selection = useSelection();
  return { onClick: pick(() => selection.start(message)) };
}
