import type { PublicPaymentLink } from '@ab/shared';
import { Controller, Header, Ip, Redirect, Req, Res, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { Route } from '@/common/http/route';
import { ZodParam } from '@/common/http/zod-inputs';
import { notFound } from '@/common/http/errors';
import { stripeLiveAllowed } from '@/config/env/env.stripe';
import { StripeEnabledGuard } from '@/modules/finance/stripe/gate/stripe-gate';
import { apiPublicOrigin } from '@/modules/finance/stripe/links/link-views';
import { toPublicLink } from '@/modules/finance/stripe/links/payment-links.mapper';
import { PaymentLinksRepo } from '@/modules/finance/stripe/links/payment-links.repo';
import { CheckoutService } from './checkout.service';
import { notFoundPageHtml, payPageHtml, resultPageHtml } from './pay-html';
import { PayLimit } from './pay-limit.repo';
import { payPageRoutes as routes } from './pay.routes';
import { appCookie, appPlatform, appReturnUrl, fromApp } from './pay-return';
import { html, isLinkToken, wantsJson, type HtmlReply, type PayRequest } from './pay-reply';

/** Opened from the app: Stripe's way back to /done or /cancelled carries this mark. */
function markAppReturn(req: PayRequest, res: HtmlReply, token: string): void {
  const os = appPlatform(req.query?.from);
  if (os) res.header('Set-Cookie', appCookie(token, os));
}

/** Public pages (docs/30): no personal data beyond the first name; rate-limited; 404 when off. */
@UseGuards(StripeEnabledGuard)
@Controller()
export class PayController {
  constructor(
    private readonly links: PaymentLinksRepo,
    private readonly checkout: CheckoutService,
    private readonly limit: PayLimit,
  ) {}

  @Route(routes.page)
  @Header('Cache-Control', 'no-store')
  async get(
    @Req() req: PayRequest,
    @Res({ passthrough: true }) res: HtmlReply,
  ): Promise<PublicPaymentLink | string> {
    const token = req.params.token ?? '';
    await this.limit.check(req.ip, token);
    const view = await this.publicView(token);
    res.header('Vary', 'Accept');
    if (wantsJson(req)) {
      if (!view) throw notFound('link_not_found');
      return view;
    }
    if (!view) return html(res, { status: 404, body: notFoundPageHtml() });
    markAppReturn(req, res, token);
    return html(res, { status: 200, body: payPageHtml(view, token) });
  }

  private async publicView(token: string): Promise<PublicPaymentLink | null> {
    const row = isLinkToken(token) ? await this.links.byToken(token) : null;
    return row ? toPublicLink(row, new Date()) : null;
  }

  @Route(routes.checkout)
  @Redirect()
  @Header('Cache-Control', 'no-store')
  async go(
    @ZodParam('token', z.string()) token: string,
    @Ip() ip: string,
  ): Promise<{ url: string; statusCode: number }> {
    await this.limit.check(ip, token);
    return { url: await this.checkout.target(token), statusCode: 303 };
  }

  @Route(routes.done)
  async done(@Req() req: PayRequest, @Res({ passthrough: true }) res: HtmlReply): Promise<string> {
    return this.result({ kind: 'done', req, res });
  }

  @Route(routes.cancelled)
  async cancelled(
    @Req() req: PayRequest,
    @Res({ passthrough: true }) res: HtmlReply,
  ): Promise<string> {
    return this.result({ kind: 'cancelled', req, res });
  }

  private async result(r: {
    kind: 'done' | 'cancelled';
    req: PayRequest;
    res: HtmlReply;
  }): Promise<string> {
    const token = r.req.params.token ?? '';
    await this.limit.check(r.req.ip, token);
    if (!isLinkToken(token) || !(await this.links.byToken(token)))
      return html(r.res, { status: 404, body: notFoundPageHtml() });
    const os = fromApp(r.req.headers.cookie);
    const back = {
      token,
      kind: r.kind,
      payOrigin: apiPublicOrigin(),
      android: os === 'android',
      live: stripeLiveAllowed(),
    };
    const app = os ? appReturnUrl(back) : null;
    const auto = r.req.query?.auto !== '0';
    return html(r.res, { status: 200, body: resultPageHtml({ kind: r.kind, token, app, auto }) });
  }
}
