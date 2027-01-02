import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  crmPipelinesRoutes as routes,
  type PipelineSourceBody,
  type PipelinesView,
} from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmSection } from '@/modules/messaging/numbers';
import { PipelineSourceService, PipelinesService } from '@/modules/sales/pipeline/pipelines';

type Saved = Promise<{ id: string }>;

/** Custom pipelines, their stages and the stage source (docs/77 §8); 404 while off. */
@ApiBearerAuth()
@CrmSection('pipeline')
@Controller()
export class CrmPipelinesController {
  constructor(
    private readonly pipelines: PipelinesService,
    private readonly sources: PipelineSourceService,
  ) {}

  @Route(routes.list)
  list(@CurrentUser() user: AuthUser): Promise<PipelinesView> {
    return this.pipelines.list(user);
  }

  @Route(routes.create)
  create(
    @RouteInput() { body }: RouteInputOf<typeof routes.create>,
    @CurrentUser() user: AuthUser,
  ): Saved {
    return this.pipelines.create(body.name, user);
  }

  @Route(routes.update)
  update(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.update>,
    @CurrentUser() user: AuthUser,
  ): Saved {
    return this.pipelines.update({ target: 'pipeline', id: params.id, body }, user);
  }

  @Route(routes.createStage)
  createStage(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.createStage>,
    @CurrentUser() user: AuthUser,
  ): Saved {
    return this.pipelines.createStage(params.id, body.name, user);
  }

  @Route(routes.updateStage)
  updateStage(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.updateStage>,
    @CurrentUser() user: AuthUser,
  ): Saved {
    return this.pipelines.update({ target: 'stage', id: params.id, body }, user);
  }

  @Route(routes.source)
  source(
    @RouteInput() { body }: RouteInputOf<typeof routes.source>,
    @CurrentUser() user: AuthUser,
  ): Promise<PipelineSourceBody> {
    return this.sources.save(body, user.id);
  }
}
