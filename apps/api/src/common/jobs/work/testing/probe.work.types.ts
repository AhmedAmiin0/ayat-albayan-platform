import type { z } from 'zod';
import type { WorkTaker } from '@/common/jobs/work/work.types';

/** What the probe kinds carry. */
export type ProbePayload = z.ZodObject<{ n: z.ZodInt }, z.core.$strict>;

export type ProbeTaker = WorkTaker<ProbePayload>;
