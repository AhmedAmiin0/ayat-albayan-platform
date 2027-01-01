import { render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { PdfBadge } from './PdfBadge';

const cap = () => screen.getByText(t.inbox.pdf.type).props.maxFontSizeMultiplier;

test('the sign grows with the phone’s text', async () => {
  await render(<PdfBadge />);
  expect(cap()).toBeUndefined();
});

test('in a box of a fixed width its caller stops the growth', async () => {
  await render(<PdfBadge maxFontSizeMultiplier={1.3} />);
  expect(cap()).toBe(1.3);
});
