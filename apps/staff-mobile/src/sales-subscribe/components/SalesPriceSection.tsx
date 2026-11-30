import type { SalesQuoteView } from '@ab/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { t, ErrorState, Section } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { SalesQuotePreview } from './SalesQuotePreview';
import { salesErrorText } from '@/sales-subscribe/lib/sales-errors';

type Quote = UseQueryResult<SalesQuoteView>;

function priceBody(quote: Quote): ReactNode {
  const retry = () => void quote.refetch();
  if (quote.isError) return <ErrorState message={salesErrorText(quote.error)} onRetry={retry} />;
  return quote.data ? (
    <SalesQuotePreview quote={quote.data} stale={quote.isPlaceholderData} />
  ) : (
    <Note>{t.common.loading}</Note>
  );
}

export function SalesPriceSection({ quote }: { quote: Quote }) {
  return <Section title={t.salesMoney.price}>{priceBody(quote)}</Section>;
}
