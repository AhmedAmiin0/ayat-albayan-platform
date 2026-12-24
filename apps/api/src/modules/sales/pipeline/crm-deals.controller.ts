import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  crmDealRoutes as routes,
  type DealBoard,
  type DealCardsPage,
  type DealContact,
  type DealsOfChat,
  type DealWriteResult,
} from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmSection } from '@/modules/messaging/numbers';
import {
  DealBoardService,
  DealLookupService,
  DealWriteService,
} from '@/modules/sales/pipeline/deals';

/** Deals on custom pipelines (R-LEAD-02, docs/77 §8); 404 while the pipeline section is off. */
@ApiBearerAuth()
@CrmSection('pipeline')
@Controller()
export class CrmDealsController {
  constructor(
    private readonly boards: DealBoardService,
    private readonly lookups: DealLookupService,
    private readonly writes: DealWriteService,
  ) {}

  @Route(routes.board)
  board(
    @RouteInput() { query }: RouteInputOf<typeof routes.board>,
    @CurrentUser() user: AuthUser,
  ): Promise<DealBoard> {
    return this.boards.board(query, user);
  }

  @Route(routes.cards)
  cards(
    @RouteInput() { query }: RouteInputOf<typeof routes.cards>,
    @CurrentUser() user: AuthUser,
  ): Promise<DealCardsPage> {
    return this.boards.cards(query, user);
  }

  @Route(routes.ofChat)
  ofChat(
    @RouteInput() { query }: RouteInputOf<typeof routes.ofChat>,
    @CurrentUser() user: AuthUser,
  ): Promise<DealsOfChat> {
    return this.lookups.ofChat(query.conversation, user);
  }

  @Route(routes.contacts)
  contacts(
    @RouteInput() { query }: RouteInputOf<typeof routes.contacts>,
    @CurrentUser() user: AuthUser,
  ): Promise<{ items: DealContact[] }> {
    return this.lookups.contacts(query.q, user);
  }

  @Route(routes.create)
  create(
    @RouteInput() { body }: RouteInputOf<typeof routes.create>,
    @CurrentUser() user: AuthUser,
  ): Promise<DealWriteResult> {
    return this.writes.create(body, user);
  }

  @Route(routes.update)
  update(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.update>,
    @CurrentUser() user: AuthUser,
  ): Promise<DealWriteResult> {
    return this.writes.update(params.id, body, user);
  }

  @Route(routes.move)
  @HttpCode(200)
  move(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.move>,
    @CurrentUser() user: AuthUser,
  ): Promise<DealWriteResult> {
    return this.writes.move(params.id, body, user);
  }
}
