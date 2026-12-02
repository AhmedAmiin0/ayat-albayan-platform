import {
  namesOnePackage,
  packageChip,
  subscribeKind,
  type SubscriptionBadge,
  type ThreadSubscriptionView,
} from '@ab/shared';
import type { LeadStatus } from '@ab/catalog';
import { leadStatusStyle, subscriptionStatusStyle, type StatusStyle } from '@ab/money';
import { moneyText, progressOf } from '@/features/finance/subscriptions';
import { partPaidText } from '@/features/finance/subscriptions';
import { t } from '@ab/web-kit';

// The family's subscription in the chat (R-SUB-01): the chip, each student's package line and
// which subscribe button the admin gets. The rules live in @ab/shared so mobile says the same.

/** docs/07 §6: running is settled, ended is the action tone, none is neutral. */
export const badgeStyle: Record<SubscriptionBadge, StatusStyle> = {
  subscribed: { tone: 'ok', glyph: 'fill' },
  expired: { tone: 'act', glyph: 'struck' },
  none: { tone: 'neutral', glyph: 'hollow' },
};

/** A converted lead with no guardian here is neutral, not mistaken for a running package. */
export function leadChip(status: LeadStatus): StatusStyle & { label: string } {
  if (status === 'converted') return { tone: 'neutral', glyph: 'fill', label: t.inbox.convertedLead };
  return { ...leadStatusStyle[status], label: t.enums.leadStatus[status] };
}

/** Never shows unpaid for a paid package that ran out. */
export function packageChipProps(sub: ThreadSubscriptionView): StatusStyle & { label: string } {
  const status = packageChip(sub);
  return { ...subscriptionStatusStyle[status], label: t.enums.subscriptionStatus[status] };
}

const sizeName = (sub: ThreadSubscriptionView): string | null =>
  sub.package_size ? t.enums.packageSize[sub.package_size] : null;

const openPackages = (sub: ThreadSubscriptionView): string =>
  t.inbox.subscription.openPackages.replace('{n}', String(sub.open_packages));

/**
 * A custom count shows only the lessons left; an expired package shows only its name; lessons
 * left from several open packages name the count, not one package (DATA-2).
 */
export function packageLine(sub: ThreadSubscriptionView): string {
  const name = namesOnePackage(sub) ? sizeName(sub) : openPackages(sub);
  const left = sub.status === 'expired' ? null : progressOf(sub).remainingLabel;
  return [name, left].filter(Boolean).join(' — ');
}

type MoneyFields = 'due_amount' | 'paid_amount' | 'price' | 'currency' | 'refunded_amount';

function owedText(sub: Pick<ThreadSubscriptionView, MoneyFields>): string | null {
  if (sub.due_amount <= 0) return null;
  const part = partPaidText({ paid: sub.paid_amount, price: sub.price, currency: sub.currency });
  return part ?? t.inbox.subscription.due.replace('{amount}', moneyText(sub.due_amount, sub.currency));
}

const refundText = (sub: Pick<ThreadSubscriptionView, MoneyFields>): string | null =>
  sub.refunded_amount > 0
    ? t.inbox.subscription.refunded.replace('{amount}', moneyText(sub.refunded_amount, sub.currency))
    : null;

/**
 * Null when fully paid with nothing refunded; a partly paid package still counts as unpaid. A
 * refund is named beside it and never changes the status (DATA-2).
 */
export function dueText(sub: Pick<ThreadSubscriptionView, MoneyFields>): string | null {
  return [owedText(sub), refundText(sub)].filter(Boolean).join(' · ') || null;
}

export function subscribeLabel(sub: ThreadSubscriptionView | null): string {
  return subscribeKind(sub) === 'renew' ? t.inbox.subscription.renew : t.subscriptions.new;
}
