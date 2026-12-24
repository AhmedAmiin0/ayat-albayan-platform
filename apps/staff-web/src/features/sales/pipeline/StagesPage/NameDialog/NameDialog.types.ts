import type { NameEdit } from '@/features/sales/pipeline/StagesPage/StagesPage.types';

export interface NameDialogProps {
  edit: NameEdit;
  onClose: () => void;
}
