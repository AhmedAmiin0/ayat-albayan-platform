import { crmPipelineSourceSchema } from '@ab/settings';
import type { PipelineSourceBody } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { conflict } from '@/common/http/errors';
import { readSlice } from '@/common/settings/settings-slice';
import { SettingsService } from '@/common/settings/settings.service';

const KEYS = ['crm_pipeline_source'] as const;
/** A stored value this build does not know reads as the default, never as custom. */
const storedSchema = crmPipelineSourceSchema.catch('lead_status');

type Source = PipelineSourceBody['source'];

/**
 * crm_pipeline_source (docs/77-crm-pipeline-plan «Custom pipelines and deals»): an owned key that
 * PATCH /settings never writes, written through the same store write as the crm switches.
 */
@Injectable()
export class PipelineSource {
  constructor(private readonly store: SettingsService) {}

  async read(): Promise<Source> {
    const { crm_pipeline_source: stored } = await readSlice(this.store, KEYS);
    return storedSchema.parse(stored);
  }

  /** 409 source_changed for a route of the source not in use; the client reloads. */
  async assertIs(source: Source): Promise<void> {
    if ((await this.read()) !== source) throw conflict('source_changed');
  }

  write(source: Source, actorId: string): Promise<void> {
    return this.store.write({ crm_pipeline_source: source }, actorId);
  }
}
