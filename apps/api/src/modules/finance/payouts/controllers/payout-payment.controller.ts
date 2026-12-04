import { payoutRoutes as routes, type SignedDownload } from '@ab/shared';
import type { PayoutView } from '@ab/money';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { PayoutsPayment } from '@/modules/finance/payouts/payouts.payment';

type In<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/** Y4 marks paid with its receipt: settlement and status in one transaction (PayoutsPayment). */
@ApiBearerAuth()
@Controller()
export class PayoutPaymentController {
  constructor(private readonly payment: PayoutsPayment) {}

  @Route(routes.receipt)
  receipt(@RouteInput() { params }: In<'receipt'>): Promise<SignedDownload> {
    return this.payment.receipt(params.id);
  }

  @Route(routes.pay)
  @HttpCode(200)
  pay(
    @RouteInput() { params, body }: In<'pay'>,
    @CurrentUser() user: AuthUser,
  ): Promise<PayoutView> {
    return this.payment.pay(params.id, body, user.id);
  }
}
