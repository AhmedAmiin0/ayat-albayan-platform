import { Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden } from '@/common/http/errors';
import { pipelineViewer, type PipelineViewer } from '@/modules/sales/pipeline/board';
import { PipelineSource } from '@/modules/sales/pipeline/common';

/**
 * The door of every deal route (docs/77-crm-pipeline-plan «Custom pipelines and deals»): an admin
 * or sales base role (403 pipeline_forbidden), contacts.read on top of the route's own key (403
 * contacts_required: a route's permissions are any-of), and custom as the source (409
 * source_changed). SQL checks the keys again.
 */
@Injectable()
export class DealAccess {
  constructor(private readonly source: PipelineSource) {}

  async viewer(user: AuthUser): Promise<PipelineViewer> {
    const viewer = pipelineViewer(user);
    if (!can(user, 'contacts.read')) throw forbidden('contacts_required');
    await this.source.assertIs('custom');
    return viewer;
  }
}
