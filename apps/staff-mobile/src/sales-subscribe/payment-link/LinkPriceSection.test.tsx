import { screen } from '@testing-library/react-native';
import type { UseQueryResult } from '@tanstack/react-query';
import type { PaymentLinkQuoteView } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { linkQuote } from '@/sales-subscribe/testing/link-fixtures';
import { LinkPriceSection } from './LinkPriceSection';

const show = (fields: Partial<PaymentLinkQuoteView>) => {
  const quote = { data: linkQuote(fields), isError: false, isPlaceholderData: false };
  const result = quote as UseQueryResult<PaymentLinkQuoteView>;
  const price = { reference: result.data?.quote.afterDiscount ?? 0, currency: 'SAR' };
  const shown = { quote: result, price, minAmount: null, plan: true };
  return renderWithQuery(<LinkPriceSection {...shown} custom={false} />);
};

test('a package converted to SAR says the link is paid in Saudi riyals', async () => {
  await show({ converted_from: 'OMR' });
  expect(screen.getByText(t.paymentLinks.convertedNote)).toBeTruthy();
});

test('a package in a currency the card can charge has no note', async () => {
  await show({ converted_from: null });
  expect(screen.queryByText(t.paymentLinks.convertedNote)).toBeNull();
});
