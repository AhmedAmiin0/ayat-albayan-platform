import { pipelineShiftSchema, pipelineUpdateBodySchema, type PipelineUpdateBody } from '@ab/shared';
import { z } from 'zod';
import type { PipelinesRepo } from './pipelines.repo';
import type { ChangeTarget } from './pipeline-change.schemas';
import type { ChangeAsk } from './pipelines.types';

const STEP = z.record(pipelineShiftSchema, z.number()).readonly().decode({ up: -1, down: 1 });

const [byName, byShift, byArchive] = pipelineUpdateBodySchema.options;
/** The one change of a PATCH, flat, so one table runs it. */
const changeSchema = z.union([
  byName.transform(({ name }) => ({ kind: 'name' as const, name, step: 0 })),
  byShift.transform(({ shift }) => ({ kind: 'shift' as const, name: '', step: STEP[shift] })),
  byArchive.transform(() => ({ kind: 'archive' as const, name: '', step: 0 })),
]);
type ChangeKind = z.output<typeof changeSchema>['kind'];

/** The repo's six change methods. */
type ChangeRepo = Pick<
  PipelinesRepo,
  'savePipeline' | 'saveStage' | 'shiftPipeline' | 'shiftStage' | 'archivePipeline' | 'archiveStage'
>;
type Op = (repo: ChangeRepo, ask: ChangeAsk) => Promise<string>;

/** A save or a shift answers the row id, null when refused or gone. */
const saved = (id: string | null): string => (id === null ? 'not_found' : 'saved');

/** Each change of each target as one SQL outcome. */
const OPS: Record<ChangeTarget, Record<ChangeKind, Op>> = {
  pipeline: {
    name: async (repo, { viewer, id, name }) =>
      saved(await repo.savePipeline({ viewer, id, name })),
    shift: async (repo, { viewer, id, step }) =>
      saved(await repo.shiftPipeline({ viewer, id, step })),
    archive: (repo, { viewer, id, custom }) => repo.archivePipeline({ viewer, id, custom }),
  },
  stage: {
    name: async (repo, { viewer, id, name }) =>
      saved(await repo.saveStage({ viewer, pipeline: null, id, name })),
    shift: async (repo, { viewer, id, step }) => saved(await repo.shiftStage({ viewer, id, step })),
    archive: (repo, { viewer, id, custom }) => repo.archiveStage({ viewer, id, custom }),
  },
};

interface ChangeInput {
  target: ChangeTarget;
  body: PipelineUpdateBody;
  ask: Omit<ChangeAsk, 'name' | 'step'>;
}

/** Runs one PATCH of a pipeline or a stage and answers its SQL outcome. */
export function runChange(repo: ChangeRepo, input: ChangeInput): Promise<string> {
  const { kind, name, step } = changeSchema.parse(input.body);
  return OPS[input.target][kind](repo, { ...input.ask, name, step });
}
