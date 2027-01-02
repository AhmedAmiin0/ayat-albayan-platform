import type { DealSheetProps } from '@/inbox/leads/pipeline/DealList/DealSheet/DealSheet.types';

export type DealFormProps = Omit<DealSheetProps, 'open' | 'onClose'>;

/** The form's two checks, shown once a save was tried. */
export interface DealFormErrors {
  contact: string | null;
  title: string | null;
}
