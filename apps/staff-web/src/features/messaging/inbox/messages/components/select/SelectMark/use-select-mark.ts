import { useSelection } from '@/features/messaging/inbox/messages/components/select/select-context';
import type { SelectMarkProps } from './SelectMark.types';

export function useSelectMark({ message }: SelectMarkProps) {
  const selection = useSelection();
  return {
    picked: selection.picked.has(message.id),
    toggle: () => selection.toggle(message),
  };
}
