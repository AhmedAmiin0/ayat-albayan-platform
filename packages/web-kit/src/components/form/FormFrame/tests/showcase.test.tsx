import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { FormFrameShowcase } from '@ab/web-kit/components/form/FormFrame/FormFrame.showcase';

const A = t.account;

it('draws an unchanged frame and a refused one in each direction and theme', async () => {
  render(<FormFrameShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    const [unchanged, refused] = within(frame).getAllByRole('button', { name: A.save });
    expect(unchanged?.hasAttribute('disabled')).toBe(true);
    expect(refused?.hasAttribute('disabled')).toBe(false);
  }
  const first = within(screen.getByRole('region', { name: 'rtl-light' }));
  fireEvent.click(first.getAllByRole('button', { name: A.save })[1] ?? document.body);
  expect((await first.findByRole('alert')).textContent).toBe(t.common.noAnswer);
});

it('draws a named frame with a back action beside its save in each direction and theme', () => {
  render(<FormFrameShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = within(screen.getByRole('region', { name: key }));
    const named = within(frame.getByRole('form', { name: 'with back' }));
    const names = named.getAllByRole('button').map((b) => b.textContent);
    expect(names).toEqual([A.save, t.common.cancel]);
  }
});
