import { scheduleRuleRoutes as routes } from '@ab/schedule';
import { type Call } from '../../../core/http';
import type { ScheduleRuleCalls } from './schedule-rules-api.types';

/** The weekly rules' admin calls on one api client; answers parsed strictly. */
export function scheduleRuleCalls(call: Call): ScheduleRuleCalls {
  return { refresh: () => call({ route: routes.refresh }) };
}
