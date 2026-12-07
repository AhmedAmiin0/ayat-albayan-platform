import { z } from 'zod';
import { assistantDetailTabSchema } from '@ab/client-core';

/** `?tab=`; terms is the default and has no `?tab=`, anything else is dropped. */
export const assistantDetailTabSearch = z.object({
  tab: assistantDetailTabSchema.optional().catch(undefined),
});
