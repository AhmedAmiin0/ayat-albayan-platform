import { payoutRoutes as routes } from '@ab/shared';
import type { PayoutGenerateResult, PayoutView } from '@ab/money';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest } from '@/common/http/errors';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { PayoutsGenerator } from '@/modules/finance/payouts/payouts.generate';
import { PayoutsLedger } from '@/modules/finance/payouts/payouts.ledger';
import { PayoutsService } from '@/modules/finance/payouts/payouts.service';

type In<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/** Teacher payouts per month (Y1–Y4, R-PAY-02, R-TCH-04). Admin only. CSV: /exports (B4). */
@ApiBearerAuth()
@Controller()
export class PayoutsController {
  constructor(
    private readonly payouts: PayoutsService,
    private readonly generator: PayoutsGenerator,
    private readonly ledger: PayoutsLedger,
  ) {}

  @Route(routes.month)
  async month(@RouteInput() { query }: In<'month'>): Promise<PayoutView[]> {
    return this.ledger.annotate(await this.payouts.month(query.month));
  }

  @Route(routes.generate)
  @HttpCode(200)
  generate(
    @RouteInput({ badParam: () => badRequest('invalid_month') }) { params }: In<'generate'>,
    @CurrentUser() user: AuthUser,
  ): Promise<PayoutGenerateResult> {
    return this.generator.generate(params.month, user.id);
  }

  @Route(routes.approve)
  @HttpCode(200)
  approve(
    @RouteInput() { params }: In<'approve'>,
    @CurrentUser() user: AuthUser,
  ): Promise<PayoutView> {
    return this.payouts.approve(params.id, user.id);
  }

  @Route(routes.reopen)
  @HttpCode(200)
  reopen(
    @RouteInput() { params }: In<'reopen'>,
    @CurrentUser() user: AuthUser,
  ): Promise<PayoutView> {
    return this.ledger.reopen(params.id, user.id);
  }

  @Route(routes.unpay)
  @HttpCode(200)
  unpay(
    @RouteInput() { params, body }: In<'unpay'>,
    @CurrentUser() user: AuthUser,
  ): Promise<PayoutView> {
    return this.ledger.unpay(params.id, { ...body, actorId: user.id });
  }
}
