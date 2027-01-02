import { z } from 'zod';

/** One's own camera before joining; `refused` comes from an iPhone, which tells it only here. */
export const previewState = z.enum(['off', 'opening', 'on', 'failed', 'refused']);
export type PreviewState = z.infer<typeof previewState>;
