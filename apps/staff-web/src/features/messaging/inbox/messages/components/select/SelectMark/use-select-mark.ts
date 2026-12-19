import { t } from '@ab/web-kit';
import { useSelection } from '@/features/messaging/inbox/messages/components/select/select-context';
import { quoteOf, quoteText } from '@/features/messaging/inbox/messages/lib/quote';
import type { SelectMarkProps } from './SelectMark.types';

export function useSelectMark({ message }: SelectMarkProps) {
  const selection = useSelection();
  return {
    picked: selection.picked.has(message.id),
    label: `${t.inbox.select.check}: ${quoteText(quoteOf(message))}`,
    toggle: () => selection.toggle(message),
  };
}
