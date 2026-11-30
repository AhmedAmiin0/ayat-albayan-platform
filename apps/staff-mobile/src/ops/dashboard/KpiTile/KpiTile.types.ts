import type { Kpi } from '@/ops/dashboard/kpis';

export interface KpiTileProps {
  kpi: Kpi;
  selected: boolean;
  onPress?: () => void;
}
