import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t, palette } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { paymentLink } from '@/sales-subscribe/testing/link-fixtures';
import { PaymentLinkItem } from './PaymentLinkItem';

test('docs/07 «الأزرار»: «إلغاء الرابط» on an open link is the outlined danger button', async () => {
  await renderWithQuery(<PaymentLinkItem link={paymentLink()} now={new Date('2026-10-28T10:00:00Z')} />);
  const cancel = screen.getByRole('button', { name: `${t.paymentLinks.cancel} — ريم` });
  expect(StyleSheet.flatten(cancel.props.style)).toMatchObject({
    borderWidth: 1,
    borderColor: palette.light.bad,
  });
});

test('a converted link row shows the quoted amount beside the charge', async () => {
  const link = paymentLink({ amount: 107, original: { amount: 11, currency: 'OMR' } });
  await renderWithQuery(<PaymentLinkItem link={link} now={new Date('2026-10-28T10:00:00Z')} />);
  expect(screen.getByText(/11.*ر\.ع = .*107.*ر\.س/)).toBeTruthy();
});
