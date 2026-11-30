import type { CustomValues } from '@/features/platform/custom-config';
import type { ValuesSearch } from '@/features/platform/settings/values/values-search';

export interface ValuesBodyProps {
  search: ValuesSearch;
  onSearch: (next: ValuesSearch) => void;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  custom: CustomValues;
}
