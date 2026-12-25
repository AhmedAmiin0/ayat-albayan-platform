import { z } from 'zod';

/** The one row of agora_usage(). */
export const agoraMonthSchema = z.object({ used_minutes: z.int(), unheard: z.boolean() });
