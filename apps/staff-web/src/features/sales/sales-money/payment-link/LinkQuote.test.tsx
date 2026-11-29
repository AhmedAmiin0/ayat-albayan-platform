import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { LinkQuote } from './LinkQuote';
import { LINK_QUOTE } from './link.fixture';

const show = (converted_from: string | null) => {
  const price = { reference: LINK_QUOTE.quote.afterDiscount, currency: 'SAR' };
  const shown = { price, minAmount: null, converted: converted_from };
  return render(<LinkQuote {...shown} fetching={false} error={null} custom={false} />);
};

describe('«رابط دفع»: the price shown before the link is made', () => {
  it('a package converted to SAR says the link is paid in Saudi riyals', () => {
    show('OMR');
    expect(screen.getByText(t.paymentLinks.convertedNote)).toBeTruthy();
  });

  it('a quote with its original shows both amounts', () => {
    const shown = { price: { reference: 107, currency: 'SAR' }, minAmount: null, converted: 'OMR' };
    const original = { amount: 11, currency: 'OMR' };
    render(
      <LinkQuote {...shown} original={original} fetching={false} error={null} custom={false} />,
    );
    expect(screen.getByText(/11 ر\.ع = 107 ر\.س/)).toBeTruthy();
    expect(screen.queryByText(t.paymentLinks.convertedNote)).toBeNull();
  });

  it('a package in a currency the card can charge has no note', () => {
    show(null);
    expect(screen.queryByText(t.paymentLinks.convertedNote)).toBeNull();
  });
});
