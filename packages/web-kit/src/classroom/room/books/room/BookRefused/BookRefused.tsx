import { Toast } from '@ab/web-kit/components/ui/overlay/Toast';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookRefusedProps } from './BookRefused.types';

/** The leader showed the last book again and it was refused: why it left the stage. */
export function BookRefused({ refused }: BookRefusedProps) {
  if (!refused.shown) return null;
  return (
    <Toast
      message={t.bookRoom.toggle.refused}
      tone="error"
      onDismiss={refused.hide}
      className="bottom-24"
    />
  );
}
