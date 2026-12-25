import { z } from 'zod';

const megabytes = z
  .string()
  .regex(/^\d+m$/)
  .transform((text) => Number.parseInt(text, 10));

/** What of compose.yml says how much each part may take. */
export const partsSchema = z.object({
  name: z.string(),
  services: z.record(
    z.string(),
    z.object({ mem_limit: megabytes, container_name: z.string().optional() }),
  ),
});
