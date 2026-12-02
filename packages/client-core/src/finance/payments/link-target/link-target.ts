import type { OpenUnpaidPackage, PaymentLinkQuoteView } from '@ab/shared';
import type { LinkTarget, TargetPick } from './link-target.types';
import type { ReferencePrice as LinkPrice } from '@ab/money';

/** The choice that builds a new package instead of paying an open one. */
export const NEW_PACKAGE = 'new';

/**
 * The open package the link pays, or null for a new package. With no pick the first (newest) is
 * preselected; a pick that is no longer open means a new package, never another package.
 */
export function targetPackage(
  open: readonly OpenUnpaidPackage[],
  picked: string | null,
): OpenUnpaidPackage | null {
  const id = picked ?? open[0]?.id ?? NEW_PACKAGE;
  return open.find((p) => p.id === id) ?? null;
}

const openOf = (quote: PaymentLinkQuoteView | undefined) => quote?.open_packages ?? [];

const pickedFor = (studentId: string, picked: TargetPick | null): string | null =>
  picked?.studentId === studentId ? picked.id : null;

/** The quote's open packages and the one her pick (for this student) points at. */
export function linkTarget(
  quote: PaymentLinkQuoteView | undefined,
  pick: { studentId: string; picked: TargetPick | null },
): LinkTarget {
  const open = openOf(quote);
  const pkg = targetPackage(open, pickedFor(pick.studentId, pick.picked));
  return { open, pkg, value: pkg?.id ?? NEW_PACKAGE };
}

/** The price and currency the agreed amount starts from and is checked against. */
export function linkPrice(quote: PaymentLinkQuoteView, pkg: OpenUnpaidPackage | null): LinkPrice {
  return pkg
    ? { reference: pkg.price, currency: pkg.currency }
    : { reference: quote.quote.afterDiscount, currency: quote.quote.currency };
}
