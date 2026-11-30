import { salesTrialDateRoutes, trialDateRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { TrialDateCalls } from './trial-date-api.types';

/** The admin's trial dates of any student; answers parsed strictly. */
export function trialDateCalls(call: Call): TrialDateCalls {
  return {
    history: (studentId) => call({ route: trialDateRoutes.history, query: { studentId } }),
    check: (body) => call({ route: trialDateRoutes.check, body }),
    pick: (body) => call({ route: trialDateRoutes.pick, body }),
  };
}

/** The sales assistant's trial dates of her own students; answers parsed strictly. */
export function salesTrialDateCalls(call: Call): TrialDateCalls {
  return {
    history: (studentId) => call({ route: salesTrialDateRoutes.history, query: { studentId } }),
    check: (body) => call({ route: salesTrialDateRoutes.check, body }),
    pick: (body) => call({ route: salesTrialDateRoutes.pick, body }),
  };
}
