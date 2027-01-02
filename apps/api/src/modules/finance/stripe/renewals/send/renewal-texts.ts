import { counted } from '@ab/core';
import type { ChargeQuote } from '@ab/money';
import {
  type LinkOriginal,
  renderTemplateBody,
  sendableTemplateParams,
  type TemplateKey,
  type TemplateParams,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { ar } from '@/common/infra/i18n/server-text';
import { own } from '@/common/infra/own-value';
import { linkOriginal } from '@/modules/finance/stripe/links/link-original';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import { fill, money } from '@/modules/finance/stripe/links/text';
import type {
  RenewalFacts,
  RenewalLinkText,
} from '@/modules/finance/stripe/renewals/renewals.types';
import { TemplatesRepo } from '@/modules/messaging/whatsapp';

/** What {{1}}, {{2}}… of the link's template are, in the order of its approved text. */
export const RENEWAL_LINK_SLOTS = ['student', 'lessons', 'price', 'url'] as const;
export const LINK_TEMPLATE = 'academy_package_renewal_link_v1' satisfies TemplateKey;
export const FINISHED_TEMPLATE = 'package_finished' satisfies TemplateKey;

const sign = (currency: string): string => own(ar.pricing.currencies, currency) ?? currency;
const lessonsText = (n: number): string => counted(ar.schedule.lessonCount, n);

/** The {slots} of an amount; of both amounts when the card charges another currency. */
const amounts = (charged: LinkOriginal, original: LinkOriginal | null): Record<string, string> => ({
  amount: money(charged.amount),
  currency: sign(charged.currency),
  ...(original && {
    original: money(original.amount),
    originalCurrency: sign(original.currency),
  }),
});

const originalOf = ({ converted_from: from }: ChargeQuote): LinkOriginal | null =>
  from ? { amount: from.quote.afterDiscount, currency: from.currency } : null;

function priceText(quote: ChargeQuote): string {
  const original = originalOf(quote);
  const charged = { amount: quote.afterDiscount, currency: quote.currency };
  const text = original ? ar.paymentLinks.equalAmounts : '{amount} {currency}';
  return fill(text, amounts(charged, original));
}

/** The words of the renewal messages. */
@Injectable()
export class RenewalTexts {
  constructor(private readonly templates: TemplatesRepo) {}

  /** The link's template: its values, and the text a family reads (empty without the template). */
  async link(facts: RenewalFacts, quote: ChargeQuote, url: string): Promise<RenewalLinkText> {
    const values = {
      student: facts.student.name,
      lessons: lessonsText(quote.lessons),
      price: priceText(quote),
      url,
    };
    const body_ar = (await this.templates.cached(LINK_TEMPLATE))?.body_ar ?? '';
    const [one, two, three, four] = RENEWAL_LINK_SLOTS;
    const params = sendableTemplateParams(
      { key: LINK_TEMPLATE, body_ar },
      { '1': values[one], '2': values[two], '3': values[three], '4': values[four] },
    );
    return { params, body: renderTemplateBody(body_ar, params) };
  }

  /** The values of «the package is finished». */
  finished(facts: RenewalFacts): TemplateParams {
    const template = { key: FINISHED_TEMPLATE, body_ar: '' };
    return sendableTemplateParams(template, { '1': facts.student.name });
  }

  /** The answer to a family: the text an assistant sends with a link she made by hand. */
  reply(link: LinkRow, url: string): string {
    const original = linkOriginal(link);
    const { message, messageConverted } = ar.paymentLinks;
    return fill(original ? messageConverted : message, {
      student: link.student?.name ?? '',
      lessons: lessonsText(link.lessons),
      ...amounts(link, original),
      url,
    });
  }
}
