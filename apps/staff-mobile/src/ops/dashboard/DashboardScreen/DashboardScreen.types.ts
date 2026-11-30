import type { DashboardWork, WorkTab } from '@ab/money';
import type { Kpi } from '@/ops/dashboard/kpis';

export interface DashboardScreenState {
  subtitle: string;
  kpis: Kpi[] | undefined;
  work: DashboardWork | undefined;
  tab: WorkTab;
  setTab: (tab: WorkTab) => void;
  /** Nothing saved to show for the week's numbers. */
  summaryFailed: boolean;
  /** Only the work lists failed; the numbers' own error already covers both. */
  workFailed: boolean;
  refresh: () => void;
}
