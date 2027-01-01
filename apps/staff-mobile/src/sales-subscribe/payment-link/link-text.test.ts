import { ApiError, t, ltr } from '@ab/mobile-kit';
import { planText } from '@/subscribe';
import { linkQuote, paymentLink } from '@/sales-subscribe/testing/link-fixtures';
import {
  agreedLine,
  checkAmount,
  linkErrorText,
  linkMessage,
  minLine,
  priceNotes,
  referenceLine,
} from './link-text';

const pl = t.paymentLinks;
const CAP = { reference: 180, maxDiscountPct: 10 };

test('the agreed amount: positive, ≤ 2 decimals, Arabic digits too, not below the cap', () => {
  expect(checkAmount('170', CAP)).toEqual({ ok: true, amount: 170 });
  expect(checkAmount('١٦٢', CAP)).toEqual({ ok: true, amount: 162 });
  expect(checkAmount('161.99', CAP)).toEqual({ ok: false, error: pl.error.discount_too_large });
  expect(checkAmount('0', CAP)).toEqual({ ok: false, error: t.salesMoney.error.amount });
  expect(checkAmount('', CAP)).toEqual({ ok: false, error: t.salesMoney.error.amount });
  expect(checkAmount('1', { reference: 180, maxDiscountPct: null })).toEqual({
    ok: true,
    amount: 1,
  });
});

test('the chat text: the student, the lessons, the amount and the platform link', () => {
  const text = linkMessage(paymentLink());
  expect(text).toContain('ريم');
  expect(text).toContain('12');
  expect(text).toContain('170');
  expect(text).toContain('https://app.example.test/pay/tok-1');
  expect(text).not.toMatch(/\{\w+\}/);
});

test('a converted link says what the family was quoted and that the card charges its equivalent', () => {
  const text = linkMessage(paymentLink({ amount: 107, original: { amount: 11, currency: 'OMR' } }));
  expect(text).toBe(
    `السلام عليكم، هذا رابط دفع باقة ريم (12 حلقة). المبلغ ${ltr('11')} ر.ع، ويُدفع بالبطاقة بما يعادله: ${ltr('107')} ر.س.\nhttps://app.example.test/pay/tok-1`,
  );
});

test('a link that was not converted keeps its text', () => {
  const plain = linkMessage(paymentLink());
  expect(linkMessage(paymentLink({ original: null }))).toBe(plain);
  expect(plain).toBe(
    `السلام عليكم، هذا رابط دفع باقة ريم (12 حلقة): 170 ر.س\nhttps://app.example.test/pay/tok-1`,
  );
});

test('reference, minimum and agreed lines carry the isolated amount', () => {
  expect(referenceLine(180, 'SAR')).toContain(ltr('180'));
  expect(minLine(162, 'SAR')).toContain(ltr('162'));
  expect(agreedLine(170, 'SAR')).toContain(ltr('170'));
  expect(referenceLine(180, 'SAR')).not.toMatch(/\{\w+\}/);
});

test('API codes in her words; currency_mismatch names the package currency; else the fallback', () => {
  expect(linkErrorText(new ApiError(403, { code: 'discount_not_allowed' }))).toBe(
    pl.error.discount_not_allowed,
  );
  expect(linkErrorText(new ApiError(409, { code: 'gender_rule' }))).toBe(t.genderRule.refused);
  expect(linkErrorText(new ApiError(400, { code: 'not_a_renewal' }))).toBe(pl.error.not_a_renewal);
  expect(linkErrorText(new ApiError(400, { code: 'currency_mismatch', currency: 'USD' }))).toBe(
    pl.error.currency_mismatch.replace('{currency}', 'USD'),
  );
  expect(linkErrorText(new ApiError(409, { code: 'link_not_open' }), pl.mobile.cancelFailed)).toBe(
    pl.error.link_not_open,
  );
  expect(linkErrorText(new Error('offline'), pl.mobile.cancelFailed)).toBe(pl.mobile.cancelFailed);
});

test('the refusals of the package behind the link (a duplicate, an overlap) say to pay the open package', () => {
  const text = (code: string, status = 409) => linkErrorText(new ApiError(status, { code }));
  expect(text('duplicate_open_package')).toBe(pl.error.duplicate_open_package);
  expect(text('renewal_overlaps_current', 400)).toBe(pl.error.renewal_overlaps_current);
  expect(text('teacher_not_found', 400)).toBe(t.salesMoney.error.teacher_not_found);
  expect(text('client_request_reused')).toBe(t.salesMoney.error.client_request_reused);
  expect(text('made_up_code')).toBe(pl.error.generic);
  expect(text('currency_mismatch', 400)).toBe(pl.error.currency_mismatch);
});

test('priceNotes: a new package has its plan and the SAR note when converted; an open one none', () => {
  const plan = planText(linkQuote().quote);
  expect(priceNotes(linkQuote(), true)).toEqual([plan]);
  expect(priceNotes(linkQuote({ converted_from: 'OMR' }), true)).toEqual([plan, pl.convertedNote]);
  expect(priceNotes(linkQuote({ converted_from: 'OMR' }), false)).toEqual([]);
});

test('the plan of a length without its own word reads in minutes, never a bare number', () => {
  expect(planText({ ...linkQuote().quote, duration: 40 })).toContain('40 دقيقة');
});

test('priceNotes: a converted quote with its original shows both amounts', () => {
  const quote = linkQuote({ converted_from: 'OMR', original: { amount: 11, currency: 'OMR' } });
  const both = `${ltr('11')} ر.ع = ${ltr(String(quote.quote.afterDiscount))} ر.س`;
  expect(priceNotes(quote, true)[1]).toContain(both);
  expect(priceNotes(quote, true)[1]).not.toMatch(/\{\w+\}/);
});

test('the lesson count follows the Arabic plural forms', () => {
  expect(linkMessage(paymentLink({ lessons: 8 }))).toContain('(8 حلقات)');
  expect(linkMessage(paymentLink({ lessons: 2 }))).toContain('(حلقتان)');
});
