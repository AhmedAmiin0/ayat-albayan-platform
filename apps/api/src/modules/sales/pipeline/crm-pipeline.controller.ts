import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  crmPipelineRoutes as routes,
  type PipelineBoard,
  type PipelineCardsPage,
  type PipelineMoveResult,
} from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmSection } from '@/modules/messaging/numbers';
import { PipelineBoardService, PipelineMoveService } from '@/modules/sales/pipeline/board';

/** The sales pipeline on lead statuses (R-LEAD-01, docs/77 §8); 404 while the section is off. */
@ApiBearerAuth()
@CrmSection('pipeline')
@Controller()
export class CrmPipelineController {
  constructor(
    private readonly boards: PipelineBoardService,
    private readonly moves: PipelineMoveService,
  ) {}

  @Route(routes.board)
  board(
    @RouteInput() { query }: RouteInputOf<typeof routes.board>,
    @CurrentUser() user: AuthUser,
  ): Promise<PipelineBoard> {
    return this.boards.board(query.owner, user);
  }

  @Route(routes.cards)
  cards(
    @RouteInput() { query }: RouteInputOf<typeof routes.cards>,
    @CurrentUser() user: AuthUser,
  ): Promise<PipelineCardsPage> {
    return this.boards.cards(query, user);
  }

  @Route(routes.move)
  @HttpCode(200)
  move(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.move>,
    @CurrentUser() user: AuthUser,
  ): Promise<PipelineMoveResult> {
    return this.moves.move(params.id, body, user);
  }
}
