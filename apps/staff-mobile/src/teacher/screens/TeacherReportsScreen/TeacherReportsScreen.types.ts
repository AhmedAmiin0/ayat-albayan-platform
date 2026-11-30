import type { ReactElement } from 'react';

export type ReportsView = 'pending' | 'submitted' | 'students';

export interface ReportListRow {
  key: string;
  row: ReactElement;
}

export interface ReportRows {
  data: readonly ReportListRow[];
  loaded: boolean;
  failed: boolean;
  empty: string;
  refreshing: boolean;
  refresh: () => void;
  more?: () => void;
}

export interface TeacherReportsScreenState {
  view: ReportsView;
  setView: (view: ReportsView) => void;
  shown: ReportRows;
}
