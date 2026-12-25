import { z } from 'zod';
import { holdInputSchema } from './hold-rule';

/** One campaign of crm_broadcast_slice's answer (migration 20270102000140). */
export const sliceCampaignSchema = holdInputSchema.extend({
  id: z.uuid(),
  version: z.int(),
  name: z.string(),
  added: z.int(),
  finished: z.boolean(),
});
export type SliceCampaign = z.infer<typeof sliceCampaignSchema>;

export const sliceSchema = z.object({ campaigns: z.array(sliceCampaignSchema) });
