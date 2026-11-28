import { salesMoneyFamilyRoutes } from '@ab/shared';
import { type Call } from '../../core/http';
import type { SalesMoneyFamilyCalls } from './money-family-api.types';

/** Her students of a chat's family with their packages owed, on one api client. */
export function salesMoneyFamilyCalls(call: Call): SalesMoneyFamilyCalls {
  return {
    family: (query) => call({ route: salesMoneyFamilyRoutes.family, query }),
  };
}
