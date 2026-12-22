import { crmHandleSchema } from '@ab/shared';
import { z } from 'zod';

/** One row handed to crm_contacts_import_apply (migration 20261229000170). */
const crmApplyRowSchema = z.object({
  row_no: z.int().min(1),
  phone: z.string().nullable(),
  name: z.string().nullable(),
  handles: z.array(crmHandleSchema),
  values: z.record(z.string(), z.string()),
  tag_ids: z.array(z.string()),
  note: z.string().nullable(),
  owner: z.string().nullable(),
});
export type CrmApplyRow = z.infer<typeof crmApplyRowSchema>;
