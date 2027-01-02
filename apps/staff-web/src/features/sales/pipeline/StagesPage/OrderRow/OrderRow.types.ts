import type {
  OrderTarget,
  StagesActions,
} from '@/features/sales/pipeline/StagesPage/StagesPage.types';

export interface OrderRowProps {
  target: OrderTarget;
  /** 2 for a pipeline, 3 for its stages. */
  level: 2 | 3;
  detail: string | null;
  first: boolean;
  last: boolean;
  actions: StagesActions;
}
