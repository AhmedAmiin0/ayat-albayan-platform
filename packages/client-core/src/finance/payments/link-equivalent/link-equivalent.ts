import type { PaymentLinkView } from '@ab/shared';
import type { EquivalentFormat, EquivalentSlots, MessageTexts } from './link-equivalent.types';

type Priced = Pick<PaymentLinkView, 'amount' | 'currency' | 'original'>;

/** The slots of a «original = equivalent» line; null when the link was not converted. */
export function equivalentSlots(link: Priced, format: EquivalentFormat): EquivalentSlots | null {
  const { original } = link;
  return original
    ? {
        original: format.amount(original.amount),
        originalCurrency: format.currency(original.currency),
        amount: format.amount(link.amount),
        currency: format.currency(link.currency),
      }
    : null;
}

/** The chat message wording: the converted one names the amount the family was quoted. */
export function linkMessageTemplate(
  link: Pick<PaymentLinkView, 'original'>,
  texts: MessageTexts,
): string {
  return link.original ? texts.converted : texts.plain;
}
