import { Sheet, t } from '@ab/mobile-kit';
import { DealForm } from './DealForm';
import type { DealSheetProps } from './DealSheet.types';

/**
 * «صفقة جديدة»: a contact the viewer may see, a title and a stage. It creates no lead and sends
 * nothing. The form mounts with each opening, so it starts empty.
 */
export function DealSheet({ open, onClose, ...form }: DealSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      testID="deal-sheet"
      label={t.crm.pipeline.deals.new}
      title={t.crm.pipeline.deals.new}
      size="large"
      scroll
    >
      {open ? <DealForm {...form} /> : null}
    </Sheet>
  );
}
