import { DASHBOARD_PANELS } from './dashboard-panels';
import type { DashboardPanelProps } from './DashboardPanel.types';

/** The open tab's section of /admin: one list or chart group at a time (docs/66 UX-R2-5). */
export function DashboardPanel({ tab, view }: DashboardPanelProps) {
  return <div className="grid grid-cols-1 gap-8">{DASHBOARD_PANELS[tab](view)}</div>;
}
