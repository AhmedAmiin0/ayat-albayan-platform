import { Injectable } from '@nestjs/common';
import type { PipelineSourceBody } from '@ab/shared';
import { AuditService } from '@/common/audit/audit.service';
import { SINGLETON_ENTITY_ID } from '@/common/audit/singleton-entity';
import { conflict } from '@/common/http/errors';
import { PipelineSource } from '@/modules/sales/pipeline/common';
import { PipelinesRepo } from './pipelines.repo';

/**
 * PUT /admin/crm/pipeline/source (docs/77-crm-pipeline-plan «Custom pipelines and deals»): custom
 * is refused while no pipeline is usable (live with a live stage). Changing the source touches no
 * lead and no deal: deals are only hidden on lead statuses. Audited as a settings change.
 */
@Injectable()
export class PipelineSourceService {
  constructor(
    private readonly source: PipelineSource,
    private readonly repo: PipelinesRepo,
    private readonly audit: AuditService,
  ) {}

  async save({ source }: PipelineSourceBody, actorId: string): Promise<PipelineSourceBody> {
    const missing = source === 'custom' && (await this.repo.usable()) === 0;
    if (missing) throw conflict('pipeline_missing');
    const before = await this.source.read();
    await this.source.write(source, actorId);
    await this.audit.record({
      actorId,
      entity: 'settings',
      entityId: SINGLETON_ENTITY_ID,
      action: 'crm_pipeline_source',
      before: { source: before },
      after: { source },
    });
    return { source };
  }
}
