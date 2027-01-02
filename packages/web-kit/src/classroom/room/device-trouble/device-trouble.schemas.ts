import { z } from 'zod';

export const mediaDeviceSchema = z.enum(['mic', 'cam']);

/** Why the browser did not open a device: refused, held by another app, or not there. */
export const mediaFaultSchema = z.enum(['denied', 'busy', 'missing']);
export type MediaFault = z.infer<typeof mediaFaultSchema>;

/** `lost`: it was open and stopped by itself, or could not be opened again after an absence. */
export const troubleKindSchema = z.enum([...mediaFaultSchema.options, 'lost']);

export const deviceTroubleSchema = z.object({ device: mediaDeviceSchema, kind: troubleKindSchema });
export type DeviceTrouble = z.infer<typeof deviceTroubleSchema>;
