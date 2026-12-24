import { crmPipelinesWriteMutation } from '@ab/client-core';
import { pipelinesRefusalSchema, type PipelineUpdateBody } from '@ab/shared';
import { ApiError, t } from '@ab/web-kit';
import { pipelinesCalls } from '@/features/sales/pipeline/api';
import type { OrderKind, OrderTarget } from './StagesPage.types';

const P = t.crm.pipeline;

const UPDATE: Readonly<Record<OrderKind, typeof pipelinesCalls.update>> = {
  pipeline: pipelinesCalls.update,
  stage: pipelinesCalls.updateStage,
};

/** A rename, one place up or down, or archive, of a pipeline or a stage. */
export const orderWrite = crmPipelinesWriteMutation(
  (ask: { target: OrderTarget; body: PipelineUpdateBody }) =>
    UPDATE[ask.target.kind]({ id: ask.target.id, body: ask.body }),
);

/** A new pipeline (pipelineId null) or a new stage at the end of one. */
export const createWrite = crmPipelinesWriteMutation(
  (ask: { pipelineId: string | null; name: string }) =>
    ask.pipelineId === null
      ? pipelinesCalls.create({ name: ask.name })
      : pipelinesCalls.createStage({ id: ask.pipelineId, body: { name: ask.name } }),
);

/** A refused write in words: the 409 by name, anything else the failure sentence. */
export function orderErrorText(error: unknown): string | null {
  if (error === null) return null;
  const body = error instanceof ApiError ? pipelinesRefusalSchema.safeParse(error.body) : null;
  return body?.success === true ? P.errors[body.data.code] : P.stagesPage.failed;
}

/** A pipeline's or a stage's name inside a sentence: isolated (U+2068 … U+2069). */
export const spoken = (words: string, name: string): string =>
  words.replace('{name}', `\u2068${name}\u2069`);

/** The open deals of a stage, for pipeline.manage only (null otherwise). */
export const dealsOf = (n: number | null): string | null =>
  n === null ? null : P.stagesPage.openDeals.replace('{n}', String(n));
