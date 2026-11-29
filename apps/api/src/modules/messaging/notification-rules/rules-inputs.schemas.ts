import { z } from 'zod';
import { CLIENT_HEADER } from '@/common/telemetry/client-usage/client-tag';

/** Never a 400: an unreadable or repeated X-AB-Client reads as absent, so the client is v1. */
export const clientHeadersSchema = z.object({
  [CLIENT_HEADER]: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .catch(undefined),
});

export type ClientHeaders = z.infer<typeof clientHeadersSchema>;
