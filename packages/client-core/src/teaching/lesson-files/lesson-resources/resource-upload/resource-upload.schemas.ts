import { z } from 'zod';

/** Why a file was refused before it left the device, or why its upload failed after. */
export const RESOURCE_PROBLEMS = ['type', 'too_large', 'failed'] as const;
export const resourceProblemSchema = z.enum(RESOURCE_PROBLEMS);
export type ResourceProblem = z.infer<typeof resourceProblemSchema>;
