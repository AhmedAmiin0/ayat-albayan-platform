import type { TabOption } from '@ab/web-kit';
import type { PipelineTab } from '@/features/sales/pipeline/api';

export interface ViewTabsProps {
  idPrefix: string;
  tabs: TabOption<PipelineTab>[];
  value: PipelineTab;
  onChange: (tab: PipelineTab) => void;
}
