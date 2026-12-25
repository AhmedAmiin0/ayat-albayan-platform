import { userRoleSchema } from '@ab/catalog';
import { z } from 'zod';

const textOrNull = z.string().nullable().catch(null);

/** One that is absent or of another type reads as null; without `sub` the token is refused. */
export const accessClaimsSchema = z.object({
  sub: z.string().min(1),
  email: textOrNull,
  session_id: textOrNull,
  user_role: userRoleSchema.nullable().catch(null),
});
