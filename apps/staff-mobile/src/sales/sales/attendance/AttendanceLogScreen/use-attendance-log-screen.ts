import type { AttendanceTableRow } from '@ab/shared';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ApiError, t } from '@ab/mobile-kit';
import { useClockCycle } from '@/core/lib/clock';
import { useStudentHref, useTreeBase } from '@/core/nav/tree-base';
import {
  openAttendanceReport,
  useAttendanceLog,
} from '@/sales/sales/attendance/attendance-log-api';

/** 409 pdf_not_ready gets its own message; anything else the general error. */
const pdfError = (e: unknown): string =>
  e instanceof ApiError && e.status === 409 ? t.reports.error.pdf_not_ready : t.common.error;

export function useAttendanceLogScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const base = useTreeBase();
  const to = useStudentHref();
  const cycle = useClockCycle();
  const [month, setMonth] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const log = useAttendanceLog(base, id, month);
  const open = (row: AttendanceTableRow) => {
    if (!row.report_id) return;
    setError(null);
    const report = { studentId: id, reportId: row.report_id };
    void openAttendanceReport(base, report, to).catch((e: unknown) => setError(pdfError(e)));
  };
  return {
    cycle,
    month,
    error,
    log,
    open,
    pick: (m: string) => {
      setError(null);
      setMonth(m);
    },
  };
}
