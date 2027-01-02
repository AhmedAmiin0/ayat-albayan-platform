import type { SelectFilterFieldProps } from '@/components/table-toolbar/fields';

export interface LoadedSelectProps {
  select: SelectFilterFieldProps;
  waiting: boolean;
  failed: boolean;
  /** What is said when the choices did not load. */
  failure: string;
  onRetry: () => void;
}
