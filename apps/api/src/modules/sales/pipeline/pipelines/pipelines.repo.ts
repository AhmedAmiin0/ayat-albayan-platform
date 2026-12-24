import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type {
  ArchiveAsk,
  PipelineListRow,
  PipelineSaveAsk,
  ShiftAsk,
  StageSaveAsk,
} from './pipelines.types';

/**
 * The pipeline and stage RPCs (migration 20261230000160), service role only. A save or a shift
 * answers the row id, null when refused or gone; an archive answers its text outcome.
 */
@Injectable()
export class PipelinesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async list(viewer: string): Promise<PipelineListRow[]> {
    return rows(await this.db.rpc('crm_pipelines_list', { p_viewer: viewer }));
  }

  /** Live pipelines with a live stage: custom needs one. */
  async usable(): Promise<number> {
    return maybe(await this.db.rpc('crm_pipelines_usable', { p_except: null }));
  }

  async savePipeline(ask: PipelineSaveAsk): Promise<string | null> {
    const res = await this.db.rpc('crm_pipeline_save', {
      ...{ p_viewer: ask.viewer, p_id: ask.id, p_name: ask.name },
    });
    return maybe(res);
  }

  async saveStage(ask: StageSaveAsk): Promise<string | null> {
    const res = await this.db.rpc('crm_stage_save', {
      ...{ p_viewer: ask.viewer, p_pipeline: ask.pipeline, p_id: ask.id, p_name: ask.name },
    });
    return maybe(res);
  }

  async shiftPipeline(ask: ShiftAsk): Promise<string | null> {
    const res = await this.db.rpc('crm_pipeline_shift', {
      ...{ p_viewer: ask.viewer, p_id: ask.id, p_step: ask.step },
    });
    return maybe(res);
  }

  async shiftStage(ask: ShiftAsk): Promise<string | null> {
    const res = await this.db.rpc('crm_stage_shift', {
      ...{ p_viewer: ask.viewer, p_id: ask.id, p_step: ask.step },
    });
    return maybe(res);
  }

  async archivePipeline(ask: ArchiveAsk): Promise<string> {
    const res = await this.db.rpc('crm_pipeline_archive', {
      ...{ p_viewer: ask.viewer, p_id: ask.id, p_custom: ask.custom },
    });
    return maybe(res);
  }

  async archiveStage(ask: ArchiveAsk): Promise<string> {
    const res = await this.db.rpc('crm_stage_archive', {
      ...{ p_viewer: ask.viewer, p_id: ask.id, p_custom: ask.custom },
    });
    return maybe(res);
  }
}
