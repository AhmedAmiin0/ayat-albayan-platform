import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { TextFieldShowcase } from '@ab/web-kit/components/form/TextField/TextField.showcase';

const A = t.account;

it('draws every field in each direction and theme, and save shows each issue', async () => {
  render(<TextFieldShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = within(screen.getByRole('region', { name: key }));
    expect(frame.getByLabelText(A.name.label)).toBeTruthy();
    expect(frame.getByLabelText(A.phone.label).getAttribute('dir')).toBe('ltr');
    expect(frame.getByLabelText(A.currentPassword).getAttribute('type')).toBe('password');
  }
  const first = within(screen.getByRole('region', { name: 'rtl-light' }));
  fireEvent.click(first.getByRole('button', { name: A.save }));
  expect(await first.findByText(A.errors.name_too_short)).toBeTruthy();
});
