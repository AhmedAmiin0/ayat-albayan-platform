import { reportHistoryRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import type { ReportHistoryCalls } from './report-history-api.types';

/** A student's report history and a teacher's own report lists (docs/11 §4 R5, R11). */
export function reportHistoryCalls(call: Call): ReportHistoryCalls {
  return {
    student: (params, query) => call({ route: reportHistoryRoutes.student, params, query }),
    pending: () => call({ route: reportHistoryRoutes.pending }),
    mine: (query) => call({ route: reportHistoryRoutes.mine, query }),
  };
}
