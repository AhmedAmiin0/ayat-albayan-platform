import { leadStatusSchema } from '@ab/catalog';
import { id } from '@ab/core';
import { pipelineOwnerSchema } from '@ab/shared';
import { z } from 'zod';

const loose = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

export const PIPELINE_TABS = ['board', 'list'] as const;
export const pipelineTabSchema = z.enum(PIPELINE_TABS);
export type PipelineTab = z.infer<typeof pipelineTabSchema>;

/**
 * The page's state in the URL: the tab, the stage, the owner and the list's walked cursors, so
 * the browser's back from the booking wizard and a reload show the same page. A value that does
 * not parse is dropped, never an error; a default is left out. On custom pipelines the stage is
 * a stage id and `pipeline` names the pipeline (none or unknown: the server's first usable one);
 * both are ignored on lead statuses.
 */
const pipelineSearchSchema = z.object({
  tab: loose(pipelineTabSchema),
  stage: loose(z.union([leadStatusSchema, id()])),
  pipeline: loose(id()),
  owner: loose(pipelineOwnerSchema),
  after: loose(z.array(z.string().min(1).max(512)).max(200)),
});
export type PipelineSearch = z.infer<typeof pipelineSearchSchema>;

export const parsePipelineSearch = (raw: Record<string, unknown>): PipelineSearch =>
  pipelineSearchSchema.parse(raw);
