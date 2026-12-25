import type { PipelineBase, PipelineSearch } from '@/features/sales/pipeline/api';

export interface PipelinePageProps {
  base: PipelineBase;
  search: PipelineSearch;
  onSearch: (next: PipelineSearch) => void;
}
