import { Toast } from '@ab/web-kit';
import { SelectionContext } from '@/features/messaging/inbox/messages/components/select/select-context';
import type { SelectionProviderProps } from './SelectionProvider.types';
import { useSelectionProvider } from './use-selection-provider';

/** One chat's multi-select: ThreadPane is keyed by phone, so another chat starts with none. */
export function SelectionProvider({ children }: SelectionProviderProps) {
  const s = useSelectionProvider();
  return (
    <SelectionContext value={s.selection}>
      {children}
      {s.notice && (
        <Toast
          message={s.notice.text}
          tone={s.notice.tone}
          duration={s.notice.text.includes('\n') ? 10_000 : 3000}
          className="whitespace-pre-line"
          onDismiss={s.dismiss}
        />
      )}
    </SelectionContext>
  );
}
