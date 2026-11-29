import { z } from 'zod';

/** Why a link may not pay a package as it is, in the order they are checked. */
const EXISTING_PROBLEMS = [
  'subscription_not_found',
  'package_not_unpaid',
  'has_payments',
  'link_already_open',
] as const;
export const existingProblemSchema = z.enum(EXISTING_PROBLEMS);
