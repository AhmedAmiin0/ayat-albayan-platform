import type { ExportKind, ExportRequest } from '@/features/reporting/exports/api';

export interface ExportButtonProps {
  req: ExportRequest;
  label: string;
  /** The export being prepared: every button waits, and that one says so. */
  busy: ExportKind | null;
  onRun: (req: ExportRequest) => Promise<void>;
}
