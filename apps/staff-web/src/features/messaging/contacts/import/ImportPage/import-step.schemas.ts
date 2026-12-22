import { z } from 'zod';

/** The wizard's four steps (ContactImport board). */
export const IMPORT_STEPS = ['upload', 'map', 'review', 'run'] as const;
const importStepSchema = z.enum(IMPORT_STEPS);
export type ImportStep = z.infer<typeof importStepSchema>;
