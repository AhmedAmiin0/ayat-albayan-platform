import { renewalVerdictSchema, type RenewalPreviewRow, type RenewalVerdict } from '@ab/shared';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { RenewalPreviewLine } from './RenewalPreviewLine';
import { previewRow } from '@/features/messaging/notification-rules/switch/RenewalOnDialog/tests/preview.fixture';

const P = t.paymentLinks.auto;
const show = (over: Partial<RenewalPreviewRow> = {}) => {
  render(
    <ul>
      <RenewalPreviewLine row={previewRow(over)} />
    </ul>,
  );
  return within(screen.getByRole('listitem'));
};
/** The price under its word. */
const priceAt = (line: ReturnType<typeof show>, word: string) =>
  line.getByText(word).nextElementSibling?.textContent;

const NO_PRICE = { amount: null, currency: null, original: null, text: null };
const NAMED: Partial<Record<RenewalVerdict, string>> = {
  send: P.preview.send,
  renewed: P.preview.renewed,
  left: P.preview.left,
  already_written: P.preview.already_written,
};
const told = renewalVerdictSchema.exclude(['send', 'renewed', 'left', 'already_written']);

describe('RenewalPreviewLine: one finished package', () => {
  it('the child, when the package ended, the last and the new price', () => {
    const line = show({ last_price: 145, amount: 160 });
    expect(line.getByRole('heading', { name: 'ليان التجريبية' })).toBeTruthy();
    expect(line.getByText(/28/).textContent).toContain('2026');
    expect(priceAt(line, P.preview.lastPrice)).toBe(`145 ${t.pricing.currencies.SAR}`);
    expect(priceAt(line, P.preview.newPrice)).toBe(`160 ${t.pricing.currencies.SAR}`);
  });

  it('the message is read on demand, whole, with its line breaks', () => {
    const line = show({ text: 'سطر أول\nسطر ثان' });
    const box = line.getByText(/سطر أول/).closest('details');
    expect(box?.open).toBe(false);
    const opener = line.getByLabelText(`${P.preview.text}: ليان التجريبية`);
    expect([opener.tagName, opener.textContent]).toEqual(['SUMMARY', P.preview.text]);
    expect(line.getByText(/سطر أول/).textContent).toBe('سطر أول\nسطر ثان');
    expect(line.getByText(/سطر أول/).className).toContain('whitespace-pre-line');
    expect(line.getByText(/سطر أول/).dir).toBe('auto');
  });

  it('a package no message goes out for has no text, and no new price when none was asked', () => {
    const line = show({ verdict: 'renewed', ...NO_PRICE });
    expect(line.queryByText(P.preview.text)).toBeNull();
    expect(line.queryByText(P.preview.newPrice)).toBeNull();
    expect(priceAt(line, P.preview.lastPrice)).toBe(`145 ${t.pricing.currencies.SAR}`);
  });

  it('Oman: the new price in rials beside what the card is charged', () => {
    const line = show({ amount: 78, currency: 'SAR', original: { amount: 8, currency: 'OMR' } });
    const { OMR, SAR } = t.pricing.currencies;
    expect(priceAt(line, P.preview.newPrice)).toBe(`8 ${OMR} = 78 ${SAR}`);
  });

  it('a price keeps its own reading order inside an English page', () => {
    const line = show();
    for (const word of [P.preview.lastPrice, P.preview.newPrice])
      expect(line.getByText(word).nextElementSibling?.querySelector('bdi')).toBeTruthy();
  });

  it.each(Object.entries(NAMED))('«%s» in its own words', (verdict, words) => {
    const line = show({ verdict: renewalVerdictSchema.parse(verdict) });
    expect(line.getByText(words)).toBeTruthy();
  });

  it.each(told.options)('«%s» says why in the words the assistant reads', (verdict) => {
    expect(show({ verdict, ...NO_PRICE }).getByText(P.why[verdict])).toBeTruthy();
  });

  it('the state is a shape as well as a colour: settled, stopped, waiting for a person', () => {
    const shapeOf = (verdict: RenewalVerdict) => {
      const { container, unmount } = render(<RenewalPreviewLine row={previewRow({ verdict })} />);
      const shape = container.querySelector('[data-glyph]')?.getAttribute('data-glyph');
      unmount();
      return shape;
    };
    const shapes = (['send', 'renewed', 'left', 'price'] as const).map(shapeOf);
    expect(shapes).toEqual(['fill', 'fill', 'struck', 'hollow']);
  });
});
