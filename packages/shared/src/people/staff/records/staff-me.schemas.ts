import { z } from 'zod';
import { papersChipSchema } from '../papers';
import { departmentRefSchema, staffJobSchema } from './staff-person.schemas';

/** GET /hr/me: what the phone's account page says of the signed-in person's own row. */
export const staffMeSchema = staffJobSchema.extend({
  /** The departments this person leads. */
  leads: z.array(departmentRefSchema),
  papers: papersChipSchema,
});
export type StaffMe = z.infer<typeof staffMeSchema>;
