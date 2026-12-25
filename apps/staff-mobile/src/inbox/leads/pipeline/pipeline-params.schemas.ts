import { id } from '@ab/core';
import { pipelineOwnerSchema } from '@ab/shared';
import { z } from 'zod';

/**
 * The pipeline's picks in the route (`?pipeline=&stage=&owner=`): anything unknown is the default
 * (the first usable pipeline, the opening stage, the role's own owner filter).
 */
export const pipelineParamsSchema = z.object({
  pipeline: id().optional().catch(undefined),
  stage: z.string().min(1).max(64).optional().catch(undefined),
  owner: pipelineOwnerSchema.optional().catch(undefined),
});
export type PipelineParams = z.infer<typeof pipelineParamsSchema>;
