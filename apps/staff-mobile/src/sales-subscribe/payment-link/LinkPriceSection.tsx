import type { PaymentLinkQuoteView } from '@ab/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import { View } from 'react-native';
import { t, ErrorState, AppText, type, useTheme } from '@ab/mobile-kit';
import { Note } from '@/more';
import { linkErrorText, minLine, priceNotes, referenceLine } from './link-text';

interface LinkPriceSectionProps {
  quote: UseQueryResult<PaymentLinkQuoteView>;
  /** The price the amount starts from: the open package's own, or the calculator's. */
  price: { reference: number; currency: string } | null;
  /** The admin's lowest amount for that price; null = no cap. */
  minAmount: number | null;
  /** A new package: the calculator's plan line and, when converted to SAR, the note saying so. */
  plan: boolean;
  /** With a custom amount on, the admin's lowest amount is shown too. */
  custom: boolean;
}

/** The reference price (POST /sales/payment-links/quote) and the admin's lowest amount. */
export function LinkPriceSection({ quote, price, minAmount, plan, custom }: LinkPriceSectionProps) {
  const { color } = useTheme();
  if (quote.isError)
    return <ErrorState message={linkErrorText(quote.error)} onRetry={() => void quote.refetch()} />;
  if (!quote.data || !price) return <Note>{t.common.loading}</Note>;
  const small = { fontFamily: type.ui[500], fontSize: type.size.sm, color: color.ink2 };
  const base = type.size.base;
  const lead = { fontFamily: type.ui[600], fontSize: base, lineHeight: type.lineHeight(base) };
  const stale = quote.isPlaceholderData;
  return (
    <View accessibilityState={{ busy: stale }} style={{ gap: 4, opacity: stale ? 0.6 : 1 }}>
      <AppText accessibilityLiveRegion="polite" style={{ ...lead, color: color.ink }}>
        {referenceLine(price.reference, price.currency)}
      </AppText>
      {priceNotes(quote.data, plan).map((note) => (
        <AppText key={note} style={small}>
          {note}
        </AppText>
      ))}
      {custom && minAmount !== null ? (
        <AppText style={small}>{minLine(minAmount, price.currency)}</AppText>
      ) : null}
    </View>
  );
}
