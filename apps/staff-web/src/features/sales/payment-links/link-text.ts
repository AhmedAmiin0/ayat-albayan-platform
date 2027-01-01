import { equivalentSlots, linkMessageTemplate } from '@ab/client-core';
import type { PaymentLinkView } from '@ab/shared';
import { counted } from '@ab/core';
import { formatAmount } from '@ab/money';
import { currencySymbol } from '@/features/finance/subscriptions';
import { t } from '@ab/web-kit';

/** A paymentLinks string with its `{name}` slots filled. */
export function fillText(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) =>
    name in values ? String(values[name]) : slot,
  );
}

export const moneySlots = (amount: number, currency: string) => ({
  amount: formatAmount(amount),
  currency: currencySymbol(currency),
});

const format = { amount: formatAmount, currency: currencySymbol };

/** The slots of the quoted amount and its card equivalent; null when the link was not converted. */
export const equivalentOf = (link: Pick<PaymentLinkView, 'amount' | 'currency' | 'original'>) =>
  equivalentSlots(link, format);

/** The text she sends herself, with the link's url on its own line. */
export function linkMessage(
  link: Pick<PaymentLinkView, 'student' | 'lessons' | 'amount' | 'currency' | 'url' | 'original'>,
): string {
  const template = linkMessageTemplate(link, {
    plain: t.paymentLinks.message,
    converted: t.paymentLinks.messageConverted,
  });
  return fillText(template, {
    student: link.student.name,
    lessons: counted(t.schedule.lessonCount, link.lessons),
    ...moneySlots(link.amount, link.currency),
    ...equivalentOf(link),
    url: link.url,
  });
}

/** Both amounts when the quote carries its original; the bare note from an older API. */
export function convertedText(
  link: Pick<PaymentLinkView, 'amount' | 'currency' | 'original'>,
): string {
  const slots = equivalentOf(link);
  return slots ? fillText(t.paymentLinks.convertedAmounts, slots) : t.paymentLinks.convertedNote;
}
