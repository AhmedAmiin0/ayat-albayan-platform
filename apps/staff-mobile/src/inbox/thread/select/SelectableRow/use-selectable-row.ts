import { t } from '@ab/mobile-kit';
import { quoteOf, quoteText } from '@/inbox/messages/hooks/quote-text';
import {
  messageSelection,
  useIsPicked,
  useSelecting,
} from '@/inbox/thread/select/message-selection';
import type { SelectableRowProps } from './SelectableRow.types';

export function useSelectableRow({ message }: SelectableRowProps) {
  const selecting = useSelecting();
  const picked = useIsPicked(message.id);
  return {
    selecting,
    picked,
    label: `${t.inbox.select.check}: ${quoteText(quoteOf(message))}`,
    toggle: () => messageSelection.getState().toggle(message.id),
  };
}
