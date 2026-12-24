import { Injectable } from '@nestjs/common';
import type { PipelineUpdateBody, PipelinesView } from '@ab/shared';
import { z } from 'zod';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { pipelineViewer } from '@/modules/sales/pipeline/board';
import { doneOrThrow, PipelineSource } from '@/modules/sales/pipeline/common';
import { runChange } from './pipeline-change';
import { pipelinesOf } from './pipelines.mapper';
import { PipelinesRepo } from './pipelines.repo';
import { changeTargetSchema, type ChangeTarget } from './pipeline-change.schemas';

const MISSING = z
  .record(changeTargetSchema, z.string())
  .readonly()
  .decode({ pipeline: 'pipeline_not_found', stage: 'stage_not_found' });
/** SQL answers null for a save it refused or a row that is gone. */
function savedOrMissing(id: string | null, target: ChangeTarget): { id: string } {
  if (id === null) throw notFound(MISSING[target]);
  return { id };
}

interface Edit {
  target: ChangeTarget;
  id: string;
  body: PipelineUpdateBody;
}

/**
 * Managing custom pipelines and their stages (docs/77-crm-pipeline-plan «Custom pipelines and
 * deals»): SQL checks pipeline.manage on an admin or sales base role again; a refused or gone
 * save is 404. Archive passes whether custom is the source, so the last usable pipeline stays.
 */
@Injectable()
export class PipelinesService {
  constructor(
    private readonly repo: PipelinesRepo,
    private readonly source: PipelineSource,
  ) {}

  async list(user: AuthUser): Promise<PipelinesView> {
    const viewer = pipelineViewer(user);
    const [found, source] = await Promise.all([this.repo.list(viewer.id), this.source.read()]);
    return { source, can_manage: can(user, 'pipeline.manage'), pipelines: pipelinesOf(found) };
  }

  async create(name: string, user: AuthUser): Promise<{ id: string }> {
    const viewer = pipelineViewer(user);
    const id = await this.repo.savePipeline({ viewer: viewer.id, id: null, name });
    return savedOrMissing(id, 'pipeline');
  }

  async createStage(pipeline: string, name: string, user: AuthUser): Promise<{ id: string }> {
    const viewer = pipelineViewer(user);
    const id = await this.repo.saveStage({ viewer: viewer.id, pipeline, id: null, name });
    return savedOrMissing(id, 'pipeline');
  }

  async update(edit: Edit, user: AuthUser): Promise<{ id: string }> {
    const viewer = pipelineViewer(user);
    const custom = (await this.source.read()) === 'custom';
    const outcome = await runChange(this.repo, {
      target: edit.target,
      body: edit.body,
      ask: { viewer: viewer.id, id: edit.id, custom },
    });
    doneOrThrow({ outcome, missing: MISSING[edit.target] });
    return { id: edit.id };
  }
}
