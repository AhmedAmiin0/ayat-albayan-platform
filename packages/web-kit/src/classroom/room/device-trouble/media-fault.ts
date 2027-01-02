import { z } from 'zod';
import type { MediaFault } from './device-trouble.schemas';

// The names browsers give a failed getUserMedia: today's standard ones and the older ones.
const FAULTS: ReadonlyMap<string, MediaFault> = new Map([
  ['NotAllowedError', 'denied'],
  ['SecurityError', 'denied'],
  ['PermissionDeniedError', 'denied'],
  ['NotReadableError', 'busy'],
  ['AbortError', 'busy'],
  ['TrackStartError', 'busy'],
]);

const nameSchema = z
  .object({ name: z.string().min(1) })
  .transform((error) => error.name)
  .catch('unknown');

/** The error's name alone: a browser's message can name the person's own devices. */
export const faultName = (error: unknown): string => nameSchema.parse(error);

/** Without a name we know, the device is taken as not there (an old or insecure page has none). */
export const mediaFault = (error: unknown): MediaFault => FAULTS.get(faultName(error)) ?? 'missing';
