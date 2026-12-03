import type { ReactNode } from 'react';
import type { ExportButtonProps } from '@/features/reporting/exports/ExportButton/ExportButton.types';

export interface ExportRowProps extends ExportButtonProps {
  /** What the export covers, or the control that picks it. */
  detail: ReactNode;
}
