import { describe, expect, it, vi } from 'vitest';
import type { TemplatesRepo } from '@/modules/messaging/whatsapp';
import { RenewalTexts } from '@/modules/finance/stripe/renewals/send';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import {
  CHILD,
  omaniQuote,
  renewalFacts,
  SAUDI_QUOTE,
} from '@/modules/finance/stripe/testing/renewal.fakes';

const URL = 'https://api.test.example/pay/token';
const BODY = 'انتهت باقة {{1}} ({{2}}). للتجديد بقيمة {{3}}: {{4}} شكرًا لكم.';

function setup(body: string | null = BODY) {
  const cached = vi.fn(async () => (body === null ? null : { body_ar: body }));
  return { texts: new RenewalTexts({ cached } as unknown as TemplatesRepo), cached };
}

describe('RenewalTexts.link', () => {
  it('fills the child, the lessons, the price with its sign and the address, in this order', async () => {
    const { texts, cached } = setup();
    const made = await texts.link(renewalFacts(), SAUDI_QUOTE, URL);
    expect(made.params).toEqual({ '1': CHILD, '2': '4 حلقات', '3': '145 ر.س', '4': URL });
    expect(made.body).toBe(
      `انتهت باقة ${CHILD} (4 حلقات). للتجديد بقيمة 145 ر.س: ${URL} شكرًا لكم.`,
    );
    expect(cached).toHaveBeenCalledWith('academy_package_renewal_link_v1');
  });

  it('a package quoted in rials says both amounts, as the card charges riyals', async () => {
    const quote = omaniQuote();
    const { params } = await setup().texts.link(renewalFacts(), quote, URL);
    const rials = quote.converted_from?.quote.afterDiscount ?? 0;
    expect(params['3']).toBe(`${rials} ر.ع = ${quote.afterDiscount} ر.س`);
    expect(rials).not.toBe(quote.afterDiscount);
  });

  it('a name on two lines becomes one, or WhatsApp refuses the message', async () => {
    const student = { ...renewalFacts().student, name: 'سهيلة\nأحمد' };
    const { params } = await setup().texts.link(renewalFacts({ student }), SAUDI_QUOTE, URL);
    expect(params['1']).toBe('سهيلة · أحمد');
  });

  it('a template that is not there has no text, and the values stand all the same', async () => {
    const made = await setup(null).texts.link(renewalFacts(), SAUDI_QUOTE, URL);
    expect([made.body, made.params['1']]).toEqual(['', CHILD]);
  });
});

describe('RenewalTexts.finished', () => {
  it('names the child', () => {
    expect(setup().texts.finished(renewalFacts())).toEqual({ '1': CHILD });
  });
});

describe('RenewalTexts.reply: the text an assistant would send by hand', () => {
  it('says the child, the lessons, the amount and the address', () => {
    const text = setup().texts.reply(linkRow({ amount: 145 }), URL);
    expect(text).toBe(`السلام عليكم، هذا رابط دفع باقة سهيلة أحمد (4 حلقات): 145 ر.س\n${URL}`);
  });

  it('says both amounts of a link charged in another currency', () => {
    const converted = linkRow({ amount: 107, original_amount: 11, original_currency: 'OMR' });
    expect(setup().texts.reply(converted, URL)).toBe(
      'السلام عليكم، هذا رابط دفع باقة سهيلة أحمد (4 حلقات). المبلغ 11 ر.ع، ويُدفع بالبطاقة بما ' +
        `يعادله: 107 ر.س.\n${URL}`,
    );
  });
});
